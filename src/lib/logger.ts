import pino from 'pino';

/**
 * Structured logging utility for production-ready logging
 * Replaces console.log with proper log levels and metadata
 */

const isDevelopment = import.meta.env.DEV;
const isProduction = import.meta.env.PROD;

const logger = pino({
    level: isProduction ? 'info' : 'debug',
    browser: {
        asObject: true,
        serialize: true,
    },
    transport: isDevelopment
        ? {
            target: 'pino-pretty',
            options: {
                colorize: true,
                translateTime: 'HH:MM:ss',
                ignore: 'pid,hostname',
            },
        }
        : undefined,
});

/**
 * Structured logger with different log levels
 */
export const log = {
    /**
     * Info level - General information
     */
    info: (message: string, metadata?: Record<string, any>) => {
        logger.info(metadata || {}, message);
    },

    /**
     * Debug level - Detailed debugging information
     */
    debug: (message: string, metadata?: Record<string, any>) => {
        if (!isProduction) {
            logger.debug(metadata || {}, message);
        }
    },

    /**
     * Warning level - Warning messages
     */
    warn: (message: string, metadata?: Record<string, any>) => {
        logger.warn(metadata || {}, message);
    },

    /**
     * Error level - Error messages with optional Error object
     */
    error: (message: string, error?: Error, metadata?: Record<string, any>) => {
        logger.error(
            {
                err: error,
                ...metadata,
            },
            message
        );
    },

    /**
     * Audit trail logging - Special logs for compliance
     */
    audit: (action: string, metadata: Record<string, any>) => {
        logger.info(
            {
                audit: true,
                action,
                timestamp: new Date().toISOString(),
                ...metadata,
            },
            `AUDIT: ${action}`
        );
    },

    /**
     * Performance logging
     */
    performance: (operation: string, durationMs: number, metadata?: Record<string, any>) => {
        if (durationMs > 1000) {
            logger.warn(
                {
                    performance: true,
                    operation,
                    duration_ms: durationMs,
                    ...metadata,
                },
                `SLOW: ${operation} took ${durationMs}ms`
            );
        } else {
            logger.debug(
                {
                    performance: true,
                    operation,
                    duration_ms: durationMs,
                    ...metadata,
                },
                `${operation} completed`
            );
        }
    },
};

/**
 * Utility to measure async function performance
 */
export async function measurePerformance<T>(
    operation: string,
    fn: () => Promise<T>,
    metadata?: Record<string, any>
): Promise<T> {
    const start = performance.now();
    try {
        const result = await fn();
        const duration = performance.now() - start;
        log.performance(operation, duration, metadata);
        return result;
    } catch (error) {
        const duration = performance.now() - start;
        log.error(`${operation} failed after ${duration}ms`, error as Error, metadata);
        throw error;
    }
}
