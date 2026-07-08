import Link from 'next/link';
import { ShieldCheck, Twitter, Linkedin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-border/60 py-10">
      <div className="container flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground md:flex-row">
        <div>
          <div className="flex items-center gap-2 font-display font-semibold text-foreground">
            <ShieldCheck className="h-4 w-4 text-aegis-teal" />
            Aegis AI
          </div>
          <p className="mt-1 text-xs text-muted-foreground/70">AI that understands your docs.</p>
        </div>

        <p className="text-center">© {new Date().getFullYear()} Aegis AI. Built as a portfolio demonstration project.</p>

        <div className="flex items-center gap-6">
          <Link href="/login" className="hover:text-foreground">
            Log in
          </Link>
          <Link href="/signup" className="hover:text-foreground">
            Sign up
          </Link>
          <div className="flex items-center gap-3 border-l border-border/60 pl-4">
            <a href="https://twitter.com" target="_blank" rel="noreferrer" aria-label="Twitter" className="hover:text-foreground">
              <Twitter className="h-4 w-4" />
            </a>
            <a href="https://linkedin.com" target="_blank" rel="noreferrer" aria-label="LinkedIn" className="hover:text-foreground">
              <Linkedin className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
