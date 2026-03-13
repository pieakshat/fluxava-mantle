import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { validateEnvironment, logEnvironmentInfo } from './lib/env-validation';
import { initSessionMonitoring } from './lib/session-manager';
import { log } from './lib/logger';

// Validate environment variables before rendering
try {
    validateEnvironment(true);
    logEnvironmentInfo();
} catch (error) {
    log.error('Environment validation failed', error as Error);
    // Still render app but show error in UI
}

// Initialize session monitoring (30-min idle timeout, auto-refresh)
// This will start tracking user activity and manage session lifecycle
initSessionMonitoring();
log.info('Application initialized', { mode: import.meta.env.MODE });

createRoot(document.getElementById("root")!).render(<App />);
