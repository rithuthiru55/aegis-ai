'use client';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { createClient } from '@/lib/supabase/client';
import { initials } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { toErrorMessage } from '@/lib/env';

export function Topbar({ fullName, email, orgName }: { fullName: string | null; email: string; orgName: string }) {
  const router = useRouter();
  const { toast } = useToast();

  async function handleLogout() {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push('/login');
      router.refresh();
    } catch (err) {
      toast({ title: 'Could not log out', description: toErrorMessage(err), variant: 'destructive' });
    }
  }

  return (
    <header className="flex h-16 items-center justify-between border-b border-border px-6">
      <div>
        <p className="text-sm text-muted-foreground">{orgName}</p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
              <AvatarFallback>{initials(fullName)}</AvatarFallback>
            </Avatar>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>
            <p className="font-medium">{fullName || 'Account'}</p>
            <p className="text-xs font-normal text-muted-foreground">{email}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
