'use client';
import * as React from 'react';

type Toast = { id: string; title: string; description?: string; variant?: 'default' | 'destructive' | 'success' };
type ToastContextValue = { toasts: Toast[]; toast: (t: Omit<Toast, 'id'>) => void; dismiss: (id: string) => void };

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = React.useCallback(
    (t: Omit<Toast, 'id'>) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((prev) => [...prev, { ...t, id }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`rounded-lg border p-4 shadow-lg backdrop-blur-md animate-in slide-in-from-bottom-2 fade-in ${
              t.variant === 'destructive'
                ? 'border-red-500/30 bg-red-950/80 text-red-100'
                : t.variant === 'success'
                ? 'border-emerald-500/30 bg-emerald-950/80 text-emerald-100'
                : 'border-border bg-card text-card-foreground'
            }`}
          >
            <p className="text-sm font-medium">{t.title}</p>
            {t.description && <p className="mt-1 text-xs opacity-80">{t.description}</p>}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
