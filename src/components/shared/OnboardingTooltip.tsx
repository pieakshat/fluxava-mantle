import * as React from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { X, ArrowLeft, ArrowRight, SkipForward } from 'lucide-react';
import { OnboardingStep } from '@/hooks/useOnboarding';

interface OnboardingTooltipProps {
    step: OnboardingStep;
    currentIndex: number;
    totalSteps: number;
    onNext: () => void;
    onPrev: () => void;
    onSkip: () => void;
    isActive: boolean;
}

export function OnboardingTooltip({
    step,
    currentIndex,
    totalSteps,
    onNext,
    onPrev,
    onSkip,
    isActive,
}: OnboardingTooltipProps) {
    const [position, setPosition] = React.useState({ top: 0, left: 0 });
    const tooltipRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        if (!isActive || !step) return;

        const updatePosition = () => {
            const targetElement = document.querySelector(step.target);
            if (!targetElement || !tooltipRef.current) return;

            const targetRect = targetElement.getBoundingClientRect();
            const tooltipRect = tooltipRef.current.getBoundingClientRect();
            const padding = 12;

            let top = 0;
            let left = 0;

            switch (step.placement) {
                case 'top':
                    top = targetRect.top - tooltipRect.height - padding;
                    left = targetRect.left + (targetRect.width - tooltipRect.width) / 2;
                    break;
                case 'bottom':
                    top = targetRect.bottom + padding;
                    left = targetRect.left + (targetRect.width - tooltipRect.width) / 2;
                    break;
                case 'left':
                    top = targetRect.top + (targetRect.height - tooltipRect.height) / 2;
                    left = targetRect.left - tooltipRect.width - padding;
                    break;
                case 'right':
                    top = targetRect.top + (targetRect.height - tooltipRect.height) / 2;
                    left = targetRect.right + padding;
                    break;
                default:
                    top = targetRect.bottom + padding;
                    left = targetRect.left + (targetRect.width - tooltipRect.width) / 2;
            }

            // Keep tooltip in viewport
            const viewportPadding = 16;
            top = Math.max(viewportPadding, Math.min(top, window.innerHeight - tooltipRect.height - viewportPadding));
            left = Math.max(viewportPadding, Math.min(left, window.innerWidth - tooltipRect.width - viewportPadding));

            setPosition({ top, left });

            // Add highlight to target element
            targetElement.classList.add('onboarding-highlight');
        };

        updatePosition();
        window.addEventListener('resize', updatePosition);
        window.addEventListener('scroll', updatePosition);

        return () => {
            window.removeEventListener('resize', updatePosition);
            window.removeEventListener('scroll', updatePosition);
            const targetElement = document.querySelector(step.target);
            targetElement?.classList.remove('onboarding-highlight');
        };
    }, [isActive, step]);

    if (!isActive || !step) return null;

    const isFirst = currentIndex === 0;
    const isLast = currentIndex === totalSteps - 1;

    return (
        <>
            {/* Backdrop overlay */}
            <div className="fixed inset-0 bg-black/50 z-[100] pointer-events-none" />

            {/* Tooltip */}
            <div
                ref={tooltipRef}
                className={cn(
                    'fixed z-[101] w-80 p-4 bg-card border border-primary/20 rounded-xl shadow-2xl',
                    'animate-in fade-in slide-in-from-bottom-2 duration-300'
                )}
                style={{ top: position.top, left: position.left }}
            >
                {/* Close button */}
                <button
                    onClick={onSkip}
                    className="absolute top-2 right-2 p-1 rounded-md hover:bg-muted transition-colors"
                >
                    <X className="w-4 h-4 text-muted-foreground" />
                </button>

                {/* Step indicator */}
                <div className="flex items-center gap-1 mb-3">
                    {Array.from({ length: totalSteps }).map((_, i) => (
                        <div
                            key={i}
                            className={cn(
                                'h-1 flex-1 rounded-full transition-colors',
                                i <= currentIndex ? 'bg-primary' : 'bg-muted'
                            )}
                        />
                    ))}
                </div>

                {/* Content */}
                <h3 className="font-semibold text-lg mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground mb-4">{step.description}</p>

                {/* Navigation */}
                <div className="flex items-center justify-between">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onSkip}
                        className="text-muted-foreground"
                    >
                        <SkipForward className="w-4 h-4 mr-1" />
                        Skip tour
                    </Button>

                    <div className="flex gap-2">
                        {!isFirst && (
                            <Button variant="outline" size="sm" onClick={onPrev}>
                                <ArrowLeft className="w-4 h-4" />
                            </Button>
                        )}
                        <Button size="sm" onClick={onNext}>
                            {isLast ? 'Finish' : 'Next'}
                            {!isLast && <ArrowRight className="w-4 h-4 ml-1" />}
                        </Button>
                    </div>
                </div>
            </div>

            <style>{`
        .onboarding-highlight {
          position: relative;
          z-index: 101 !important;
          box-shadow: 0 0 0 4px hsl(var(--primary) / 0.3), 0 0 20px hsl(var(--primary) / 0.2) !important;
          border-radius: 8px;
          animation: onboarding-pulse 2s ease-in-out infinite;
        }
        
        @keyframes onboarding-pulse {
          0%, 100% {
            box-shadow: 0 0 0 4px hsl(var(--primary) / 0.3), 0 0 20px hsl(var(--primary) / 0.2);
          }
          50% {
            box-shadow: 0 0 0 6px hsl(var(--primary) / 0.4), 0 0 30px hsl(var(--primary) / 0.3);
          }
        }
      `}</style>
        </>
    );
}

export default OnboardingTooltip;
