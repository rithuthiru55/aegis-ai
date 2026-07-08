import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { getChatClient, CHAT_MODEL, SYSTEM_PROMPT, buildContextBlock } from '@/lib/openai';
import { retrieveRelevantChunks } from '@/lib/rag';
import { checkRateLimit } from '@/lib/rate-limit';

export const maxDuration = 30;

const chatSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().min(1).max(4000),
});

/**
 * Streams the assistant's reply as newline-delimited JSON events so the client
 * can render tokens as they arrive:
 *   {"type":"meta","conversationId":"...","sources":[...]}
 *   {"type":"token","content":"..."}            (repeated)
 *   {"type":"done","messageId":"..."}
 *   {"type":"error","message":"..."}             (only on failure)
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: profile } = await supabase.from('profiles').select('organization_id').eq('id', user.id).single();
  if (!profile?.organization_id) {
    return NextResponse.json({ error: 'No organization found for this user' }, { status: 400 });
  }
  const organizationId = profile.organization_id;

  const { allowed, retryAfterSeconds } = checkRateLimit(`chat:${user.id}`, 20, 60 * 1000);
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many messages. Please slow down and try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } }
    );
  }

  const body = await request.json();
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request', details: parsed.error.flatten() }, { status: 400 });
  }

  let { conversationId } = parsed.data;
  const { message } = parsed.data;

  if (!conversationId) {
    const { data: newConversation, error } = await supabase
      .from('conversations')
      .insert({ organization_id: organizationId, user_id: user.id, title: message.slice(0, 80), channel: 'dashboard' })
      .select('id')
      .single();

    if (error || !newConversation) {
      return NextResponse.json({ error: 'Could not create conversation' }, { status: 500 });
    }
    conversationId = newConversation.id;
  }

  const { data: history } = await supabase
    .from('messages')
    .select('role, content')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(12);

  await supabase.from('messages').insert({
    conversation_id: conversationId,
    organization_id: organizationId,
    role: 'user',
    content: message,
  });

  const relevantChunks = await retrieveRelevantChunks(message, organizationId, 5);
  const contextBlock = buildContextBlock(relevantChunks);
  const sources = relevantChunks.map((c) => ({ file_name: c.file_name, similarity: c.similarity }));

  const encoder = new TextEncoder();
  const finalConversationId = conversationId;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: Record<string, unknown>) => controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));

      send({ type: 'meta', conversationId: finalConversationId, sources });

      let fullContent = '';
      let totalTokens = 0;

      try {
        const completionStream = await getChatClient().chat.completions.create({
          model: CHAT_MODEL,
          temperature: 0.3,
          stream: true,
          stream_options: { include_usage: true },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'system', content: `Knowledge base context:\n\n${contextBlock}` },
            ...(history ?? []).map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
            { role: 'user', content: message },
          ],
        });

        for await (const chunk of completionStream) {
          const delta = chunk.choices[0]?.delta?.content;
          if (delta) {
            fullContent += delta;
            send({ type: 'token', content: delta });
          }
          if (chunk.usage?.total_tokens) {
            totalTokens = chunk.usage.total_tokens;
          }
        }

        if (!fullContent) {
          fullContent = "I wasn't able to generate a response. Please try again.";
          send({ type: 'token', content: fullContent });
        }

        const service = createServiceClient();
        const { data: savedMessage } = await service
          .from('messages')
          .insert({
            conversation_id: finalConversationId,
            organization_id: organizationId,
            role: 'assistant',
            content: fullContent,
            sources,
            tokens_used: totalTokens,
          })
          .select('id')
          .single();

        await service.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', finalConversationId);

        send({ type: 'done', messageId: savedMessage?.id ?? null });
      } catch (err) {
        console.error('chat stream error', err);
        send({ type: 'error', message: 'The AI service failed to respond. Please try again.' });
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
