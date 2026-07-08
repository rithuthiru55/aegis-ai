import { NextRequest, NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('organization_id').eq('id', user.id).single();
  if (!profile?.organization_id) return NextResponse.json({ documents: [] });

  const { data, error } = await supabase
    .from('kb_documents')
    .select('id, file_name, file_type, file_size_bytes, status, chunk_count, error_message, created_at')
    .eq('organization_id', profile.organization_id)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ documents: data });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing document id' }, { status: 400 });

  const { data: profile } = await supabase.from('profiles').select('organization_id').eq('id', user.id).single();
  const service = createServiceClient();

  const { data: doc } = await service.from('kb_documents').select('storage_path, organization_id').eq('id', id).single();
  if (!doc || doc.organization_id !== profile?.organization_id) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  if (doc.storage_path) {
    await service.storage.from('kb-documents').remove([doc.storage_path]);
  }

  const { error } = await service.from('kb_documents').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
