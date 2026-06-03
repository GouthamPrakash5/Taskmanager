import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';

type ToastMessage = { id: number; text: string; type: 'success' | 'error' };

const ToastContext = createContext<{ show: (text: string, type?: 'success' | 'error') => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);

  const show = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setMessages((m) => [...m, { id, text, type }]);
    window.setTimeout(() => setMessages((m) => m.filter((x) => x.id !== id)), 4000);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              'pointer-events-auto rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg',
              m.type === 'success' ? 'bg-emerald-600' : 'bg-red-600',
            )}
          >
            {m.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
