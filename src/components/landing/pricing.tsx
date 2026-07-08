'use client';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const plans = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    description: 'Try Aegis on a single knowledge base.',
    features: ['1 knowledge base (25 docs)', '100 AI conversations / mo', 'Lead & ticket management', 'Community support'],
    cta: 'Start free',
    featured: false,
  },
  {
    name: 'Pro',
    price: '$79',
    period: '/ month',
    description: 'For growing support teams.',
    features: [
      'Unlimited knowledge bases',
      '2,500 AI conversations / mo',
      'Full analytics dashboard',
      'Priority email support',
      'Custom ticket workflows',
    ],
    cta: 'Start 14-day trial',
    featured: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    description: 'For multi-brand or high-volume operations.',
    features: ['Unlimited conversations', 'SSO & audit logs', 'Dedicated success manager', 'Custom data retention'],
    cta: 'Talk to sales',
    featured: false,
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="border-t border-border/60 py-24">
      <div className="container">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium uppercase tracking-widest text-aegis-teal">Pricing</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Straightforward plans, no seat tax
          </h2>
        </div>

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={cn(
                'flex flex-col rounded-2xl border p-8',
                plan.featured ? 'border-aegis-teal/60 bg-card shadow-[0_0_0_1px_rgba(45,217,196,0.15)]' : 'border-border bg-card'
              )}
            >
              {plan.featured && (
                <span className="mb-4 inline-block w-fit rounded-full bg-aegis-teal/15 px-3 py-1 text-xs font-medium text-aegis-teal">
                  Most popular
                </span>
              )}
              <h3 className="font-display text-xl font-semibold">{plan.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="font-display text-4xl font-semibold">{plan.price}</span>
                <span className="text-sm text-muted-foreground">{plan.period}</span>
              </div>

              <ul className="mt-6 flex-1 space-y-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-aegis-teal" />
                    {f}
                  </li>
                ))}
              </ul>

              <Button className="mt-8" variant={plan.featured ? 'default' : 'outline'} asChild>
                <Link href={plan.name === 'Enterprise' ? '#contact' : '/signup'}>{plan.cta}</Link>
              </Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
