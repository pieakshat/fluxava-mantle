import { useState, useEffect, useCallback } from 'react';

export interface OnboardingStep {
    id: string;
    target: string; // CSS selector for the target element
    title: string;
    description: string;
    placement?: 'top' | 'bottom' | 'left' | 'right';
}

interface OnboardingState {
    currentStepIndex: number;
    isComplete: boolean;
    isActive: boolean;
}

const STORAGE_KEY_PREFIX = 'fluxava_onboarding_';

export function useOnboarding(role: string, steps: OnboardingStep[]) {
    const storageKey = `${STORAGE_KEY_PREFIX}${role}`;

    const [state, setState] = useState<OnboardingState>(() => {
        // Check localStorage for existing state
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem(storageKey);
            if (saved) {
                try {
                    const parsed = JSON.parse(saved);
                    return {
                        currentStepIndex: 0,
                        isComplete: parsed.isComplete || false,
                        isActive: !parsed.isComplete,
                    };
                } catch {
                    // Invalid saved state, start fresh
                }
            }
        }
        return {
            currentStepIndex: 0,
            isComplete: false,
            isActive: true,
        };
    });

    const currentStep = steps[state.currentStepIndex] || null;
    const totalSteps = steps.length;
    const progress = totalSteps > 0 ? ((state.currentStepIndex + 1) / totalSteps) * 100 : 0;

    const saveState = useCallback((isComplete: boolean) => {
        if (typeof window !== 'undefined') {
            localStorage.setItem(storageKey, JSON.stringify({ isComplete }));
        }
    }, [storageKey]);

    const nextStep = useCallback(() => {
        setState((prev) => {
            if (prev.currentStepIndex >= steps.length - 1) {
                saveState(true);
                return { ...prev, isComplete: true, isActive: false };
            }
            return { ...prev, currentStepIndex: prev.currentStepIndex + 1 };
        });
    }, [steps.length, saveState]);

    const prevStep = useCallback(() => {
        setState((prev) => ({
            ...prev,
            currentStepIndex: Math.max(0, prev.currentStepIndex - 1),
        }));
    }, []);

    const skipAll = useCallback(() => {
        saveState(true);
        setState({
            currentStepIndex: 0,
            isComplete: true,
            isActive: false,
        });
    }, [saveState]);

    const reset = useCallback(() => {
        if (typeof window !== 'undefined') {
            localStorage.removeItem(storageKey);
        }
        setState({
            currentStepIndex: 0,
            isComplete: false,
            isActive: true,
        });
    }, [storageKey]);

    const start = useCallback(() => {
        setState((prev) => ({
            ...prev,
            currentStepIndex: 0,
            isActive: !prev.isComplete,
        }));
    }, []);

    return {
        currentStep,
        currentStepIndex: state.currentStepIndex,
        totalSteps,
        progress,
        isComplete: state.isComplete,
        isActive: state.isActive && !state.isComplete,
        nextStep,
        prevStep,
        skipAll,
        reset,
        start,
    };
}

// Predefined onboarding steps for each role
export const RECYCLER_ONBOARDING_STEPS: OnboardingStep[] = [
    {
        id: 'welcome',
        target: '[data-onboarding="dashboard-header"]',
        title: 'Welcome to Fluxava! 🎉',
        description: 'This is your recycler dashboard. Let\'s take a quick tour.',
        placement: 'bottom',
    },
    {
        id: 'kpi-cards',
        target: '[data-onboarding="kpi-cards"]',
        title: 'Track Your Impact',
        description: 'Monitor your total plastic processed, credits minted, and pending verifications.',
        placement: 'bottom',
    },
    {
        id: 'new-event',
        target: '[data-onboarding="new-event"]',
        title: 'Record Recycling Events',
        description: 'Click the + button to record a new recycling event and earn credits.',
        placement: 'left',
    },
    {
        id: 'plasticfi',
        target: '[data-onboarding="plasticfi"]',
        title: 'Explore PlasticFi',
        description: 'Stake your credits and earn additional yield in our DeFi ecosystem.',
        placement: 'right',
    },
];

export const COMPANY_ONBOARDING_STEPS: OnboardingStep[] = [
    {
        id: 'welcome',
        target: '[data-onboarding="dashboard-header"]',
        title: 'Welcome to Fluxava! 🏢',
        description: 'This is your EPR compliance dashboard. Let\'s show you around.',
        placement: 'bottom',
    },
    {
        id: 'compliance',
        target: '[data-onboarding="kpi-cards"]',
        title: 'Track Compliance',
        description: 'View your plastic output, offset requirements, and compliance status.',
        placement: 'bottom',
    },
    {
        id: 'declare-output',
        target: '[data-onboarding="declare-output"]',
        title: 'Declare Plastic Output',
        description: 'Report your quarterly plastic production to stay compliant.',
        placement: 'top',
    },
    {
        id: 'request-offset',
        target: '[data-onboarding="request-offset"]',
        title: 'Purchase Offsets',
        description: 'Buy plastic credits to offset your environmental footprint.',
        placement: 'top',
    },
];
