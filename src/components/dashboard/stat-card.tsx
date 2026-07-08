import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  trendLabel,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  trend?: 'up' | 'down' | 'neutral';
  trendLabel?: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between p-6">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
          {trendLabel && (
            <p className={cn('mt-1 text-xs', trend === 'up' && 'text-emerald-400', trend === 'down' && 'text-red-400', trend === 'neutral' && 'text-muted-foreground')}>
              {trendLabel}
            </p>
          )}
        </div>
        <div className="rounded-lg bg-aegis-teal/10 p-2.5">
          <Icon className="h-5 w-5 text-aegis-teal" />
        </div>
      </CardContent>
    </Card>
  );
}
