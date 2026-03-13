/**
 * Centralized constants for the Fluxava platform
 */

// Plastic types - single source of truth
export const PLASTIC_TYPES = [
    'PET',
    'HDPE',
    'PVC',
    'LDPE',
    'PP',
    'PS',
    'Mixed',
    'Other',
] as const;

export type PlasticType = typeof PLASTIC_TYPES[number];

// Quarters for reporting
export const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;
export type Quarter = typeof QUARTERS[number];

// Credit conversion: 1 credit per 100kg of recycled plastic
export const KG_PER_CREDIT = 100;
export const CREDITS_PER_KG = 1 / KG_PER_CREDIT;

// Calculate credits from weight
export const calculateCredits = (weightKg: number): number => {
    return weightKg / KG_PER_CREDIT;
};

// Status values
export const VERIFICATION_STATUSES = {
    PENDING: 'pending',
    VERIFIED: 'verified',
    REJECTED: 'rejected',
    MINTED: 'minted',
} as const;

export const ALLOCATION_STATUSES = {
    RESERVED: 'reserved',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
} as const;

export const DELIVERY_STATUSES = {
    AVAILABLE: 'available',
    REQUESTED: 'requested',
    CONFIRMED: 'confirmed',
    IN_TRANSIT: 'in_transit',
    DELIVERED: 'delivered',
    VERIFIED: 'verified',
} as const;

// File upload limits
export const MAX_FILE_SIZE_MB = 5;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

// Pagination defaults
export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

// Table refresh intervals (milliseconds)
export const REFRESH_INTERVAL_MS = 30000; // 30 seconds
