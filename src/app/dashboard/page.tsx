import Link from 'next/link';
import { MessagesSquare, Users, Ticket, BookOpenText, ArrowUpRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { StatCard } from '@/components/dashboard/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateTime, truncate } from '@/lib/utils';

export default async function DashboardOverviewPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase.from('profiles').select('organization_id, full_name').eq('id', user!.id).single();
  const orgId = profile?.organization_id;

  const [{ count: conversationCount }, { count: leadCount }, { count: openTicketCount }, { count: docCount }, { data: recentConversations }] =
    await Promise.all([
      supabase.from('conversations').select('id', { count: 'exact', head: true }).eq('organization_id', orgId),
      supabase.from('leads').select('id', { count: 'exact', head: true }).eq('organization_id', orgId),
      supabase.from('tickets').select('id', { count: 'exact', head: true }).eq('organization_id', orgId).in('status', ['open', 'in_progress']),
      supabase.from('kb_documents').select('id', { count: 'exact', head: true }).eq('organization_id', orgId),
      supabase
        .from('conversations')
        .select('id, title, customer_name, status, updated_at')
        .eq('organization_id', orgId)
        .order('updated_at', { ascending: false })
        .limit(5),
    ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Welcome back{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}</h1>
        <p className="text-sm text-muted-foreground">Here&apos;s how Aegis has been handling your support load.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Conversations" value={conversationCount ?? 0} icon={MessagesSquare} />
        <StatCard label="Leads captured" value={leadCount ?? 0} icon={Users} />
        <StatCard label="Open tickets" value={openTicketCount ?? 0} icon={Ticket} />
        <StatCard label="KB documents" value={docCount ?? 0} icon={BookOpenText} />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Recent conversations</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/conversations">
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-1">
          {recentConversations && recentConversations.length > 0 ? (
            recentConversations.map((c) => (
              <Link
                key={c.id}
                href={`/dashboard/conversations?id=${c.id}`}
                className="flex items-center justify-between rounded-lg px-3 py-3 text-sm transition-colors hover:bg-accent"
              >
                <div>
                  <p className="font-medium">{truncate(c.title, 60)}</p>
                  <p className="text-xs text-muted-foreground">{c.customer_name || 'Anonymous'} · {formatDateTime(c.updated_at)}</p>
                </div>
                <Badge variant={c.status === 'open' ? 'success' : c.status === 'escalated' ? 'warning' : 'secondary'}>
                  {c.status}
                </Badge>
              </Link>
            ))
          ) : (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No conversations yet. Start one from{' '}
              <Link href="/dashboard/chat" className="text-aegis-teal hover:underline">
                AI Chat
              </Link>
              .
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
