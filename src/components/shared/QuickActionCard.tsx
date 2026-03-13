import * as React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LucideIcon } from 'lucide-react';

interface QuickActionCardProps {
    title: string;
    description: string;
    icon: LucideIcon;
    onClick?: () => void;
    badge?: string;
    badgeVariant?: 'default' | 'secondary' | 'destructive' | 'outline';
    gradient?: string;
    className?: string;
    disabled?: boolean;
}

/**
 * A sleek action card with hover effects for dashboard navigation.
 * Features gradient icon backgrounds, lift animations, and optional badges.
 */
export function QuickActionCard({
    title,
    description,
    icon: Icon,
    onClick,
    badge,
    badgeVariant = 'secondary',
    gradient = 'from-primary to-primary/80',
    className,
    disabled = false,
}: QuickActionCardProps) {
    return (
        <Card
            className={cn(
                'group relative cursor-pointer overflow-hidden transition-all duration-300',
                'hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1',
                'border-border/50 hover:border-primary/30',
                disabled && 'opacity-50 pointer-events-none',
                className
            )}
            onClick={disabled ? undefined : onClick}
        >
            {/* Subtle gradient overlay on hover */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/0 to-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

            <CardContent className="relative pt-6">
                <div className="flex items-start gap-4">
                    {/* Icon with gradient background */}
                    <div className={cn(
                        'p-3 rounded-xl bg-gradient-to-br transition-transform duration-300 group-hover:scale-110',
                        gradient
                    )}>
                        <Icon className="w-6 h-6 text-white" />
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                            <h3 className="font-semibold truncate group-hover:text-primary transition-colors">
                                {title}
                            </h3>
                            {badge && (
                                <Badge
                                    variant={badgeVariant}
                                    className="shrink-0 animate-in fade-in"
                                >
                                    {badge}
                                </Badge>
                            )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                            {description}
                        </p>
                    </div>
                </div>

                {/* Hover indicator arrow */}
                <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 translate-x-[-10px] transition-all duration-300">
                    <svg
                        className="w-5 h-5 text-primary"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                        />
                    </svg>
                </div>
            </CardContent>
        </Card>
    );
}

export default QuickActionCard;
