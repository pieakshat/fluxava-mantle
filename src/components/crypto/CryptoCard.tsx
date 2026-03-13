import { ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface CryptoCardProps {
  title: string;
  description?: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  gradient?: 'blue' | 'purple' | 'green' | 'orange' | 'pink';
  children?: ReactNode;
  className?: string;
  glowing?: boolean;
}

export const CryptoCard = ({
  title,
  description,
  value,
  icon: Icon,
  trend,
  children,
  className,
}: CryptoCardProps) => {
  return (
    <Card
      className={cn(
        'relative overflow-hidden transition-colors duration-200',
        'bg-card border-border/60 hover:bg-card-hover',
        className
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div className="space-y-1">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {title}
          </CardTitle>
          {description && (
            <CardDescription className="text-xs">{description}</CardDescription>
          )}
        </div>
        {Icon && (
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary transition-colors duration-200">
            <Icon className="h-5 w-5 text-primary-foreground" />
          </div>
        )}
      </CardHeader>

      <CardContent>
        <div className="space-y-2">
          <div className="flex items-end gap-2">
            <span className="text-3xl font-bold tracking-tight">{value}</span>
            {trend && (
              <div className={cn(
                'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium mb-1',
                trend.isPositive
                  ? 'bg-success/10 text-success'
                  : 'bg-destructive/10 text-destructive'
              )}>
                {trend.isPositive ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                <span>
                  {trend.isPositive ? '+' : ''}{Math.abs(trend.value).toFixed(1)}%
                </span>
              </div>
            )}
          </div>
          {children}
        </div>
      </CardContent>
    </Card>
  );
};