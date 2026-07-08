'use client';
import * as React from 'react';
import Link from 'next/link';
import { Loader2, MailCheck } from 'lucide-react';
import { AuthShell } from '@/components/auth/auth-shell';
import { ConfigWarning } from '@/components/auth/config-warning';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured, toErrorMessage } from '@/lib/env';
import { useToast } from '@/hooks/use-toast';

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [email, setEmail] = React.useState('');
  const configured = React.useMemo(() => isSupabaseConfigured(), []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        toast({ title: 'Something went wrong', description: error.message, variant: 'destructive' });
        return;
      }
      setSent(true);
    } catch (err) {
      toast({
        title: 'Something went wrong',
        description: toErrorMessage(err, 'The backend is not configured yet. See the setup notice above.'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <AuthShell title="Check your inbox" description="" footer={<Link href="/login">Back to login</Link>}>
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <MailCheck className="h-10 w-10 text-aegis-teal" />
          <p className="text-sm text-muted-foreground">
            If an account exists for <span className="text-foreground">{email}</span>, a reset link is on its way.
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Reset your password"
      description="Enter your email and we'll send a reset link."
      footer={
        <>
          Remembered it?{' '}
          <Link href="/login" className="font-medium text-aegis-teal hover:underline">
            Back to login
          </Link>
        </>
      }
    >
      {!configured && <ConfigWarning />}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Send reset link
        </Button>
      </form>
    </AuthShell>
  );
}
