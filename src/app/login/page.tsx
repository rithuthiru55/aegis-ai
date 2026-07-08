'use client';
import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AuthShell } from '@/components/auth/auth-shell';
import { ConfigWarning } from '@/components/auth/config-warning';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured, toErrorMessage } from '@/lib/env';
import { validateLoginForm } from '@/lib/validation';
import { useToast } from '@/hooks/use-toast';

export default function LoginPage() {
  return (
    <React.Suspense fallback={null}>
      <LoginForm />
    </React.Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(false);
  const [form, setForm] = React.useState({ email: '', password: '' });
  const configured = React.useMemo(() => isSupabaseConfigured(), []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const validationError = validateLoginForm(form);
    if (validationError) {
      toast({ title: 'Check your details', description: validationError, variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: form.email.trim(),
        password: form.password,
      });

      if (error) {
        toast({ title: 'Could not sign in', description: error.message, variant: 'destructive' });
        setLoading(false);
        return;
      }

      toast({ title: 'Login successful', description: 'Redirecting you to your dashboard…', variant: 'success' });

      // Give the user a moment to see the confirmation toast before we
      // navigate away and unmount this page. Keep `loading` true so the
      // button stays disabled and can't be double-submitted meanwhile.
      setTimeout(() => {
        router.push(searchParams.get('redirectedFrom') || '/dashboard');
        router.refresh();
      }, 600);
    } catch (err) {
      toast({
        title: 'Could not sign in',
        description: toErrorMessage(err, 'The backend is not configured yet. See the setup notice above.'),
        variant: 'destructive',
      });
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to your Aegis AI workspace."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="font-medium text-aegis-teal hover:underline">
            Sign up
          </Link>
        </>
      }
    >
      {!configured && <ConfigWarning />}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/forgot-password" className="text-xs text-muted-foreground hover:text-foreground">
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}
