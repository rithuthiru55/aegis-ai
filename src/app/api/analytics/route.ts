import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('organization_id').eq('id', user.id).single();
  const orgId = profile?.organization_id;
  if (!orgId) return NextResponse.json({ error: 'No organization found' }, { status: 400 });

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [{ data: conversations }, { data: messages }, { data: leads }, { data: tickets }] = await Promise.all([
    supabase.from('conversations').select('id, status, created_at').eq('organization_id', orgId).gte('created_at', thirtyDaysAgo),
    supabase.from('messages').select('id, role, conversation_id, created_at').eq('organization_id', orgId).gte('created_at', thirtyDaysAgo),
    supabase.from('leads').select('id, status, source, created_at, value_estimate').eq('organization_id', orgId).gte('created_at', thirtyDaysAgo),
    supabase.from('tickets').select('id, status, priority, created_at').eq('organization_id', orgId).gte('created_at', thirtyDaysAgo),
  ]);

  // Conversations per day (last 14 days) for the trend chart.
  const days: { date: string; conversations: number; aiMessages: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const day = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = day.toISOString().slice(0, 10);
    const label = day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const conversationsOnDay = (conversations ?? []).filter((c) => c.created_at.startsWith(key)).length;
    const aiMessagesOnDay = (messages ?? []).filter((m) => m.role === 'assistant' && m.created_at.startsWith(key)).length;
    days.push({ date: label, conversations: conversationsOnDay, aiMessages: aiMessagesOnDay });
  }

  const resolvedConversations = (conversations ?? []).filter((c) => c.status === 'resolved').length;
  const totalConversations = (conversations ?? []).length;
  const resolutionRate = totalConversations > 0 ? Math.round((resolvedConversations / totalConversations) * 100) : 0;

  const ticketsByStatus = ['open', 'in_progress', 'waiting', 'resolved', 'closed'].map((status) => ({
    status,
    count: (tickets ?? []).filter((t) => t.status === status).length,
  }));

  const leadsByStatus = ['new', 'contacted', 'qualified', 'won', 'lost'].map((status) => ({
    status,
    count: (leads ?? []).filter((l) => l.status === status).length,
  }));

  const pipelineValue = (leads ?? []).reduce((sum, l) => sum + (Number(l.value_estimate) || 0), 0);

  return NextResponse.json({
    summary: {
      totalConversations,
      resolutionRate,
      openTickets: (tickets ?? []).filter((t) => ['open', 'in_progress'].includes(t.status)).length,
      totalLeads: (leads ?? []).length,
      pipelineValue,
    },
    trend: days,
    ticketsByStatus,
    leadsByStatus,
  });
}
