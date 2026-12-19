import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { subscribePrivateChannel } from '@/lib/privateChannel';

export function useChatTyping(conversationId: string, accountId: string, peerId: string, enabled: boolean) {
  const [typing, setTyping] = useState(false);
  const channel = useRef<RealtimeChannel>();
  const ready = useRef(false);
  const idle = useRef<number>();
  const expiry = useRef<number>();
  const lastSent = useRef(0);

  const stop = useCallback(() => {
    window.clearTimeout(idle.current);
    lastSent.current = 0;
    if (ready.current && channel.current) void channel.current.send({ type: 'broadcast', event: 'typing', payload: { sender: accountId, active: false } }).catch(() => {});
  }, [accountId]);

  useEffect(() => {
    setTyping(false);
    if (!enabled) return;
    let disposed = false;
    const release = subscribePrivateChannel('skillo-typing:' + conversationId, (current, isActive) => {
      channel.current = current;
      current.on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (disposed || !isActive() || payload?.sender !== peerId) return;
        window.clearTimeout(expiry.current);
        setTyping(payload.active === true);
        if (payload.active === true) expiry.current = window.setTimeout(() => setTyping(false), 3500);
      }).subscribe(status => {
        if (!disposed && isActive()) ready.current = status === 'SUBSCRIBED';
      });
    }, () => { ready.current = false; });
    return () => {
      disposed = true;
      stop();
      ready.current = false;
      channel.current = undefined;
      window.clearTimeout(expiry.current);
      release();
    };
  }, [conversationId, peerId, enabled, stop]);

  function input(value: string) {
    if (!enabled || !value.trim()) { stop(); return; }
    if (ready.current && channel.current && Date.now() - lastSent.current > 800) {
      lastSent.current = Date.now();
      void channel.current.send({ type: 'broadcast', event: 'typing', payload: { sender: accountId, active: true } }).catch(() => {});
    }
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(stop, 2000);
  }

  return { typing: enabled && typing, input, stop };
}
