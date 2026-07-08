'use client';
import * as React from 'react';
import dynamic from 'next/dynamic';
import { MessagesSquare, CheckCircle2, Ticket, Users, DollarSign, AlertTriangle, RefreshCw } from 'lucide-react';
import { StatCard } from '@/components/dashboard/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

// recharts is a sizeable dependency (~100kb+ gzipped) that's only needed on
// this one page. next/dynamic keeps it out of the initial JS this route
// downloads and defers fetching it until the browser is idle after first
// paint, so the stat cards and page shell appear immediately instead of
// waiting on the charting library.
const chartLoading = <div className="h-72 w-full animate-pulse rounded-lg bg-muted" />;
const ConversationTrendChart = dynamic(
  () => import('@/components/dashboard/analytics-charts').then((m) => m.ConversationTrendChart),
  { ssr: false, loading: () => chartLoading }
);
const TicketsByStatusChart = dynamic(
  () => import('@/components/dashboard/analytics-charts').then((m) => m.TicketsByStatusChart),
  { ssr: false, loading: () => chartLoading }
);
const LeadsByStatusChart = dynamic(
  () => import('@/components/dashboard/analytics-charts').then((m) => m.LeadsByStatusChart),
  { ssr: false, loading: () => chartLoading }
);

type AnalyticsData = {
  summary: {
    totalConversations: number;
    resolutionRate: number;
    openTickets: number;
    totalLeads: number;
    pipelineValue: number;
  };
  trend: { date: string; conversations: number; aiMessages: number }[];
  ticketsByStatus: { status: string; count: number }[];
  leadsByStatus: { status: string; count: number }[];
};

export default function AnalyticsPage() {
  const [data, setData] = React.useState<AnalyticsData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadAnalytics = React.useCallback(() => {
    setLoading(true);
    setError(null);
    fetch('/api/analytics')
      .then(async (r) => {
        if (!r.ok) {
          const body = await r.json().catch(() => ({}));
          throw new Error(body.error || 'Could not load analytics');
        }
        return r.json();
      })
      .then((json) => setData(json))
      .catch((err) => setError(err instanceof Error ? err.message : 'Something went wrong'))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold">Analytics</h1>
          <p className="text-sm text-muted-foreground">The last 30 days of support activity across your organization.</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadAnalytics} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {loading && <AnalyticsLoadingState />}

      {!loading && error && <AnalyticsErrorState message={error} onRetry={loadAnalytics} />}

      {!loading && !error && data && (data.summary.totalConversations === 0 && data.summary.totalLeads === 0 ? (
        <AnalyticsEmptyState />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="Conversations" value={data.summary.totalConversations} icon={MessagesSquare} />
            <StatCard
              label="Resolution rate"
              value={`${data.summary.resolutionRate}%`}
              icon={CheckCircle2}
              trend={data.summary.resolutionRate >= 60 ? 'up' : 'neutral'}
              trendLabel="Conversations marked resolved"
            />
            <StatCard label="Open tickets" value={data.summary.openTickets} icon={Ticket} />
            <StatCard label="Leads captured" value={data.summary.totalLeads} icon={Users} />
            <StatCard
              label="Pipeline value"
              value={`$${data.summary.pipelineValue.toLocaleString()}`}
              icon={DollarSign}
            />
          </div>

          <ConversationTrendChart data={data.trend} />

          <div className="grid gap-4 lg:grid-cols-2">
            <TicketsByStatusChart data={data.ticketsByStatus} />
            <LeadsByStatusChart data={data.leadsByStatus} />
          </div>
        </>
      ))}
    </div>
  );
}

function AnalyticsLoadingState() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="h-3 w-20 animate-pulse rounded bg-muted" />
              <div className="mt-3 h-7 w-14 animate-pulse rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="p-6">
          <div className="h-64 w-full animate-pulse rounded-lg bg-muted" />
        </CardContent>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="p-6">
            <div className="h-56 w-full animate-pulse rounded-lg bg-muted" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="h-56 w-full animate-pulse rounded-lg bg-muted" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function AnalyticsErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center gap-3 p-16 text-center">
        <AlertTriangle className="h-8 w-8 text-red-400" />
        <p className="font-medium">Couldn&apos;t load analytics</p>
        <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" />
          Try again
        </Button>
      </CardContent>
    </Card>
  );
}

function AnalyticsEmptyState() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center gap-2 p-16 text-center">
        <MessagesSquare className="h-8 w-8 text-muted-foreground" />
        <p className="font-medium">No activity yet</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Once customers start chatting with Aegis, or you add leads and tickets, your analytics will show up here.
        </p>
      </CardContent>
    </Card>
  );
}
