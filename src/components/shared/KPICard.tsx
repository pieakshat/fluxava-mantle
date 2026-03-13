import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEffect, useState, useRef } from 'react';

interface KPICardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
  gradient?: string;
  animate?: boolean;
}

// Hook for count-up animation
function useCountUp(end: number, duration: number = 1000, animate: boolean = true) {
  const [count, setCount] = useState(animate ? 0 : end);
  const prevEnd = useRef(end);

  useEffect(() => {
    if (!animate) {
      setCount(end);
      return;
    }

    const startValue = prevEnd.current !== end ? count : 0;
    prevEnd.current = end;

    if (end === startValue) return;

    const startTime = performance.now();
    const diff = end - startValue;

    const step = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      setCount(startValue + diff * easeProgress);

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  }, [end, duration, animate]);

  return count;
}

export const KPICard = ({
  title,
  value,
  description,
  icon: Icon,
  trend,
  className,
  gradient,
  animate = true
}: KPICardProps) => {
  // Extract numeric value for animation
  const numericValue = typeof value === 'number'
    ? value
    : parseFloat(value.toString().replace(/[^0-9.-]/g, '')) || 0;

  const animatedValue = useCountUp(numericValue, 800, animate);

  // Format display value
  const displayValue = typeof value === 'string'
    ? value.replace(/[\d.]+/, animatedValue.toFixed(value.includes('.') ? 2 : 0))
    : animatedValue.toFixed(2);

  return (
    <Card className={cn(
      'group relative overflow-hidden bg-card border-border/60 transition-all duration-300',
      'hover:shadow-lg hover:shadow-primary/5 hover:border-primary/20',
      className
    )}>
      {/* Gradient overlay */}
      {gradient && (
        <div className={cn(
          'absolute inset-0 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity duration-300',
          `bg-gradient-to-br ${gradient}`
        )} />
      )}

      {/* Glow effect on hover */}
      <div className="absolute -inset-px bg-gradient-to-r from-primary/0 via-primary/10 to-primary/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl" />

      <CardHeader className="relative flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        {Icon && (
          <div className={cn(
            'flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-300',
            'group-hover:scale-110 group-hover:shadow-lg',
            gradient ? `bg-gradient-to-br ${gradient}` : 'bg-primary'
          )}>
            <Icon className="h-5 w-5 text-white" />
          </div>
        )}
      </CardHeader>
      <CardContent className="relative space-y-2">
        <div className="text-3xl font-bold tracking-tight tabular-nums">
          {displayValue}
        </div>
        {description && (
          <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
        )}
        {trend && (
          <div className={cn(
            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-transform duration-300 group-hover:scale-105',
            trend.isPositive
              ? 'bg-success/10 text-success'
              : 'bg-destructive/10 text-destructive'
          )}>
            {trend.isPositive ? (
              <TrendingUp className="h-3.5 w-3.5" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5" />
            )}
            <span>
              {trend.isPositive ? '+' : ''}{trend.value}%
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

