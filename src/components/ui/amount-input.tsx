import * as React from 'react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export interface AmountInputProps {
    value: string;
    onChange: (value: string) => void;
    label?: string;
    placeholder?: string;
    min?: number;
    max?: number;
    balance?: string;
    symbol?: string;
    disabled?: boolean;
    error?: string;
    className?: string;
}

/**
 * A validated numeric input component for DeFi amounts.
 * - Blocks negative numbers
 * - Supports min/max validation
 * - Shows balance and max button
 * - Displays validation errors
 */
export function AmountInput({
    value,
    onChange,
    label,
    placeholder = '0.00',
    min = 0,
    max,
    balance,
    symbol = 'USDC',
    disabled = false,
    error,
    className,
}: AmountInputProps) {
    const [localError, setLocalError] = React.useState<string | null>(null);

    // Validate and sanitize input
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value;

        // Allow empty string for clearing
        if (rawValue === '') {
            onChange('');
            setLocalError(null);
            return;
        }

        // Only allow valid numeric input (positive decimals)
        const numericRegex = /^\d*\.?\d*$/;
        if (!numericRegex.test(rawValue)) {
            return; // Block invalid characters
        }

        const numValue = parseFloat(rawValue);

        // Block negative numbers (shouldn't happen with regex, but safety check)
        if (numValue < 0) {
            setLocalError('Amount must be positive');
            return;
        }

        // Check minimum
        if (min !== undefined && numValue < min && rawValue !== '' && !rawValue.endsWith('.')) {
            setLocalError(`Minimum amount is ${min} ${symbol}`);
        } else if (max !== undefined && numValue > max) {
            setLocalError(`Maximum amount is ${max} ${symbol}`);
        } else {
            setLocalError(null);
        }

        onChange(rawValue);
    };

    // Handle blur - final validation
    const handleBlur = () => {
        if (value === '' || value === '.') {
            setLocalError(null);
            return;
        }

        const numValue = parseFloat(value);

        if (isNaN(numValue) || numValue < 0) {
            onChange('');
            setLocalError(null);
            return;
        }

        if (min !== undefined && numValue < min) {
            setLocalError(`Minimum amount is ${min} ${symbol}`);
        } else if (max !== undefined && numValue > max) {
            setLocalError(`Maximum amount is ${max} ${symbol}`);
        } else {
            setLocalError(null);
        }
    };

    // Set max value
    const handleMax = () => {
        if (balance) {
            onChange(balance);
            setLocalError(null);
        } else if (max !== undefined) {
            onChange(max.toString());
            setLocalError(null);
        }
    };

    const displayError = error || localError;
    const hasMax = balance !== undefined || max !== undefined;
    const balanceNum = balance ? parseFloat(balance) : undefined;

    return (
        <div className={cn('space-y-1', className)}>
            {label && (
                <label className="text-sm text-muted-foreground">{label}</label>
            )}

            <div className="relative">
                <Input
                    type="text"
                    inputMode="decimal"
                    placeholder={placeholder}
                    value={value}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={disabled}
                    className={cn(
                        'pr-16',
                        displayError && 'border-destructive focus-visible:ring-destructive'
                    )}
                />

                {hasMax && !disabled && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-7 px-2 text-xs text-primary hover:text-primary"
                        onClick={handleMax}
                    >
                        Max
                    </Button>
                )}
            </div>

            <div className="flex justify-between text-xs">
                {displayError ? (
                    <span className="text-destructive">{displayError}</span>
                ) : (
                    <span className="text-muted-foreground">
                        {min !== undefined && min > 0 && `Min: ${min} ${symbol}`}
                    </span>
                )}

                {balanceNum !== undefined && (
                    <span className="text-muted-foreground">
                        Balance: {balanceNum.toLocaleString()} {symbol}
                    </span>
                )}
            </div>
        </div>
    );
}

export default AmountInput;
