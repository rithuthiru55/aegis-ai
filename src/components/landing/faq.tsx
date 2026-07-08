'use client';
import * as React from 'react';
import { Plus, Minus, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

const faqs = [
  {
    q: 'How does Aegis know what to answer?',
    a: 'You upload PDFs, Word docs, or text files to a knowledge base. Aegis splits them into chunks, embeds each one, and retrieves the most relevant passages for every customer question before generating a reply — this is retrieval-augmented generation (RAG), so answers are grounded in what you actually wrote, not general internet knowledge.',
  },
  {
    q: "What happens when Aegis doesn't know the answer?",
    a: "It says so, rather than guessing. Depending on how you configure escalation, it either creates a support ticket automatically or offers the customer a way to reach a human — the conversation and everything Aegis tried stays attached for whoever picks it up.",
  },
  {
    q: 'Can I see why the AI gave a specific answer?',
    a: 'Yes. Every AI message stores the source documents and similarity scores it used, visible right in the conversation view, so you can audit or correct it.',
  },
  {
    q: 'Do I need to know how to code to set this up?',
    a: 'No. Uploading documents, managing leads and tickets, and reading analytics are all handled through the dashboard. Development knowledge is only useful if you want to embed the chat widget on a custom site.',
  },
  {
    q: 'What file types are supported for the knowledge base?',
    a: 'PDF, DOCX, and TXT today. Each upload is processed asynchronously — you can keep working while it indexes in the background.',
  },
  {
    q: 'Can I cancel or change plans later?',
    a: 'Yes, at any time from account settings. Downgrading takes effect at the end of your current billing period; nothing is deleted immediately.',
  },
];

export function FAQ() {
  const [open, setOpen] = React.useState<number | null>(0);

  return (
    <section id="faq" className="border-t border-border/60 py-24">
      <div className="container">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium uppercase tracking-widest text-aegis-teal">FAQ</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">Questions worth answering upfront</h2>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="divide-y divide-border rounded-xl border border-border bg-card">
            {faqs.map((item, i) => (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpen(open === i ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-accent/40"
                  aria-expanded={open === i}
                  aria-controls={`faq-panel-${i}`}
                >
                  <span className="font-medium">{item.q}</span>
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground">
                    {open === i ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  </span>
                </button>
                <div
                  id={`faq-panel-${i}`}
                  role="region"
                  className={cn('grid transition-all duration-300 ease-out', open === i ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}
                >
                  <div className="overflow-hidden px-6 pb-5 text-sm leading-relaxed text-muted-foreground">{item.a}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-center justify-center gap-6 rounded-2xl border border-border bg-card p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-aegis-teal/40 bg-aegis-teal/10">
              <ShieldCheck className="h-8 w-8 text-aegis-teal" strokeWidth={1.75} />
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              We use retrieval-augmented generation (RAG). Aegis splits your documents, embeds them, and retrieves
              the most relevant passages before generating a grounded, cited response.
              <span className="mt-3 block font-medium text-foreground">No guessing, no hallucinations.</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
