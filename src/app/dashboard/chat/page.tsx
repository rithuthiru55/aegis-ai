import { ChatWindow } from '@/components/dashboard/chat-window';

export default function ChatPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-semibold">AI Chat</h1>
        <p className="text-sm text-muted-foreground">Test how Aegis answers using your uploaded knowledge base.</p>
      </div>
      <ChatWindow />
    </div>
  );
}
