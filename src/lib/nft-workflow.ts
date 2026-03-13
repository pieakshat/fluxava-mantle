/**
 * NFT Workflow Utilitites
 * Centralizes NFT minting and verification operations
 */

import { supabase } from './supabase';
import { uploadJSONToIPFS, isIPFSConfigured } from './ipfs';
import { mintPlasticCredit, verifyPlasticCredit, PlasticCreditMetadata } from './aptos-nft';
import { calculateCredits } from './constants';
import { log } from './logger';

export interface RecyclingEvent {
    id: string;
    plant_id: string;
    input_weight: number;
    output_weight: number;
    plastic_type: string;
    location: string;
    photo_urls: string[];
    note?: string | null;
    created_at: string;
}

/**
 * Complete NFT minting workflow after admin verification
 * Steps:
 * 1. Calculate credits
 * 2. Upload metadata to IPFS
 * 3. Mint NFT on Aptos (if wallet connected)
 * 4. Create plastic_credits record
 */
export async function mintCreditAfterVerification(
    event: RecyclingEvent,
    verifierProfile: any,
    aptosAccount?: any
): Promise<{ success: boolean; creditId?: string; nftHash?: string; error?: string }> {
    try {
        // Step 1: Calculate credits
        const creditsGenerated = calculateCredits(event.output_weight);

        // Step 2: Create and upload metadata to IPFS
        let metadataUri = '';
        if (isIPFSConfigured()) {
            try {
                const metadata: PlasticCreditMetadata = {
                    plant_id: event.plant_id,
                    plastic_type: event.plastic_type,
                    input_weight: event.input_weight,
                    output_weight: event.output_weight,
                    timestamp: event.created_at,
                    location: event.location,
                    proof_links: event.photo_urls,
                    batch_id: event.id,
                    note: event.note || undefined,
                };

                const ipfsHash = await uploadJSONToIPFS(metadata);
                metadataUri = `ipfs://${ipfsHash}`;
                log.info('Metadata uploaded to IPFS', { metadataUri, ipfsHash });
            } catch (ipfsError) {
                log.warn('IPFS upload failed, proceeding without NFT metadata', { error: ipfsError });
                metadataUri = `placeholder:${event.id}`;
            }
        } else {
            log.warn('IPFS not configured, using placeholder metadata');
            metadataUri = `placeholder:${event.id}`;
        }

        // Step 3: Mint NFT on Aptos (optional, if wallet connected)
        let nftTransactionHash: string | null = null;
        if (aptosAccount) {
            try {
                nftTransactionHash = await mintPlasticCredit(
                    aptosAccount,
                    event.input_weight,
                    event.output_weight,
                    event.plastic_type,
                    metadataUri
                );
                log.info('NFT minted on Aptos', { nftTransactionHash });
            } catch (nftError) {
                log.warn('NFT minting failed, proceeding with database record', { error: nftError });
                // Continue anyway - we'll create the credit record
            }
        } else {
            log.debug('No Aptos wallet connected, skipping on-chain NFT minting');
        }

        // Step 4: Create plastic_credits record in database
        const { data: creditRecord, error: creditError } = await supabase
            .from('plastic_credits')
            .insert({
                event_id: event.id,
                plant_id: event.plant_id,
                credit_count: creditsGenerated,
                weight_kg: event.output_weight,
                plastic_type: event.plastic_type,
                metadata_uri: metadataUri,
                nft_token_id: nftTransactionHash,
                status: 'verified',
                verified_by: verifierProfile.id,
                verified_at: new Date().toISOString(),
            })
            .select()
            .single();

        if (creditError) {
            log.error('Failed to create credit record', creditError);
            throw creditError;
        }

        log.info('Plastic credit record created', { creditId: creditRecord.id, plantId: event.plant_id, creditCount: creditsGenerated });

        return {
            success: true,
            creditId: creditRecord.id,
            nftHash: nftTransactionHash || undefined,
        };
    } catch (error: any) {
        log.error('NFT workflow error', error);
        return {
            success: false,
            error: error.message || 'Failed to complete NFT minting workflow',
        };
    }
}

/**
 * Get event details for verification
 */
export async function getEventForVerification(eventId: string): Promise<RecyclingEvent | null> {
    const { data, error } = await supabase
        .from('recycling_events')
        .select('*')
        .eq('id', eventId)
        .single();

    if (error) {
        console.error('Error fetching event:', error);
        return null;
    }

    return data as RecyclingEvent;
}

/**
 * Update event status after successful verification
 */
export async function updateEventStatus(
    eventId: string,
    status: 'verified' | 'rejected'
): Promise<boolean> {
    const { error } = await supabase
        .from('recycling_events')
        .update({ status })
        .eq('id', eventId);

    if (error) {
        console.error('Error updating event status:', error);
        return false;
    }

    return true;
}

/**
 * Batch verification - processes multiple events
 */
export async function batchVerifyEvents(
    eventIds: string[],
    verifierProfile: any,
    aptosAccount?: any
): Promise<{ succeeded: string[]; failed: { id: string; error: string }[] }> {
    const results = {
        succeeded: [] as string[],
        failed: [] as { id: string; error: string }[],
    };

    for (const eventId of eventIds) {
        const event = await getEventForVerification(eventId);
        if (!event) {
            results.failed.push({ id: eventId, error: 'Event not found' });
            continue;
        }

        const result = await mintCreditAfterVerification(event, verifierProfile, aptosAccount);
        if (result.success) {
            await updateEventStatus(eventId, result.nftHash ? 'minted' : 'verified');
            results.succeeded.push(eventId);
        } else {
            results.failed.push({ id: eventId, error: result.error || 'Unknown error' });
        }
    }

    return results;
}
