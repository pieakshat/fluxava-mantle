/**
 * Supabase Edge Function: mint-mantle-credit
 * 
 * Purpose: Mint Plastic Credit NFTs on Mantle Network after admin verification
 * Trigger: Called by Admin from MintingCenter UI
 * 
 * Environment Variables Required:
 * - ADMIN_MINT_PRIVATE_KEY: Private key for admin minting wallet
 * - MANTLE_RPC_URL: Mantle testnet RPC endpoint
 * - MANTLE_CONTRACT_ADDRESS: Deployed PlasticCredit contract address
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { ethers } from 'ethers'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// PlasticCredit contract ABI (minimal interface for minting)
const PLASTIC_CREDIT_ABI = [
    'function mintCredit(address to, uint256 amount, string calldata metadataURI) external returns (uint256)',
    'function getCurrentTokenId() external view returns (uint256)',
    'event CreditMinted(address indexed to, uint256 indexed tokenId, uint256 amount, string metadataURI)',
]

interface MintRequest {
    recycling_event_id: string
    recipient_wallet?: string
    ipfs_hash?: string
}

interface RecyclingEvent {
    id: string
    plant_id: string
    output_weight: number
    plastic_type: string
    location: string
    photo_urls: string[]
    created_at: string
    note?: string
}

interface Profile {
    id: string
    role: string
    wallet_address?: string
    organization_name?: string
}

/**
 * Generate metadata JSON for the NFT
 */
function generateMetadata(event: RecyclingEvent, verifierId: string, proofCid?: string): object {
    const credits = Math.floor(event.output_weight / 100)

    return {
        name: `Plastic Credit #${event.id.slice(0, 8)}`,
        description: `Verified plastic recycling credit representing ${credits * 100}kg of recycled ${event.plastic_type} plastic.`,
        image: 'ipfs://QmPlaceholder', // Could be a standard badge image
        attributes: {
            recycling_event_id: event.id,
            plastic_type: event.plastic_type,
            weight: event.output_weight,
            credits: credits,
            verifier_id: verifierId,
            timestamp: new Date().toISOString(),
            location: event.location,
            proof_cid: proofCid || 'supabase-storage',
        },
    }
}

/**
 * Main handler
 */
