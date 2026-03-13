import { supabase } from './supabase';
import { log } from './logger';

/**
 * Initialize storage buckets for the application
 * This should be run by an admin user with proper permissions
 */
export async function initializeStorageBuckets() {
  try {
    // Create recycling-proofs bucket
    const { data: recyclingBucket, error: recyclingError } = await supabase.storage.createBucket(
      'recycling-proofs',
      {
        public: true,
        fileSizeLimit: 5242880, // 5MB
      }
    );

    if (recyclingError && !recyclingError.message.includes('already exists')) {
      log.error('Error creating recycling-proofs bucket:', recyclingError);
    } else {
      log.info('Recycling proofs bucket initialized');
    }

    // Add more bucket initialization as needed
    return { success: true };
  } catch (error) {
    log.error('Error initializing storage buckets:', error);
    throw error;
  }
}

/**
 * Get public URL for a file in storage
 */
export function getPublicUrl(bucket: string, path: string): string {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

/**
 * Upload file to storage
 */
export async function uploadFile(
  bucket: string,
  path: string,
  file: File,
  options?: { upsert?: boolean }
) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, file, options);

  if (error) {
    throw error;
  }

  return data;
}

/**
 * Delete file from storage
 */
export async function deleteFile(bucket: string, path: string) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .remove([path]);

  if (error) {
    throw error;
  }

  return data;
}