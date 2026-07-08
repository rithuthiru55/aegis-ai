'use client';
import * as React from 'react';
import { Send, Loader2, FileText, Bot, User as UserIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { MessageSource } from '@/lib/types';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: MessageSource[];
  streaming?: boolean;
};

/** Parses newline-delimited JSON events emitted by /api/chat as they arrive. */
async function* readStreamEvents(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIndex: number;
    while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, newlineIndex).trim();
      buffer = buffer.slice(newlineIndex + 1);
      if (line) {
        try {
          yield JSON.parse(line);
        } catch {
          // ignore malformed partial line
        }
      }
    }
  }
}

export function ChatWindow() {
  const { toast } = useToast();
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [conversationId, setConversationId] = React.useState<string | undefined>(undefined);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  async function sendMessage() {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: trimmed };
    const assistantId = crypto.randomUUID();
    setMessages((prev) => [...prev, userMessage, { id: assistantId, role: 'assistant', content: '', sources: [], streaming: true }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId, message: trimmed }),
      });

      if (!res.ok || !res.body) throw new Error('Request failed');

      for await (const event of readStreamEvents(res.body)) {
        if (event.type === 'meta') {
          setConversationId(event.conversationId);
          setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, sources: event.sources ?? [] } : m)));
        } else if (event.type === 'token') {
          setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + event.content } : m)));
        } else if (event.type === 'error') {
          toast({ title: 'Something went wrong', description: event.message, variant: 'destructive' });
        } else if (event.type === 'done') {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, id: event.messageId ?? m.id, streaming: false } : m))
          );
        }
      }
    } catch {
      toast({ title: 'Something went wrong', description: 'The AI could not respond. Please try again.', variant: 'destructive' });
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col rounded-xl border border-border bg-card">
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-6">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-muted-foreground">
            <Bot className="h-8 w-8 text-aegis-teal" />
            <p className="text-sm">Ask anything covered in your knowledge base.</p>
            <p className="text-xs">Try: &ldquo;What&apos;s our refund policy?&rdquo;</p>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={cn('flex gap-3', m.role === 'user' && 'flex-row-reverse')}>
            <div
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                m.role === 'user' ? 'bg-secondary' : 'bg-aegis-teal/15'
              )}
            >
              {m.role === 'user' ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4 text-aegis-teal" />}
            </div>
            <div className={cn('max-w-[75%] rounded-2xl px-4 py-3 text-sm', m.role === 'user' ? 'bg-secondary' : 'bg-accent')}>
              <p className="whitespace-pre-wrap leading-relaxed">
                {m.content}
                {m.streaming && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-aegis-teal align-text-bottom" />}
              </p>
              {m.sources && m.sources.length > 0 && (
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
      </div>

      <div className="flex items-end gap-2 border-t border-border p-4">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          placeholder="Message Aegis…"
          className="min-h-[44px] flex-1 resize-none"
          rows={1}
        />
        <Button onClick={sendMessage} disabled={loading || !input.trim()} size="icon">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}
