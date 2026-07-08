'use client';
import * as React from 'react';
import { Clock, Gift, ShieldCheck, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { toErrorMessage } from '@/lib/env';

const trustPoints = [
  { icon: Clock, title: 'Response within', value: '24 hours' },
  { icon: Gift, title: 'No commitment', value: '14-day trial' },
  { icon: ShieldCheck, title: 'Security', value: 'Enterprise-grade' },
];

export function ContactForm() {
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(false);
  const [form, setForm] = React.useState({ name: '', email: '', company: '', message: '' });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || 'Request failed');
      }
      toast({ title: 'Message sent', description: "We'll get back to you within one business day.", variant: 'success' });
      setForm({ name: '', email: '', company: '', message: '' });
    } catch (err) {
      toast({
        title: "Couldn't send your message",
        description: toErrorMessage(err, 'Please try again in a moment.'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="contact" className="border-t border-border/60 py-24">
      <div className="container grid gap-12 lg:grid-cols-2">
        <div className="flex flex-col">
          <p className="text-sm font-medium uppercase tracking-widest text-aegis-teal">Contact</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Let&apos;s automate your support
          </h2>
          <p className="mt-4 max-w-md text-muted-foreground">
            Tell us a bit about your team and we&apos;ll show you how Aegis AI can help.
          </p>

          <div className="mt-10 grid grid-cols-3 gap-4">
            {trustPoints.map((t) => (
              <div key={t.title}>
                <t.icon className="h-5 w-5 text-aegis-teal" strokeWidth={1.75} />
                <p className="mt-2 text-xs text-muted-foreground">{t.title}</p>
                <p className="text-sm font-medium">{t.value}</p>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-border bg-card p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Work email</Label>
              <Input id="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="company">Company</Label>
            <Input id="company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="message">What are you hoping to solve?</Label>
            <Textarea id="message" required rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Send message
          </Button>
        </form>
      </div>
    </section>
  );
}
