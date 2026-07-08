'use client';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const COLORS = ['#2DD9C4', '#F5A524', '#818CF8', '#F87171', '#94A3B8'];

export function ConversationTrendChart({ data }: { data: { date: string; conversations: number; aiMessages: number }[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Conversation volume (14 days)</CardTitle>
      </CardHeader>
      <CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorConversations" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2DD9C4" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#2DD9C4" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 25% 18%)" vertical={false} />
            <XAxis dataKey="date" stroke="hsl(215 20% 65%)" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="hsl(215 20% 65%)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip contentStyle={{ background: 'hsl(222 40% 9%)', border: '1px solid hsl(222 25% 18%)', borderRadius: 8, fontSize: 12 }} />
            <Area type="monotone" dataKey="conversations" stroke="#2DD9C4" fill="url(#colorConversations)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function TicketsByStatusChart({ data }: { data: { status: string; count: number }[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tickets by status</CardTitle>
      </CardHeader>
      <CardContent className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 25% 18%)" vertical={false} />
            <XAxis dataKey="status" stroke="hsl(215 20% 65%)" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="hsl(215 20% 65%)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip contentStyle={{ background: 'hsl(222 40% 9%)', border: '1px solid hsl(222 25% 18%)', borderRadius: 8, fontSize: 12 }} />
            <Bar dataKey="count" fill="#2DD9C4" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function LeadsByStatusChart({ data }: { data: { status: string; count: number }[] }) {
  const filtered = data.filter((d) => d.count > 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Leads by stage</CardTitle>
      </CardHeader>
      <CardContent className="flex h-64 items-center justify-center">
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">No leads in the last 30 days.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={filtered} dataKey="count" nameKey="status" innerRadius={55} outerRadius={85} paddingAngle={3}>
                {filtered.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: 'hsl(222 40% 9%)', border: '1px solid hsl(222 25% 18%)', borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
