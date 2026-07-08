'use client';
import * as React from 'react';
import { Loader2, Send } from 'lucide-react';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { formatDateTime } from '@/lib/utils';
import type { Ticket } from '@/lib/types';

type TicketComment = { id: string; author_id: string | null; body: string; created_at: string };

const priorityVariant: Record<Ticket['priority'], 'secondary' | 'warning' | 'destructive' | 'default'> = {
  low: 'secondary',
  medium: 'default',
  high: 'warning',
  urgent: 'destructive',
};

export function TicketDetailSheet({
  ticket,
  open,
  onOpenChange,
}: {
  ticket: Ticket | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { toast } = useToast();
  const [comments, setComments] = React.useState<TicketComment[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [body, setBody] = React.useState('');
  const [posting, setPosting] = React.useState(false);

  React.useEffect(() => {
    if (!ticket || !open) return;
    setLoading(true);
    fetch(`/api/tickets/${ticket.id}/comments`)
      .then((r) => r.json())
      .then((data) => setComments(data.comments ?? []))
      .finally(() => setLoading(false));
  }, [ticket, open]);

  async function handlePostComment() {
    if (!ticket || !body.trim()) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/tickets/${ticket.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: body.trim() }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setComments((prev) => [...prev, data.comment]);
      setBody('');
    } catch {
      toast({ title: 'Could not post comment', variant: 'destructive' });
    } finally {
      setPosting(false);
    }
  }

  if (!ticket) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col overflow-y-auto sm:max-w-lg">
        <div>
          <p className="text-xs text-muted-foreground">Ticket</p>
          <h2 className="mt-1 font-display text-lg font-semibold">{ticket.subject}</h2>
          <div className="mt-2 flex items-center gap-2">
            <Badge variant={priorityVariant[ticket.priority]}>{ticket.priority}</Badge>
            <Badge variant="outline">{ticket.status.replace('_', ' ')}</Badge>
          </div>
          {ticket.description && <p className="mt-4 text-sm text-muted-foreground">{ticket.description}</p>}
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            <p>Customer: {ticket.customer_name || '—'}</p>
            <p>Email: {ticket.customer_email || '—'}</p>
            <p>Created: {formatDateTime(ticket.created_at)}</p>
            <p>Updated: {formatDateTime(ticket.updated_at)}</p>
          </div>
        </div>

        <Separator className="my-4" />

        <div className="flex-1 space-y-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Internal notes</p>
          {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          {!loading && comments.length === 0 && <p className="text-sm text-muted-foreground">No notes yet on this ticket.</p>}
          {comments.map((c) => (
            <div key={c.id} className="rounded-lg border border-border bg-background/40 p-3">
              <p className="whitespace-pre-wrap text-sm">{c.body}</p>
              <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(c.created_at)}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex gap-2">
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Add an internal note…"
            className="min-h-[44px] flex-1 resize-none"
            rows={2}
          />
          <Button size="icon" onClick={handlePostComment} disabled={posting || !body.trim()}>
            {posting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
