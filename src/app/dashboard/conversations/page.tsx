'use client';
import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { Bot, User as UserIcon, FileText } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn, formatDateTime, truncate } from '@/lib/utils';
import type { Conversation, Message } from '@/lib/types';

export default function ConversationsPage() {
  return (
    <React.Suspense fallback={null}>
      <ConversationsView />
    </React.Suspense>
  );
}

function ConversationsView() {
  const searchParams = useSearchParams();
  const [conversations, setConversations] = React.useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>(searchParams.get('id'));
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch('/api/conversations')
      .then((r) => r.json())
      .then((data) => {
        setConversations(data.conversations ?? []);
        if (!selectedId && data.conversations?.length) setSelectedId(data.conversations[0].id);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (!selectedId) return;
    fetch(`/api/conversations/${selectedId}`)
      .then((r) => r.json())
      .then((data) => setMessages(data.messages ?? []));
  }, [selectedId]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-semibold">Conversations</h1>
        <p className="text-sm text-muted-foreground">Every AI and customer exchange, with full source attribution.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Card className="h-[calc(100vh-13rem)] overflow-y-auto">
          <CardContent className="space-y-1 p-2">
            {loading && <p className="p-4 text-sm text-muted-foreground">Loading…</p>}
            {!loading && conversations.length === 0 && (
              <p className="p-4 text-sm text-muted-foreground">No conversations yet.</p>
            )}
            {conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={cn(
                  'w-full rounded-lg p-3 text-left text-sm transition-colors',
                  selectedId === c.id ? 'bg-aegis-teal/10' : 'hover:bg-accent'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">{truncate(c.title, 34)}</p>
                  <Badge variant={c.status === 'open' ? 'success' : c.status === 'escalated' ? 'warning' : 'secondary'} className="shrink-0">
                    {c.status}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(c.updated_at)}</p>
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="h-[calc(100vh-13rem)] overflow-y-auto">
          <CardContent className="space-y-4 p-6">
            {!selectedId && <p className="text-sm text-muted-foreground">Select a conversation to view its transcript.</p>}
            {messages.map((m) => (
              <div key={m.id} className={cn('flex gap-3', m.role === 'user' && 'flex-row-reverse')}>
                <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', m.role === 'user' ? 'bg-secondary' : 'bg-aegis-teal/15')}>
                  {m.role === 'user' ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4 text-aegis-teal" />}
                </div>
                <div className={cn('max-w-[75%] rounded-2xl px-4 py-3 text-sm', m.role === 'user' ? 'bg-secondary' : 'bg-accent')}>
                  <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                  {m.sources?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-border/60 pt-2">
                      {m.sources.map((s, i) => (
                        <span key={i} className="inline-flex items-center gap-1 rounded-full bg-background/60 px-2 py-0.5 text-xs text-muted-foreground">
                          <FileText className="h-3 w-3" />
                          {s.file_name} · {(s.similarity * 100).toFixed(0)}%
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
