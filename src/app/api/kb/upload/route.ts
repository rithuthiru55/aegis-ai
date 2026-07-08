import { NextRequest, NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { detectFileType } from '@/lib/document-parser';
import { processDocument } from '@/lib/rag';

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('organization_id').eq('id', user.id).single();
  if (!profile?.organization_id) return NextResponse.json({ error: 'No organization found' }, { status: 400 });

  const formData = await request.formData();
  const file = formData.get('file') as File | null;
  if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

  const fileType = detectFileType(file.name, file.type);
  if (!fileType) {
    return NextResponse.json({ error: 'Unsupported file type. Upload a PDF, DOCX, or TXT file.' }, { status: 400 });
  }

  const MAX_SIZE = 20 * 1024 * 1024; // 20MB
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: 'File is too large. Maximum size is 20MB.' }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const service = createServiceClient();

  const storagePath = `${profile.organization_id}/${Date.now()}-${file.name}`;
  const { error: uploadError } = await service.storage.from('kb-documents').upload(storagePath, buffer, {
    contentType: file.type,
    upsert: false,
  });

  if (uploadError) {
    return NextResponse.json({ error: `Upload failed: ${uploadError.message}` }, { status: 500 });
  }

  const { data: document, error: docError } = await service
    .from('kb_documents')
    .insert({
      organization_id: profile.organization_id,
      uploaded_by: user.id,
      file_name: file.name,
      file_type: fileType,
      file_size_bytes: file.size,
      storage_path: storagePath,
      status: 'processing',
    })
    .select()
    .single();

  if (docError || !document) {
    return NextResponse.json({ error: 'Could not create document record' }, { status: 500 });
  }

  // Process synchronously so the response reflects final status. For very large
  // files in production, move this into a queue/background function instead.
  await processDocument({
    documentId: document.id,
    organizationId: profile.organization_id,
    buffer,
    fileType,
  });

  const { data: finalDocument } = await service.from('kb_documents').select('*').eq('id', document.id).single();

  return NextResponse.json({ document: finalDocument });
}
