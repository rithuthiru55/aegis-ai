'use client';
import { motion } from 'framer-motion';
import { MessageCircle, UploadCloud, Users, UserCheck, BarChart3 } from 'lucide-react';

const features = [
  {
    icon: MessageCircle,
    title: 'AI Copilot',
    description: 'Instant, accurate answers generated from your knowledge base.',
  },
  {
    icon: UploadCloud,
    title: 'Knowledge Base',
    description: 'Upload docs, PDFs, and more. We handle the rest.',
  },
  {
    icon: UserCheck,
    title: 'Ticketing',
    description: 'Seamlessly escalate conversations to your team.',
  },
  {
    icon: Users,
    title: 'Leads & CRM',
    description: 'Capture and manage high-intent leads in one place.',
  },
  {
    icon: BarChart3,
    title: 'Analytics',
    description: 'Track performance, conversations, and team impact.',
  },
];

export function Features() {
  return (
    <section id="features" className="border-t border-border/60 py-24">
      <div className="container">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium uppercase tracking-widest text-aegis-teal">What it does</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Everything you need to deliver exceptional support
          </h2>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.45, delay: i * 0.05 }}
              className="rounded-xl border border-border bg-card p-6 transition-colors hover:border-aegis-teal/40"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-aegis-teal/30 bg-aegis-teal/10">
                <f.icon className="h-5 w-5 text-aegis-teal" strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
