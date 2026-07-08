import { AlertTriangle } from 'lucide-react';

export function ConfigWarning() {
  return (
    <div className="mb-6 flex gap-3 rounded-lg border border-amber-500/30 bg-amber-950/40 p-4 text-sm text-amber-200">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-medium">Backend not connected yet</p>
        <p className="mt-1 text-amber-200/80">
          This workspace needs real Supabase credentials before accounts can be created. Copy{' '}
          <code className="rounded bg-black/20 px-1 py-0.5">.env.example</code> to{' '}
          <code className="rounded bg-black/20 px-1 py-0.5">.env.local</code>, add your project keys, and restart
          the dev server. See <code className="rounded bg-black/20 px-1 py-0.5">README.md</code> for the full
          setup steps.
        </p>
      </div>
    </div>
  );
}
