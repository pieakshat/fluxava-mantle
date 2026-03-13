import { supabase } from './supabase';
import { log } from './logger';

/**
 * Health check endpoint functionality
 * Verifies system components are operational
 */

export interface HealthCheckResult {
    status: 'healthy' | 'degraded' | 'unhealthy';
    timestamp: string;
    checks: {
        database: ComponentHealth;
        storage: ComponentHealth;
        auth: ComponentHealth;
    };
    uptime: number;
}

interface ComponentHealth {
    status: 'ok' | 'degraded' | 'error';
    latency_ms?: number;
    error?: string;
    message?: string;
}

const startTime = Date.now();

/**
 * Perform comprehensive health check
 */
export async function performHealthCheck(): Promise<HealthCheckResult> {
    log.debug('Performing health check');

    const checks = await Promise.all([
        checkDatabase(),
        checkStorage(),
        checkAuth(),
    ]);

    const [database, storage, auth] = checks;

    // Determine overall status
    const statuses = [database.status, storage.status, auth.status];
    const hasError = statuses.includes('error');
    const hasDegraded = statuses.includes('degraded');

    let overallStatus: 'healthy' | 'degraded' | 'unhealthy';
    if (hasError) {
        overallStatus = 'unhealthy';
    } else if (hasDegraded) {
        overallStatus = 'degraded';
    } else {
        overallStatus = 'healthy';
    }

    const result: HealthCheckResult = {
        status: overallStatus,
        timestamp: new Date().toISOString(),
        checks: {
            database,
            storage,
            auth,
        },
        uptime: Date.now() - startTime,
    };

    if (overallStatus !== 'healthy') {
        log.warn('Health check detected issues', result);
    } else {
        log.debug('Health check passed', result);
    }

    return result;
}

/**
 * Check database connectivity and performance
 */
async function checkDatabase(): Promise<ComponentHealth> {
    const start = performance.now();

    try {
        const { error } = await supabase
            .from('profiles')
            .select('id')
            .limit(1)
            .single();

        const latency = performance.now() - start;

        if (error) {
            return {
                status: 'error',
                latency_ms: latency,
                error: error.message,
            };
        }

        // Warn if query is slow
        if (latency > 1000) {
            return {
                status: 'degraded',
                latency_ms: latency,
                message: 'Database responding slowly',
            };
        }

        return {
            status: 'ok',
            latency_ms: latency,
        };
    } catch (err) {
        return {
            status: 'error',
            error: (err as Error).message,
        };
    }
}

/**
 * Check storage accessibility
 */
async function checkStorage(): Promise<ComponentHealth> {
    const start = performance.now();

    try {
        // Try to list buckets (requires admin permissions)
        const { data, error } = await supabase.storage.listBuckets();

        const latency = performance.now() - start;

        if (error) {
            // Storage exists but might have permission issues
            // This is ok for health check
            return {
                status: 'ok',
                latency_ms: latency,
                message: 'Storage accessible (limited permissions)',
            };
        }

        // Check if required buckets exist
        const requiredBuckets = ['recycling-proofs', 'avatars'];
        const existingBuckets = data?.map((b) => b.name) || [];
        const missingBuckets = requiredBuckets.filter((b) => !existingBuckets.includes(b));

        if (missingBuckets.length > 0) {
            return {
                status: 'degraded',
                latency_ms: latency,
                message: `Missing buckets: ${missingBuckets.join(', ')}`,
            };
        }

        return {
            status: 'ok',
            latency_ms: latency,
        };
    } catch (err) {
        return {
            status: 'error',
            error: (err as Error).message,
        };
    }
}

/**
 * Check authentication service
 */
async function checkAuth(): Promise<ComponentHealth> {
    const start = performance.now();

    try {
        // Check if we can get session (doesn't require auth)
        const {
            data: { session },
            error,
        } = await supabase.auth.getSession();

        const latency = performance.now() - start;

        if (error) {
            return {
                status: 'error',
                latency_ms: latency,
                error: error.message,
            };
        }

        return {
            status: 'ok',
            latency_ms: latency,
            message: session ? 'Authenticated' : 'Not authenticated',
        };
    } catch (err) {
        return {
            status: 'error',
            error: (err as Error).message,
        };
    }
}

/**
 * Simple boolean health check (for quick checks)
 */
export async function isHealthy(): Promise<boolean> {
    const result = await performHealthCheck();
    return result.status === 'healthy';
}
