import { create } from 'ipfs-http-client';

// IPFS configuration
const IPFS_API_KEY = import.meta.env.VITE_IPFS_API_KEY || '';
const IPFS_SECRET = import.meta.env.VITE_IPFS_SECRET || '';
const IPFS_GATEWAY = import.meta.env.VITE_IPFS_GATEWAY || 'https://gateway.pinata.cloud';

// Create IPFS client (Pinata configuration)
// If using Pinata, we'll use their API directly instead of ipfs-http-client
const isPinataConfigured = IPFS_API_KEY && IPFS_SECRET;

/**
 * Upload file to IPFS using Pinata
 */
export async function uploadToIPFS(file: File): Promise<string> {
    if (!isPinataConfigured) {
        console.warn('IPFS not configured, skipping upload');
        return '';
    }

    try {
        const formData = new FormData();
        formData.append('file', file);

        const metadata = JSON.stringify({
            name: file.name,
            keyvalues: {
                app: 'fluxava',
                type: 'recycling-proof'
            }
        });
        formData.append('pinataMetadata', metadata);

        const options = JSON.stringify({
            cidVersion: 1,
        });
        formData.append('pinataOptions', options);

        const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${IPFS_API_KEY}`
            },
            body: formData
        });

        if (!response.ok) {
            throw new Error(`IPFS upload failed: ${response.statusText}`);
        }

        const data = await response.json();
        return data.IpfsHash;
    } catch (error) {
        console.error('Error uploading to IPFS:', error);
        throw error;
    }
}

/**
 * Upload JSON metadata to IPFS
 */
export async function uploadJSONToIPFS(jsonData: any): Promise<string> {
    if (!isPinataConfigured) {
        console.warn('IPFS not configured, skipping upload');
        return '';
    }

    try {
        const response = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${IPFS_API_KEY}`
            },
            body: JSON.stringify({
                pinataContent: jsonData,
                pinataMetadata: {
                    name: 'plastic-credit-metadata',
                    keyvalues: {
                        app: 'fluxava',
                        type: 'nft-metadata'
                    }
                }
            })
        });

        if (!response.ok) {
            throw new Error(`IPFS JSON upload failed: ${response.statusText}`);
        }

        const data = await response.json();
        return data.IpfsHash;
    } catch (error) {
        console.error('Error uploading JSON to IPFS:', error);
        throw error;
    }
}

/**
 * Get IPFS gateway URL for a hash
 */
export function getIPFSUrl(hash: string): string {
    if (!hash) return '';
    return `${IPFS_GATEWAY}/ipfs/${hash}`;
}

/**
 * Check if IPFS is configured
 */
export function isIPFSConfigured(): boolean {
    return isPinataConfigured;
}

/**
 * Upload multiple files to IPFS and return their hashes
 */
export async function uploadMultipleToIPFS(files: File[]): Promise<string[]> {
    const uploadPromises = files.map(file => uploadToIPFS(file));
    return Promise.all(uploadPromises);
}
