'use client';
import * as React from 'react';
import { FileText, Trash2, CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { KbUploader } from '@/components/dashboard/kb-uploader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { formatDate, cn } from '@/lib/utils';
import type { KbDocument } from '@/lib/types';

const statusConfig = {
  ready: { icon: CheckCircle2, className: 'text-emerald-400', label: 'Ready' },
  processing: { icon: Loader2, className: 'text-amber-400 animate-spin', label: 'Processing' },
  failed: { icon: XCircle, className: 'text-red-400', label: 'Failed' },
};

export default function KnowledgeBasePage() {
  const { toast } = useToast();
  const [documents, setDocuments] = React.useState<KbDocument[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadDocuments = React.useCallback(() => {
    fetch('/api/kb/documents')
      .then((r) => r.json())
      .then((data) => setDocuments(data.documents ?? []))
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  async function handleDelete(id: string) {
    const res = await fetch(`/api/kb/documents?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast({ title: 'Document removed', variant: 'success' });
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } else {
      toast({ title: 'Could not remove document', variant: 'destructive' });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Knowledge Base</h1>
        <p className="text-sm text-muted-foreground">Upload the documents Aegis should answer customer questions from.</p>
      </div>

      <KbUploader onUploaded={loadDocuments} />

      <Card>
        <CardHeader>
          <CardTitle>Documents ({documents.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
          {!loading && documents.length === 0 && (
            <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
          )}
          {documents.map((doc) => {
            const config = statusConfig[doc.status];
            const Icon = config.icon;
            return (
              <div key={doc.id} className="flex items-center justify-between rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{doc.file_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(doc.file_size_bytes / 1024).toFixed(0)} KB · {doc.chunk_count} chunks · {formatDate(doc.created_at)}
                    </p>
                    {doc.status === 'failed' && doc.error_message && (
                      <p className="mt-1 text-xs text-red-400">{doc.error_message}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={cn('flex items-center gap-1.5 text-xs font-medium', config.className)}>
                    <Icon className="h-3.5 w-3.5" />
                    {config.label}
                  </span>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(doc.id)}>
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
