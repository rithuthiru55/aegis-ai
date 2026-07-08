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
import { validateSignupForm } from '@/lib/validation';
import { useToast } from '@/hooks/use-toast';

export default function SignupPage() {
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [form, setForm] = React.useState({ fullName: '', companyName: '', email: '', password: '' });
  const configured = React.useMemo(() => isSupabaseConfigured(), []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const validationError = validateSignupForm(form);
    if (validationError) {
      toast({ title: 'Check your details', description: validationError, variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: { full_name: form.fullName.trim(), company_name: form.companyName.trim() },
        },
      });

      if (error) {
        toast({ title: 'Could not create account', description: error.message, variant: 'destructive' });
        return;
      }

      toast({
        title: 'Signup successful',
        description: 'Check your inbox to confirm your email and activate your workspace.',
        variant: 'success',
      });
      setSubmitted(true);
    } catch (err) {
      toast({
        title: 'Could not create account',
        description: toErrorMessage(err, 'The backend is not configured yet. See the setup notice above.'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <AuthShell title="Check your inbox" description="" footer={<Link href="/login">Back to login</Link>}>
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <MailCheck className="h-10 w-10 text-aegis-teal" />
          <p className="text-sm text-muted-foreground">
            We sent a confirmation link to <span className="text-foreground">{form.email}</span>. Click it to
            activate your workspace.
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your workspace"
      description="Start with a free plan — no credit card needed."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-aegis-teal hover:underline">
            Log in
          </Link>
        </>
      }
    >
      {!configured && <ConfigWarning />}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="companyName">Company</Label>
            <Input id="companyName" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Work email</Label>
          <Input id="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            required
            minLength={8}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <p className="text-xs text-muted-foreground">At least 8 characters, including a letter and a number.</p>
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
