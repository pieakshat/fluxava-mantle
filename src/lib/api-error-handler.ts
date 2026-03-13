/**
 * Centralized API error handling utilities
 * Provides consistent error handling, retry logic, and user-friendly messages
 */

import { toast } from 'sonner';
import { PostgrestError, SupabaseClient } from '@supabase/supabase-js';

// ============================================================================
// ERROR TYPES
// ============================================================================

export interface ApiError {
  code: string;
  message: string;
  details?: any;
  hint?: string;
}

export interface RetryConfig {
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
  backoffFactor?: number;
}

// ============================================================================
// ERROR PARSING
// ============================================================================

/**
 * Parse Supabase/PostgreSQL error into user-friendly format
 */
export const parseSupabaseError = (error: PostgrestError | any): ApiError => {
  const code = error.code || 'UNKNOWN';
  let message = error.message || 'An unexpected error occurred';
  let hint = error.hint;

  // Common PostgreSQL error codes
  switch (code) {
    case '23505': // Unique violation
      message = 'This record already exists';
      hint = 'Try using a different value or updating the existing record';
      break;

    case '23503': // Foreign key violation
      message = 'Related record not found';
      hint = 'The referenced item may have been deleted';
      break;

    case '42501': // Insufficient privilege
      message = 'You do not have permission to perform this action';
      hint = 'Contact an administrator if you need access';
      break;

    case '42P17': // Infinite recursion
      message = 'Database configuration error';
      hint = 'Please contact support';
      break;

    case '42703': // Undefined column
      message = 'Database schema error';
      hint = 'The database may need to be updated';
      break;

    case 'PGRST116': // Row not found
      message = 'Record not found';
      hint = 'The item may have been deleted';
      break;

    case 'PGRST301': // JWT expired
      message = 'Your session has expired';
      hint = 'Please log in again';
      break;

    case '22P02': // Invalid text representation
      message = 'Invalid data format';
      hint = 'Check your input and try again';
      break;

    case '23514': // Check constraint violation
      message = 'Invalid data value';
      hint = error.details || 'One or more values do not meet requirements';
      break;
  }

  return {
    code,
    message,
    details: error.details,
    hint,
  };
};

/**
 * Parse storage error
 */
export const parseStorageError = (error: any): ApiError => {
  const message = error.message || 'Storage operation failed';
  let hint: string | undefined;

  if (message.includes('not found')) {
    hint = 'The storage bucket may not exist';
  } else if (message.includes('already exists')) {
    hint = 'Try uploading with a different filename';
  } else if (message.includes('size')) {
    hint = 'File size exceeds the allowed limit';
  } else if (message.includes('type')) {
    hint = 'File type is not allowed';
  }

  return {
    code: error.statusCode || 'STORAGE_ERROR',
    message,
    hint,
  };
};

// ============================================================================
// TOAST NOTIFICATIONS
// ============================================================================

/**
 * Show error toast with parsed error
 */
export const showErrorToast = (error: any, customMessage?: string) => {
  const parsedError = parseSupabaseError(error);

  toast.error(customMessage || parsedError.message, {
    description: parsedError.hint,
    duration: 5000,
  });
};

/**
 * Show success toast
 */
export const showSuccessToast = (message: string, description?: string) => {
  toast.success(message, {
    description,
    duration: 3000,
  });
};

/**
 * Show info toast
 */
export const showInfoToast = (message: string, description?: string) => {
  toast.info(message, {
    description,
    duration: 4000,
  });
};

// ============================================================================
// RETRY LOGIC
// ============================================================================

/**
 * Retry an async operation with exponential backoff
 */
export const retryOperation = async <T>(
  operation: () => Promise<T>,
  config: RetryConfig = {}
): Promise<T> => {
  const {
    maxRetries = 3,
    initialDelay = 1000,
    maxDelay = 10000,
    backoffFactor = 2,
  } = config;

  let lastError: any;
  let delay = initialDelay;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      // Don't retry on certain errors
      if (error instanceof Error) {
        const parsedError = parseSupabaseError(error);

        // Don't retry permission errors or validation errors
        if (['42501', '23505', '23514', 'PGRST116'].includes(parsedError.code)) {
          throw error;
        }
      }

      // Last attempt failed
      if (attempt === maxRetries - 1) {
        break;
      }

      // Wait before retry
      console.log(`Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms`);
      await new Promise((resolve) => setTimeout(resolve, delay));

      // Exponential backoff
      delay = Math.min(delay * backoffFactor, maxDelay);
    }
  }

  throw lastError;
};

// ============================================================================
// DATABASE OPERATION WRAPPERS
// ============================================================================

/**
 * Safe database query with error handling
 */
export const safeQuery = async <T>(
  query: Promise<{ data: T | null; error: any }>,
  errorMessage?: string
): Promise<T> => {
  try {
    const { data, error } = await query;

    if (error) {
      const parsedError = parseSupabaseError(error);
      showErrorToast(error, errorMessage);
      throw new Error(parsedError.message);
    }

    if (!data) {
      throw new Error('No data returned from query');
    }

    return data;
  } catch (error) {
    console.error('Query failed:', error);
    throw error;
  }
};

/**
 * Safe RPC call with error handling
 */
