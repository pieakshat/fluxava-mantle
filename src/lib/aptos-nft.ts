import { aptosClient as aptos, MODULE_ADDRESS } from './aptos';
import { log } from './logger';
import { uploadJSONToIPFS } from './ipfs';
import { calculateCredits } from './constants';
import { supabase } from './supabase';

/**
 * Metadata structure for Plastic Credit NFTs
 */
export interface PlasticCreditMetadata {
    name: string;
    description: string;
    image: string;
    attributes: {
        plant_id: string;
        input_weight: number;
        output_weight: number;
        plastic_type: string;
        location: string;
        credits: number;
        recycling_date: string;
        photo_urls: string[];
    };
}

/**
 * Get module address with fallback
 */
const getModuleAddress = () => {
    return MODULE_ADDRESS && MODULE_ADDRESS !== '0x1' ? MODULE_ADDRESS : null;
};

/**
 * Mint a new Plastic Credit NFT on Aptos blockchain
 */
export const mintPlasticCredit = async (
    signAndSubmitTransaction: any,
    accountAddress: string,
    inputWeight: number,
    outputWeight: number,
    plasticType: string,
    metadataUri: string
): Promise<string> => {
    try {
        const moduleAddress = getModuleAddress();

        if (!moduleAddress) {
            log.debug('Placeholder: Would mint credit on Aptos', {
                inputWeight,
                outputWeight,
                plasticType,
                metadataUri
            });
            return `0x${Date.now().toString(16)}`;
        }

        const payload = {
            type: "entry_function_payload",
            function: `${moduleAddress}::plastic_credits::mint_credit`,
            type_arguments: [],
            arguments: [
                inputWeight.toString(),
                outputWeight.toString(),
                plasticType,
                metadataUri,
            ],
        };

        const response = await signAndSubmitTransaction(payload);
        const txHash = response.hash || response;

        // Wait for transaction confirmation
        await aptos.waitForTransaction({
            transactionHash: txHash,
        });

        log.info('Credit minted successfully', { txHash });
        return txHash;
    } catch (error) {
        console.error('Error minting credit:', error);
        throw new Error(`Failed to mint credit: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

/**
 * Verify a Plastic Credit NFT
 */
export const verifyPlasticCredit = async (
    signAndSubmitTransaction: any,
    creditAddress: string
): Promise<string> => {
    try {
        const moduleAddress = getModuleAddress();

        if (!moduleAddress) {
            log.debug('Placeholder: Would verify credit', { creditAddress });
            return `0x${Date.now().toString(16)}`;
        }

        const payload = {
            type: "entry_function_payload",
            function: `${moduleAddress}::plastic_credits::verify_credit`,
            type_arguments: [],
            arguments: [creditAddress],
        };

        const response = await signAndSubmitTransaction(payload);
        const txHash = response.hash || response;

        await aptos.waitForTransaction({
            transactionHash: txHash,
        });

        log.info('Credit verified successfully', { txHash });
        return txHash;
    } catch (error) {
        console.error('Error verifying credit:', error);
        throw new Error(`Failed to verify credit: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

/**
 * Initialize the collection (called once by admin)
 */
export const initializeCollection = async (
    signAndSubmitTransaction: any
): Promise<string> => {
    try {
        const moduleAddress = getModuleAddress();

        if (!moduleAddress) {
            log.debug('Placeholder: Would initialize collection');
            return `0x${Date.now().toString(16)}`;
        }

        const payload = {
            type: "entry_function_payload",
            function: `${moduleAddress}::plastic_credits::initialize`,
            type_arguments: [],
            arguments: [],
        };

        const response = await signAndSubmitTransaction(payload);
        const txHash = response.hash || response;

        await aptos.waitForTransaction({
            transactionHash: txHash,
        });

        log.info('Collection initialized successfully', { txHash });
        return txHash;
    } catch (error) {
        console.error('Error initializing collection:', error);
        throw new Error(`Failed to initialize collection: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

/**
 * Get Plastic Credit details from blockchain
 */
export const getCreditDetails = async (tokenAddress: string) => {
    try {
        const moduleAddress = getModuleAddress();

        if (!moduleAddress) {
            log.debug('Placeholder: Would get credit details', { tokenAddress });
            return null;
        }

        const result = await aptos.view({
            payload: {
                function: `${moduleAddress}::plastic_credits::get_credit_details`,
                functionArguments: [tokenAddress],
            },
        });

        return {
            plant_id: result[0],
            input_weight: result[1],
            output_weight: result[2],
            plastic_type: result[3],
            metadata_uri: result[4],
            timestamp: result[5],
            verified: result[6],
            verifier_id: result[7],
            credits_count: result[8],
            token_id: result[9],
        };
    } catch (error) {
        console.error('Error getting credit details:', error);
        return null;
    }
};

/**
 * Create and upload metadata to IPFS, then return the IPFS URI
 */
export const createAndUploadMetadata = async (
    metadata: PlasticCreditMetadata
): Promise<string> => {
    try {
        const ipfsHash = await uploadJSONToIPFS(metadata);
        return `ipfs://${ipfsHash}`;
    } catch (error) {
        console.error('Error uploading metadata to IPFS:', error);
        throw new Error(`Failed to upload metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};

/**
 * Complete flow: Upload metadata and mint NFT
 */
export const mintCreditWithMetadata = async (
    signAndSubmitTransaction: any,
    accountAddress: string,
    metadata: PlasticCreditMetadata,
    inputWeight: number,
    outputWeight: number,
    plasticType: string
): Promise<{ transactionHash: string; metadataUri: string }> => {
    try {
        // 1. Upload metadata to IPFS
        const metadataUri = await createAndUploadMetadata(metadata);

        // 2. Mint NFT on Aptos
        const transactionHash = await mintPlasticCredit(
            signAndSubmitTransaction,
            accountAddress,
            inputWeight,
            outputWeight,
            plasticType,
            metadataUri
        );

        return { transactionHash, metadataUri };
    } catch (error) {
        console.error('Error in mint flow:', error);
        throw error;
    }
};

/**
 * Record NFT minting transaction in database
 */
export const recordNFTTransaction = async (
  profileId: string,
  walletAddress: string,
  transactionHash: string,
  tokenId: string,
  metadata: any
) => {
  try {
    const { data, error } = await supabase
      .from('wallet_transactions')
      .insert({
        profile_id: profileId,
        wallet_address: walletAddress,
        transaction_hash: transactionHash,
        transaction_type: 'mint',
        nft_token_id: tokenId,
        metadata: metadata,
        status: 'confirmed',
        confirmed_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    log.info('NFT transaction recorded in database', { 
      transactionHash,
      tokenId,
    });

    return { success: true, data };
  } catch (error) {
    log.error('Failed to record NFT transaction', error);
    return { success: false, error };
  }
};

/**
 * Update recycling event with NFT information
 */
export const updateRecyclingEventWithNFT = async (
  eventId: string,
  nftTokenId: string,
  transactionHash: string,
  walletAddress: string,
  metadata: any
) => {
  try {
    const { data, error } = await supabase
      .from('recycling_events')
      .update({
        nft_id: nftTokenId,
        nft_metadata: metadata,
        minting_wallet_address: walletAddress,
        status: 'verified',
        verified_at: new Date().toISOString(),
      })
      .eq('id', eventId)
      .select()
      .single();

    if (error) throw error;

    log.info('Recycling event updated with NFT', { 
      eventId,
      nftTokenId,
    });

    return { success: true, data };
  } catch (error) {
    log.error('Failed to update recycling event', error);
    return { success: false, error };
  }
};

/**
 * Check if wallet is connected for a profile
 */
export const checkWalletConnection = async (profileId: string) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('wallet_address, wallet_type, wallet_connected_at')
      .eq('id', profileId)
      .single();

    if (error) throw error;

    return {
      connected: !!data.wallet_address,
      walletAddress: data.wallet_address,
      walletType: data.wallet_type,
      connectedAt: data.wallet_connected_at,
    };
  } catch (error) {
    log.error('Failed to check wallet connection', error);
    return {
      connected: false,
      walletAddress: null,
      walletType: null,
      connectedAt: null,
    };
  }
};

/**
 * Get wallet transactions for a profile
 */
export const getWalletTransactions = async (profileId: string) => {
  try {
    const { data, error } = await supabase
      .from('wallet_transactions')
      .select('*')
      .eq('profile_id', profileId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    log.info('Retrieved wallet transactions', { 
      profileId,
      count: data?.length || 0,
    });

    return { success: true, transactions: data || [] };
  } catch (error) {
    log.error('Failed to get wallet transactions', error);
    return { success: false, transactions: [] };
  }
};

