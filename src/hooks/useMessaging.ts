import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { subscribePrivateChannel } from '@/lib/privateChannel';
import { loadChats, loadChatPeer, openChat, type ChatAvatarCache } from '@/lib/messaging';
import { totalUnread } from '@/services/chatLogic';
import type { ChatSummary } from '@/types';

export function useMessaging(accountId: string) {
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [connection, setConnection] = useState<'connecting' | 'connected' | 'offline'>('connecting');
  const [reconnect, setReconnect] = useState(0);
  const active = useRef(false);
  const connected = useRef(false);
  const controller = useRef<AbortController>();
  const cache = useRef<ChatAvatarCache>(new Map());

  const refresh = useCallback(async () => {
    if (!accountId || !active.current) return;
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    try {
      const rows = await loadChats(request.signal, cache.current);
      if (!request.signal.aborted) {
        setChats(rows);
        setStatus('ready');
      }
    } catch {
      if (!request.signal.aborted) setStatus('error');
    } finally {
      if (controller.current === request) controller.current = undefined;
    }
  }, [accountId]);

  useEffect(() => {
    if (!accountId) return;
    active.current = true;
    connected.current = false;
    const avatarCache = cache.current;
    let disposed = false;
    let timer: number | undefined;
    const schedule = () => {
      if (disposed) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void refresh(), 80);
    };
    // One subscription per authenticated account, independent of the active page.
    // The client automatically rejoins most connection errors. A terminal CLOSED
    // state needs a fresh channel, serialized behind the old leave.
    let release: (() => void) | undefined;
    let retryChannel: number | undefined;
    function startChannel() {
      if (disposed) return;
      const previous = release;
      release = undefined;
      previous?.();
      release = subscribePrivateChannel('skillo-chat:' + accountId, (channel, isActive) => {
        const signal = () => { if (isActive()) schedule(); };
        channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_members', filter: 'profile_id=eq.' + accountId }, signal)
          .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_members', filter: 'profile_id=eq.' + accountId }, signal)
          .subscribe(state => {
            if (disposed || !isActive()) return;
            connected.current = state === 'SUBSCRIBED';
            if (connected.current) {
              window.clearTimeout(retryChannel);
              setConnection('connected');
              setReconnect(value => value + 1);
              schedule();
            } else if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT' || state === 'CLOSED') {
              setConnection('offline');
              schedule();
              if (state === 'CLOSED') queueReconnect();
            }
          });
      }, () => {
        setConnection('offline');
        queueReconnect();
      });
    }
    function queueReconnect() {
      window.clearTimeout(retryChannel);
      retryChannel = window.setTimeout(startChannel, 3000);
    }
    startChannel();
    const onFocus = () => {
      if (!document.hidden) {
        setReconnect(value => value + 1);
        schedule();
      }
    };
    const onOffline = () => { connected.current = false; setConnection('offline'); };
    const onOnline = () => { setReconnect(value => value + 1); schedule(); if (!connected.current) queueReconnect(); };
    void refresh();
    // Reconcile on focus and during disconnected periods. No routine polling
    // while a healthy Realtime subscription is delivering change signals.
    const fallback = window.setInterval(() => {
      if (!connected.current && !document.hidden && !controller.current) {
        setReconnect(value => value + 1);
        void refresh();
      }
    }, 10000);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      disposed = true;
      active.current = false;
      connected.current = false;
      controller.current?.abort();
      avatarCache.clear();
      window.clearInterval(fallback);
      window.clearTimeout(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      window.clearTimeout(retryChannel);
      release?.();
    };
  }, [accountId, refresh]);

  const begin = useCallback(async (peerId: string) => {
    const id = await openChat(peerId);
    if (active.current) await refresh();
    return id;
  }, [refresh]);
  const peerProfile = useCallback((peerId: string, signal: AbortSignal) => loadChatPeer(peerId, signal, cache.current), []);
  return useMemo(() => ({
    chats, unread: totalUnread(chats), status, connection, reconnect, refresh, begin, peerProfile,
  }), [chats, status, connection, reconnect, refresh, begin, peerProfile]);
}