serve(async (req) => {
    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        // Validate environment
        const adminPrivateKey = Deno.env.get('ADMIN_MINT_PRIVATE_KEY')
        const mantleRpcUrl = Deno.env.get('MANTLE_RPC_URL') || 'https://rpc.sepolia.mantle.xyz'
        const contractAddress = Deno.env.get('MANTLE_CONTRACT_ADDRESS')

        if (!adminPrivateKey) {
            throw new Error('ADMIN_MINT_PRIVATE_KEY not configured')
        }
        if (!contractAddress) {
            throw new Error('MANTLE_CONTRACT_ADDRESS not configured')
        }

        // Create Supabase client with service role for full access
        const supabaseUrl = Deno.env.get('SUPABASE_URL')!
        const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
        const supabase = createClient(supabaseUrl, supabaseKey)

        // Verify JWT and get user
        const authHeader = req.headers.get('Authorization')
        if (!authHeader) {
            throw new Error('Missing authorization header')
        }

        const token = authHeader.replace('Bearer ', '')
        const { data: { user }, error: authError } = await supabase.auth.getUser(token)

        if (authError || !user) {
            throw new Error('Invalid or expired token')
        }

        // Get user profile and verify admin role
        const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('id, role')
            .eq('user_id', user.id)
            .single()

        if (profileError || !profile) {
            throw new Error('Profile not found')
        }

        if (profile.role !== 'admin') {
            throw new Error('Only admins can mint credits')
        }

        // Parse request body
        const body: MintRequest = await req.json()

        if (!body.recycling_event_id) {
            throw new Error('recycling_event_id is required')
        }

        // Fetch recycling event
        const { data: event, error: eventError } = await supabase
            .from('recycling_events')
            .select('*')
            .eq('id', body.recycling_event_id)
            .single()

        if (eventError || !event) {
            throw new Error('Recycling event not found')
        }

        // Validate event is verified
        if (event.status !== 'verified') {
            throw new Error(`Event must be verified first. Current status: ${event.status}`)
        }

        // Check if already minted
        if (event.mint_status === 'minted') {
            throw new Error('Event has already been minted')
        }

        // Get plant profile for recipient wallet
        const { data: plantProfile, error: plantError } = await supabase
            .from('profiles')
            .select('id, wallet_address, organization_name')
            .eq('id', event.plant_id)
            .single()

        if (plantError || !plantProfile) {
            throw new Error('Plant profile not found')
        }

        // Use provided wallet or plant's registered wallet or admin wallet
        const recipientWallet = body.recipient_wallet || plantProfile.wallet_address || user.id

        // For demo purposes, if no wallet connected, mint to a placeholder address
        // In production, this should require a valid wallet
        const mintToAddress = ethers.isAddress(recipientWallet)
            ? recipientWallet
            : '0x0000000000000000000000000000000000000001' // Burn address for demo

        // Calculate credits
        const creditCount = Math.floor(event.output_weight / 100)
        if (creditCount < 1) {
            throw new Error('Output weight must be at least 100kg to mint credits')
        }

        // Generate metadata
        const metadata = generateMetadata(event, profile.id, body.ipfs_hash)
        const metadataUri = body.ipfs_hash
            ? `ipfs://${body.ipfs_hash}`
            : `data:application/json;base64,${btoa(JSON.stringify(metadata))}`

        console.log(`Minting ${creditCount} credits for event ${event.id} to ${mintToAddress}`)

        // Update status to minting (in case tx takes time)
        await supabase
            .from('recycling_events')
            .update({ mint_status: 'pending' })
            .eq('id', event.id)

        // Connect to Mantle and mint
        let txHash: string
        let tokenId: string

        try {
            const provider = new ethers.JsonRpcProvider(mantleRpcUrl)
            const wallet = new ethers.Wallet(adminPrivateKey, provider)
            const contract = new ethers.Contract(contractAddress, PLASTIC_CREDIT_ABI, wallet)

            // Mint credits
            const tx = await contract.mintCredit(mintToAddress, creditCount, metadataUri)
            console.log(`Transaction sent: ${tx.hash}`)

            // Wait for confirmation
            const receipt = await tx.wait()
            txHash = receipt.hash

            // Get token ID from event
            const mintEvent = receipt.logs.find((log: any) => {
                try {
                    const parsed = contract.interface.parseLog(log)
                    return parsed?.name === 'CreditMinted'
                } catch {
                    return false
                }
            })

            if (mintEvent) {
                const parsed = contract.interface.parseLog(mintEvent)
                tokenId = parsed?.args.tokenId.toString() || 'unknown'
            } else {
                // Fallback: get current token ID
                tokenId = (await contract.getCurrentTokenId()).toString()
            }

            console.log(`Minted token ID: ${tokenId}, tx: ${txHash}`)
        } catch (txError: any) {
            console.error('Blockchain transaction failed:', txError)

            // Update status to failed
            await supabase
                .from('recycling_events')
                .update({ mint_status: 'mint_failed' })
                .eq('id', event.id)

            throw new Error(`Blockchain transaction failed: ${txError.message}`)
        }

        // Create plastic_credits record
        const { data: creditRecord, error: creditError } = await supabase
            .from('plastic_credits')
            .insert({
                event_id: event.id,
                plant_id: event.plant_id,
                credit_count: creditCount,
                weight_represented: event.output_weight,
                status: 'available',
                chain: 'mantle',
                tx_hash: txHash,
                token_id: tokenId,
                minted_at: new Date().toISOString(),
                metadata_uri: metadataUri,
                nft_metadata: metadata,
            })
            .select()
            .single()

        if (creditError) {
            console.error('Failed to create credit record:', creditError)
            // Transaction succeeded but DB failed - log this for manual recovery
            // Don't throw, just warn
        }

        // Update recycling event status
        const { error: updateError } = await supabase
            .from('recycling_events')
            .update({
                mint_status: 'minted',
                nft_id: tokenId,
                nft_metadata: metadata,
            })
            .eq('id', event.id)

        if (updateError) {
            console.error('Failed to update event status:', updateError)
        }

        // Build explorer URL for Mantle Sepolia
        const explorerUrl = `https://explorer.sepolia.mantle.xyz/tx/${txHash}`

        return new Response(
            JSON.stringify({
                success: true,
                message: 'Plastic credits minted successfully on Mantle',
                data: {
                    tx_hash: txHash,
                    token_id: tokenId,
                    credit_count: creditCount,
                    chain: 'mantle',
                    explorer_url: explorerUrl,
                    recipient: mintToAddress,
                    credit_id: creditRecord?.id,
                },
            }),
            {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 200,
            }
        )
    } catch (error: any) {
        console.error('Mint error:', error)
        return new Response(
            JSON.stringify({
                success: false,
                error: error.message,
            }),
            {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 400,
            }
        )
    }
})
