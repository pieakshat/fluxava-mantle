/**
 * Password validation utility
 * Enforces strong password requirements for security
 */

export const PASSWORD_REQUIREMENTS = {
    minLength: 12,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
} as const;

/**
 * Common passwords to block (top 100 most common)
 * Source: https://github.com/danielmiessler/SecLists/
 */
const COMMON_PASSWORDS = [
    'password',
    'Password123',
    'Password123!',
    '12345678',
    '123456789',
    '1234567890',
    'qwerty',
    'abc123',
    'monkey',
    '1234567',
    'letmein',
    'trustno1',
    'dragon',
    'baseball',
    '111111',
    'iloveyou',
    'master',
    'sunshine',
    'ashley',
    'bailey',
    'passw0rd',
    'shadow',
    '123123',
    '654321',
    'superman',
    'qazwsx',
    'michael',
    'Football',
];

export interface PasswordValidationResult {
    valid: boolean;
    errors: string[];
    strength: 'weak' | 'fair' | 'good' | 'strong';
    score: number; // 0-100
}

/**
 * Validates password against security requirements
 */
export function validatePassword(password: string): PasswordValidationResult {
    const errors: string[] = [];
    let score = 0;

    // Length check
    if (password.length < PASSWORD_REQUIREMENTS.minLength) {
        errors.push(`Must be at least ${PASSWORD_REQUIREMENTS.minLength} characters`);
    } else {
        score += 25;
        // Bonus for extra length
        score += Math.min(15, (password.length - PASSWORD_REQUIREMENTS.minLength) * 3);
    }

    // Uppercase check
    if (PASSWORD_REQUIREMENTS.requireUppercase && !/[A-Z]/.test(password)) {
        errors.push('Must contain at least one uppercase letter');
    } else {
        score += 15;
    }

    // Lowercase check
    if (PASSWORD_REQUIREMENTS.requireLowercase && !/[a-z]/.test(password)) {
        errors.push('Must contain at least one lowercase letter');
    } else {
        score += 15;
    }

    // Number check
    if (PASSWORD_REQUIREMENTS.requireNumbers && !/\d/.test(password)) {
        errors.push('Must contain at least one number');
    } else {
        score += 15;
    }

    // Special character check
    if (PASSWORD_REQUIREMENTS.requireSpecialChars && !/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
        errors.push('Must contain at least one special character (!@#$%^&*...)');
    } else {
        score += 15;
    }

    // Check against common passwords
    const lowerPassword = password.toLowerCase();
    if (COMMON_PASSWORDS.some((common) => lowerPassword.includes(common.toLowerCase()))) {
        errors.push('Password is too common or contains common words');
        score = Math.max(0, score - 30);
    }

    // Pattern checks for extra security
    if (/(.)\1{2,}/.test(password)) {
        // Repeating characters (e.g., "aaa", "111")
        errors.push('Avoid repeating characters');
        score -= 10;
    }

    if (/^(12345|abcde|qwerty)/i.test(password)) {
        // Sequential patterns
        errors.push('Avoid sequential patterns');
        score -= 10;
    }

    // Determine strength
    let strength: 'weak' | 'fair' | 'good' | 'strong';
    if (score < 40) strength = 'weak';
    else if (score < 60) strength = 'fair';
    else if (score < 80) strength = 'good';
    else strength = 'strong';

    return {
        valid: errors.length === 0,
        errors,
        strength,
        score: Math.max(0, Math.min(100, score)),
    };
}

/**
 * Hook for real-time password validation in React components
 */
export function usePasswordValidation(password: string) {
    return validatePassword(password);
}

/**
 * Get color for password strength indicator
 */
export function getStrengthColor(strength: 'weak' | 'fair' | 'good' | 'strong'): string {
    const colors = {
        weak: 'text-red-500',
        fair: 'text-orange-500',
        good: 'text-yellow-500',
        strong: 'text-green-500',
    };
    return colors[strength];
}

/**
 * Get progress bar width for password strength
 */
export function getStrengthProgress(score: number): number {
    return score;
}
