import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/shared/lib/apiClient';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { Card, CardContent } from '@/shared/components/ui/Card';

interface ChatRoom {
  id: string;
  name: string;
  type: string;
  unreadCount: number;
}

interface ChatMessage {
  id: string;
  content: string;
  senderName: string;
  createdAt: string;
}

export function ChatPage() {
  const queryClient = useQueryClient();
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const { data: rooms } = useQuery({
    queryKey: ['chat-rooms'],
    queryFn: () => apiRequest<ChatRoom[]>('/chat/rooms'),
  });

  const { data: messages } = useQuery({
    queryKey: ['chat-messages', selectedRoom],
    queryFn: () => apiRequest<ChatMessage[]>(`/chat/rooms/${selectedRoom}/messages`),
    enabled: !!selectedRoom,
  });

  const sendMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/chat/rooms/${selectedRoom}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: message }),
      }),
    onSuccess: () => {
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['chat-messages', selectedRoom] });
      queryClient.invalidateQueries({ queryKey: ['chat-rooms'] });
    },
  });

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Chat</h2>
      <div className="flex h-[calc(100vh-10rem)] gap-4">
      <Card className="w-72 shrink-0 overflow-y-auto">
        <CardContent className="space-y-1 p-2 pt-4">
          {(rooms ?? []).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedRoom(r.id)}
              className={`w-full rounded-lg px-3 py-2 text-left text-sm ${
                selectedRoom === r.id ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-slate-50'
              }`}
            >
              <span className="font-medium">{r.name || r.type}</span>
              {r.unreadCount > 0 && (
                <span className="ml-2 rounded-full bg-indigo-600 px-1.5 text-xs text-white">{r.unreadCount}</span>
              )}
            </button>
          ))}
        </CardContent>
      </Card>

      <Card className="flex flex-1 flex-col">
        {selectedRoom ? (
          <>
            <CardContent className="flex-1 space-y-3 overflow-y-auto py-4">
              {(messages ?? []).map((m) => (
                <div key={m.id} className="rounded-lg bg-slate-50 px-3 py-2">
                  <p className="text-xs font-medium text-slate-500">{m.senderName}</p>
                  <p className="text-sm">{m.content}</p>
                </div>
              ))}
            </CardContent>
            <div className="flex gap-2 border-t p-4">
              <Input
                placeholder="Type a message…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && message.trim() && sendMutation.mutate()}
              />
              <Button onClick={() => sendMutation.mutate()} disabled={!message.trim()} loading={sendMutation.isPending}>
                Send
              </Button>
            </div>
          </>
        ) : (
          <CardContent className="flex flex-1 items-center justify-center text-slate-500">
            Select a conversation
          </CardContent>
        )}
      </Card>
      </div>
    </div>
  );
}
