import { useCallback, useEffect, useRef, useState } from 'react';
import { loadMessagePage } from '@/lib/messaging';
import { mergeMessages } from '@/services/chatLogic';
import type { ChatMessage } from '@/types';

export function useChatThread(id: string, version: number, reconnect: number) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [retry, setRetry] = useState(0);
  const rows = useRef<ChatMessage[]>([]);
  const initialized = useRef(false);
  const cursor = useRef(0);
  const olderRequest = useRef<AbortController>();
  const live = useRef(false);

  const merge = useCallback((incoming: ChatMessage[]) => {
    rows.current = mergeMessages(rows.current, incoming);
    setMessages(rows.current);
  }, []);

  useEffect(() => {
    live.current = true;
    return () => { live.current = false; olderRequest.current?.abort(); };
  }, [id]);

  useEffect(() => {
    const request = new AbortController();
    async function synchronize() {
      try {
        if (!initialized.current) {
          const page = await loadMessagePage(id, request.signal);
          if (request.signal.aborted) return;
          setHasOlder(page.length === 50);
          cursor.current = Math.max(0, ...page.map(message => message.change_no));
          initialized.current = true;
          merge(page);
        } else {
          let after = cursor.current;
          // The conversation lock makes change numbers monotonic within a chat.
          // Fetch just changed rows, including tombstones and older edits.
          while (!request.signal.aborted) {
            const page = await loadMessagePage(id, request.signal, { changedAfter: after });
            if (request.signal.aborted) return;
            if (!page.length) break;
            const oldest = rows.current[0]?.message_no ?? 0;
            const visible = page.filter(message => message.message_no >= oldest || rows.current.some(row => row.id === message.id));
            if (visible.length) merge(visible);
            after = page[page.length - 1].change_no;
            cursor.current = after;
            if (page.length < 100) break;
          }
        }
        if (!request.signal.aborted) setStatus('ready');
      } catch {
        if (!request.signal.aborted) setStatus('error');
      }
    }
    void synchronize();
    return () => request.abort();
  }, [id, version, reconnect, retry, merge]);

  const older = useCallback(async (beforeMerge: () => void) => {
    if (olderRequest.current || !rows.current.length || !hasOlder) return;
    const request = new AbortController();
    olderRequest.current = request;
    setLoadingOlder(true);
    try {
      const page = await loadMessagePage(id, request.signal, { before: rows.current[0].message_no });
      if (!request.signal.aborted) {
        beforeMerge();
        merge(page);
        setHasOlder(page.length === 50);
      }
    } catch {
      if (!request.signal.aborted) setStatus('error');
    } finally {
      if (olderRequest.current === request) olderRequest.current = undefined;
      if (live.current) setLoadingOlder(false);
    }
  }, [id, hasOlder, merge]);

  return { messages, status, hasOlder, loadingOlder, older, merge, retry: () => setRetry(value => value + 1) };
}
