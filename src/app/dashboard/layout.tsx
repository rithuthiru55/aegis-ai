import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Sidebar } from '@/components/dashboard/sidebar';
import { Topbar } from '@/components/dashboard/topbar';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, organization_id, organizations(name)')
    .eq('id', user.id)
    .single();

  const orgName = (profile?.organizations as unknown as { name: string } | null)?.name || 'Your workspace';

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex flex-1 flex-col">
        <Topbar fullName={profile?.full_name ?? null} email={user.email ?? ''} orgName={orgName} />
        <main className="flex-1 bg-background p-6">{children}</main>
      </div>
    </div>
  );
}
