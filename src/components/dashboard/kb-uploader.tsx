'use client';
import * as React from 'react';
import { UploadCloud, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

export function KbUploader({ onUploaded }: { onUploaded: () => void }) {
  const { toast } = useToast();
  const [dragOver, setDragOver] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  async function uploadFile(file: File) {
    const allowed = ['pdf', 'docx', 'txt'];
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !allowed.includes(ext)) {
      toast({ title: 'Unsupported file type', description: 'Upload a PDF, DOCX, or TXT file.', variant: 'destructive' });
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/kb/upload', { method: 'POST', body: formData });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Upload failed');

      if (data.document.status === 'failed') {
        toast({ title: 'Processing failed', description: data.document.error_message, variant: 'destructive' });
      } else {
        toast({
          title: 'Document indexed',
          description: `${data.document.file_name} — ${data.document.chunk_count} chunks ready to answer from.`,
          variant: 'success',
        });
      }
      onUploaded();
    } catch (err) {
      toast({ title: 'Upload failed', description: err instanceof Error ? err.message : 'Unknown error', variant: 'destructive' });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files[0];
        if (file) uploadFile(file);
      }}
      className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
        dragOver ? 'border-aegis-teal bg-aegis-teal/5' : 'border-border'
      }`}
    >
      {uploading ? <Loader2 className="h-8 w-8 animate-spin text-aegis-teal" /> : <UploadCloud className="h-8 w-8 text-muted-foreground" />}
      <div>
        <p className="text-sm font-medium">Drag a file here, or</p>
        <Button variant="link" className="h-auto p-0" onClick={() => inputRef.current?.click()} disabled={uploading}>
          browse your computer
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">PDF, DOCX, or TXT · up to 20MB</p>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.txt"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) uploadFile(file);
          e.target.value = '';
        }}
      />
    </div>
  );
}