export const safeRPC = async <T>(
  supabase: SupabaseClient,
  functionName: string,
  params?: Record<string, any>,
  errorMessage?: string
): Promise<T> => {
  try {
    const { data, error } = await supabase.rpc(functionName, params);

    if (error) {
      const parsedError = parseSupabaseError(error);
      showErrorToast(error, errorMessage);
      throw new Error(parsedError.message);
    }

    return data as T;
  } catch (error) {
    console.error(`RPC call failed (${functionName}):`, error);
    throw error;
  }
};

/**
 * Safe storage upload with validation
 */
export const safeStorageUpload = async (
  supabase: SupabaseClient,
  bucket: string,
  path: string,
  file: File,
  options?: {
    maxSize?: number;
    allowedTypes?: string[];
    upsert?: boolean;
  }
): Promise<string> => {
  const {
    maxSize = 5 * 1024 * 1024, // 5MB default
    allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    upsert = false,
  } = options || {};

  // Validate file size
  if (file.size > maxSize) {
    const maxMB = (maxSize / (1024 * 1024)).toFixed(1);
    showErrorToast(
      { message: `File size exceeds ${maxMB}MB limit` },
      'File too large'
    );
    throw new Error(`File size exceeds ${maxMB}MB limit`);
  }

  // Validate file type
  if (!allowedTypes.includes(file.type)) {
    showErrorToast(
      { message: `File type ${file.type} is not allowed` },
      'Invalid file type'
    );
    throw new Error(`File type ${file.type} is not allowed`);
  }

  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file, { upsert });

    if (error) {
      const parsedError = parseStorageError(error);
      showErrorToast(error, 'Upload failed');
      throw new Error(parsedError.message);
    }

    return data.path;
  } catch (error) {
    console.error('Storage upload failed:', error);
    throw error;
  }
};

// ============================================================================
// LOADING STATE WRAPPER
// ============================================================================

/**
 * Wrap async operation with loading state management
 */
export const withLoading = async <T>(
  operation: () => Promise<T>,
  setLoading: (loading: boolean) => void
): Promise<T | null> => {
  setLoading(true);
  try {
    return await operation();
  } catch (error) {
    console.error('Operation failed:', error);
    return null;
  } finally {
    setLoading(false);
  }
};

// ============================================================================
// NETWORK ERROR DETECTION
// ============================================================================

/**
 * Check if error is network-related
 */
export const isNetworkError = (error: any): boolean => {
  const message = error?.message?.toLowerCase() || '';
  return (
    message.includes('network') ||
    message.includes('fetch') ||
    message.includes('timeout') ||
    error?.code === 'ECONNREFUSED' ||
    error?.code === 'ETIMEDOUT'
  );
};

/**
 * Show network error toast
 */
export const handleNetworkError = () => {
  toast.error('Network error', {
    description: 'Please check your internet connection and try again',
    duration: 5000,
  });
};

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Validate required fields
 */
export const validateRequired = (
  fields: Record<string, any>,
  fieldNames: string[]
): { valid: boolean; missing: string[] } => {
  const missing = fieldNames.filter((field) => !fields[field]);

  if (missing.length > 0) {
    toast.error('Missing required fields', {
      description: `Please fill in: ${missing.join(', ')}`,
    });
  }

  return {
    valid: missing.length === 0,
    missing,
  };
};

/**
 * Validate email format
 */
export const validateEmail = (email: string): boolean => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const valid = regex.test(email);

  if (!valid) {
    toast.error('Invalid email address');
  }

  return valid;
};

/**
 * Validate positive number
 */
export const validatePositiveNumber = (
  value: number,
  fieldName: string
): boolean => {
  if (value <= 0) {
    toast.error(`${fieldName} must be greater than zero`);
    return false;
  }
  return true;
};

// ============================================================================
// USAGE EXAMPLES
// ============================================================================

/*

// Example 1: Safe query with retry
const fetchProfile = async () => {
  const operation = () => supabase
    .from('profiles')
    .select('*')
    .eq('id', profileId)
    .single();
  
  const profile = await retryOperation(
    () => safeQuery(operation(), 'Failed to load profile'),
    { maxRetries: 3 }
  );
  
  return profile;
};

// Example 2: Safe RPC call
const createAdmin = async (userId: string) => {
  await safeRPC(
    supabase,
    'create_admin_profile',
    { user_id: userId },
    'Failed to create admin profile'
  );
  
  showSuccessToast('Admin profile created');
};

// Example 3: Safe storage upload
const uploadProof = async (file: File) => {
  const path = await safeStorageUpload(
    supabase,
    'recycling-proofs',
    `${userId}/${Date.now()}.jpg`,
    file,
    { maxSize: 5 * 1024 * 1024, allowedTypes: ['image/jpeg', 'image/png'] }
  );
  
  showSuccessToast('Photo uploaded successfully');
  return path;
};

// Example 4: With loading state
const [loading, setLoading] = useState(false);

const handleSubmit = async () => {
  const result = await withLoading(async () => {
    // Validate
    const validation = validateRequired(formData, ['name', 'email']);
    if (!validation.valid) return null;
    
    // Submit
    return await safeQuery(
      supabase.from('table').insert(formData),
      'Failed to save'
    );
  }, setLoading);
  
  if (result) {
    showSuccessToast('Saved successfully');
  }
};

*/
