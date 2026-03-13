import { supabase } from './supabase';
import { log } from './logger';

/**
 * Session management configuration
 */
const SESSION_CONFIG = {
    // Idle timeout: 30 minutes of inactivity
    IDLE_TIMEOUT_MS: 30 * 60 * 1000,
    // Refresh session 5 minutes before expiry
    REFRESH_THRESHOLD_MS: 5 * 60 * 1000,
    // Check session every minute
    CHECK_INTERVAL_MS: 60 * 1000,
} as const;

let sessionMonitorInterval: NodeJS.Timeout | null = null;
let lastActivityTime = Date.now();

/**
 * Track user activity to reset idle timer
 */
const activityEvents = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];

function updateLastActivity() {
    lastActivityTime = Date.now();
    log.debug('User activity detected', { timestamp: new Date(lastActivityTime).toISOString() });
}

/**
 * Initialize session monitoring
 * Call this once when the app starts (e.g., in main.tsx or App.tsx)
 */
export function initSessionMonitoring() {
    if (sessionMonitorInterval) {
        log.warn('Session monitoring already initialized');
        return;
    }

    // Set up activity listeners
    activityEvents.forEach((event) => {
        window.addEventListener(event, updateLastActivity, { passive: true });
    });

    log.info('Session monitoring initialized', {
        idleTimeout: SESSION_CONFIG.IDLE_TIMEOUT_MS,
        refreshThreshold: SESSION_CONFIG.REFRESH_THRESHOLD_MS,
    });

    // Start periodic session check
    sessionMonitorInterval = setInterval(checkSession, SESSION_CONFIG.CHECK_INTERVAL_MS);

    // Initial check
    checkSession();
}

/**
 * Clean up session monitoring
 * Call this when the app unmounts (cleanup)
 */
export function cleanupSessionMonitoring() {
    if (sessionMonitorInterval) {
        clearInterval(sessionMonitorInterval);
        sessionMonitorInterval = null;
    }

    activityEvents.forEach((event) => {
        window.removeEventListener(event, updateLastActivity);
    });

    log.info('Session monitoring cleaned up');
}

/**
 * Check session status and handle timeouts/refreshes
 */
async function checkSession() {
    const now = Date.now();
    const idleTime = now - lastActivityTime;

    // Get current session
    const {
        data: { session },
        error,
    } = await supabase.auth.getSession();

    if (error) {
        log.error('Error checking session', error);
        return;
    }

    // No session - user not logged in
    if (!session) {
        return;
    }

    // Check for idle timeout
    if (idleTime > SESSION_CONFIG.IDLE_TIMEOUT_MS) {
        log.audit('Session expired due to inactivity', {
            userId: session.user.id,
            idleTimeMs: idleTime,
        });

        await handleSessionTimeout();
        return;
    }

    // Check if session needs refresh
    const expiresAt = new Date(session.expires_at || 0).getTime();
    const timeUntilExpiry = expiresAt - now;

    if (timeUntilExpiry < SESSION_CONFIG.REFRESH_THRESHOLD_MS && timeUntilExpiry > 0) {
        log.debug('Refreshing session', {
            timeUntilExpiry,
            threshold: SESSION_CONFIG.REFRESH_THRESHOLD_MS,
        });

        try {
            const { error: refreshError } = await supabase.auth.refreshSession();

            if (refreshError) {
                log.error('Session refresh failed', refreshError);
                await handleSessionTimeout();
            } else {
                log.info('Session refreshed successfully');
            }
        } catch (err) {
            log.error('Session refresh error', err as Error);
            await handleSessionTimeout();
        }
    }
}

/**
 * Handle session timeout - sign out and redirect
 */
async function handleSessionTimeout() {
    log.audit('Session timeout - signing out user', {
        idleTime: Date.now() - lastActivityTime,
    });

    // Sign out
    await supabase.auth.signOut();

    // Redirect to login with message
    const currentPath = window.location.pathname;
    window.location.href = `/login?session_expired=true&redirect=${encodeURIComponent(currentPath)}`;
}

/**
 * Manually trigger session refresh
 * Useful when performing sensitive operations
 */
export async function refreshSession(): Promise<boolean> {
    try {
        const { error } = await supabase.auth.refreshSession();

        if (error) {
            log.error('Manual session refresh failed', error);
            return false;
        }

        log.info('Manual session refresh successful');
        return true;
    } catch (err) {
        log.error('Manual session refresh error', err as Error);
        return false;
    }
}

/**
 * Get time until session expires (in milliseconds)
 */
export async function getSessionTimeRemaining(): Promise<number | null> {
    const {
        data: { session },
    } = await supabase.auth.getSession();

    if (!session || !session.expires_at) {
        return null;
    }

    const expiresAt = new Date(session.expires_at).getTime();
    const now = Date.now();
    return Math.max(0, expiresAt - now);
}

/**
 * Get idle time (time since last user activity)
 */
export function getIdleTime(): number {
    return Date.now() - lastActivityTime;
}

/**
 * Check if user is currently idle
 */
export function isUserIdle(): boolean {
    return getIdleTime() > SESSION_CONFIG.IDLE_TIMEOUT_MS;
}
