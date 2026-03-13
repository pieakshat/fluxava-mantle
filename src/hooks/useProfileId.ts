import { useAuth } from '@/contexts/AuthContext';

/**
 * Custom hook to safely get the current user's profile ID
 * Throws an error if profile is not loaded
 * 
 * Use this instead of accessing user.id directly for database operations
 * to ensure we're using the profile ID from the profiles table
 */
export const useProfileId = (): string => {
    const { profile } = useAuth();

    if (!profile) {
        throw new Error('Profile not loaded. User may not be authenticated or profile may not exist.');
    }

    return profile.id;
};

/**
 * Returns profile ID if available, otherwise null
 * Use this for optional profile operations
 */
export const useProfileIdOptional = (): string | null => {
    const { profile } = useAuth();
    return profile?.id || null;
};
