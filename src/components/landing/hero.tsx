'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Zap, ShieldCheck, BarChart3, FileText, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

const stats = [
  { icon: Zap, title: 'Instant answers', subtitle: '24/7 AI powered' },
  { icon: ShieldCheck, title: 'Docs grounded', subtitle: '100% source based' },
  { icon: BarChart3, title: 'Built for teams', subtitle: 'Collaborate & scale' },
];

const logos = ['Acme Co', 'Boltshift', 'CloudWave', 'Spherule', 'Pixels', 'Layers'];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-grid pb-24 pt-20 md:pt-28">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-gradient-to-b from-aegis-teal/10 via-transparent to-transparent"
        aria-hidden
      />

      <div className="container relative">
        <div className="grid items-center gap-16 md:grid-cols-2">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs uppercase tracking-wide text-muted-foreground"
            >
              AI-powered customer support
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.05 }}
              className="text-balance font-display text-4xl font-semibold leading-[1.08] tracking-tight md:text-5xl lg:text-6xl"
            >
              The AI copilot for{' '}
              <span className="bg-gradient-to-r from-aegis-teal to-sky-400 bg-clip-text text-transparent">
                support teams
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12 }}
              className="mt-6 max-w-xl text-lg text-muted-foreground"
            >
              Aegis AI understands your documentation and resolves customer questions instantly — so your team
              can focus on what matters.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16 }}
              className="mt-8 grid grid-cols-3 gap-4 sm:max-w-md"
            >
              {stats.map((s) => (
                <div key={s.title}>
                  <s.icon className="h-5 w-5 text-aegis-teal" strokeWidth={1.75} />
                  <p className="mt-2 text-sm font-medium">{s.title}</p>
                  <p className="text-xs text-muted-foreground">{s.subtitle}</p>
                </div>
              ))}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.22 }}
              className="mt-8 flex flex-col gap-3 sm:flex-row"
            >
              <Button size="lg" asChild>
                <Link href="/signup">
                  Start free trial <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="#contact">Book a demo</a>
              </Button>
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="mt-10">
              <p className="text-xs uppercase tracking-widest text-muted-foreground/70">Trusted by growing teams worldwide</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground/60">
                {logos.map((l) => (
                  <span key={l} className="font-display">
                    {l}
                  </span>
                ))}
              </div>
            </motion.div>
          </div>

          <ChatMockup />
        </div>
      </div>
    </section>
  );
}

/**
 * Signature element: a mock of the actual product experience — a live
 * copilot answering a real customer question with cited sources — rather
 * than an abstract illustration. It's the clearest, fastest way to show
 * what "grounded answers" means before a single word of copy is read.
 */
function ChatMockup() {
  const sources = [
    { title: 'Refunds & Returns Policy', meta: 'Page 3' },
    { title: 'Terms of Service', meta: 'Section 8.2' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.15 }}
      className="relative mx-auto w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl shadow-black/40"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-2 text-xs font-medium">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-aegis-teal opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-aegis-teal" />
          </span>
          Live AI Copilot
        </div>
        <span className="text-xs text-muted-foreground">24/7 coverage</span>
      </div>

      <div className="space-y-4 p-5">
        <div className="flex justify-end">
          <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-secondary px-4 py-2.5 text-sm">
            What&apos;s your refund policy?
          </div>
        </div>

        <div className="flex gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-aegis-teal/40 bg-aegis-teal/10 text-xs font-semibold text-aegis-teal">
            A
          </div>
          <div className="max-w-[85%] space-y-3">
            <div className="rounded-2xl rounded-tl-sm border border-border bg-background px-4 py-2.5 text-sm leading-relaxed">
              We offer a 30-day money-back guarantee. If you&apos;re not satisfied, contact our support team and
              we&apos;ll process your refund within 5–7 business days.
            </div>

            <div>
              <p className="mb-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">Sources</p>
              <div className="space-y-1.5">
                {sources.map((s) => (
                  <div
                    key={s.title}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>
                        {s.title}
                        <span className="ml-1.5 text-muted-foreground">· {s.meta}</span>
                      </span>
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border px-5 py-4">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-medium text-aegis-teal">
            <ShieldCheck className="h-3.5 w-3.5" />
            Grounded answers
          </span>
          <span className="text-muted-foreground">100% docs-based</span>
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">AI that cites its sources so you can trust every answer.</p>
      </div>
    </motion.div>
  );
}
