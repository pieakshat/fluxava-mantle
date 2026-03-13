/**
 * Environment Variable Validation
 * Validates required environment variables at application startup
 */

import { log } from './logger';

interface EnvVar {
    key: string;
    required: boolean;
    description: string;
}

const ENV_VARS: EnvVar[] = [
    {
        key: 'VITE_SUPABASE_URL',
        required: true,
        description: 'Supabase project URL',
    },
    {
        key: 'VITE_SUPABASE_ANON_KEY',
        required: true,
        description: 'Supabase anonymous key',
    },
    {
        key: 'VITE_MANTLE_RPC_URL',
        required: false,
        description: 'Mantle Sepolia RPC URL (optional, has default)',
    },
    {
        key: 'VITE_IPFS_API_KEY',
        required: false,
        description: 'Pinata/IPFS API key for photo storage',
    },
    {
        key: 'VITE_IPFS_SECRET',
        required: false,
        description: 'Pinata/IPFS secret key',
    },
    {
        key: 'VITE_IPFS_GATEWAY',
        required: false,
        description: 'IPFS gateway URL for retrieving files',
    },
];

export interface ValidationResult {
    valid: boolean;
    missing: string[];
    warnings: string[];
}

/**
 * Validate environment variables
 * @param throwOnError - Whether to throw error if required vars missing
 * @returns Validation result
 */
export function validateEnvironment(throwOnError = true): ValidationResult {
    const missing: string[] = [];
    const warnings: string[] = [];

    for (const envVar of ENV_VARS) {
        const value = import.meta.env[envVar.key];

        if (!value || value.trim() === '') {
            if (envVar.required) {
                missing.push(`${envVar.key} (${envVar.description})`);
            } else {
                warnings.push(`${envVar.key} not set - ${envVar.description} will be unavailable`);
            }
        }
    }

    const result: ValidationResult = {
        valid: missing.length === 0,
        missing,
        warnings,
    };

    if (!result.valid && throwOnError) {
        throw new Error(
            `Missing required environment variables:\n${missing.map((m) => `  - ${m}`).join('\n')}\n\nPlease check your .env file`
        );
    }

    // Log warnings in development (only for required-ish features, not optional ones)
    const criticalWarnings = warnings.filter(w =>
        !w.includes('IPFS') && !w.includes('MANTLE_RPC') // These are truly optional
    );
    if (criticalWarnings.length > 0 && import.meta.env.DEV) {
        log.warn('Environment warnings', { warnings: criticalWarnings });
    }

    return result;
}

/**
 * Get a specific environment variable with validation
 */
export function getEnv(key: string, required = false): string {
    const value = import.meta.env[key];

    if (!value && required) {
        throw new Error(`Environment variable ${key} is required but not set`);
    }

    return value || '';
}

/**
 * Check if Mantle blockchain features are configured
 * Note: Mantle uses MetaMask/browser wallet, so RPC is optional (has default)
 */
export function isMantleConfigured(): boolean {
    // Mantle works with just MetaMask, RPC URL is optional
    return true;
}

/**
 * Check if IPFS is configured
 */
export function isIPFSConfigured(): boolean {
    return !!(import.meta.env.VITE_IPFS_API_KEY && import.meta.env.VITE_IPFS_SECRET);
}

/**
 * Get environment mode
 */
export function getEnvironmentMode(): 'development' | 'production' | 'test' {
    if (import.meta.env.MODE === 'production') return 'production';
    if (import.meta.env.MODE === 'test') return 'test';
    return 'development';
}

/**
 * Display environment info for debugging
 */
export function logEnvironmentInfo(): void {
    if (!import.meta.env.DEV) return;

    log.info('Environment Configuration', {
        mode: getEnvironmentMode(),
        supabase: import.meta.env.VITE_SUPABASE_URL ? 'configured' : 'missing',
        mantle: 'ready (MetaMask)',
        ipfs: isIPFSConfigured() ? 'configured' : 'not_configured'
    });
}

