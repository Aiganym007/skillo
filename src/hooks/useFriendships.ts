import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { changeFriendship, loadFriendships, type FriendshipAvatarCache } from '@/lib/friendships';
import type { Friendship, FriendshipAction } from '@/types';

export function useFriendships(accountId: string) {
  const [relationships, setRelationships] = useState<Friendship[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [busyPeer, setBusyPeer] = useState<string>();
  const [actionFailed, setActionFailed] = useState(false);
  const active = useRef(false);
  const mutation = useRef(false);
  const controller = useRef<AbortController>();
  const cache = useRef<FriendshipAvatarCache>(new Map());

  const refresh = useCallback(async () => {
    if (!accountId || !active.current) return;
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    try {
      const data = await loadFriendships(request.signal, cache.current);
      if (!request.signal.aborted) {
        setRelationships(data);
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
    const avatarCache = cache.current;
    // On intervals and return to the tab, refresh from the server. Do not
    // interrupt a mutation or repeatedly restart an in-flight fetch.
    const poll = () => {
      if (!document.hidden && !mutation.current && !controller.current) void refresh();
    };
    void refresh();
    const interval = window.setInterval(poll, 15000);
    window.addEventListener('focus', poll);
    document.addEventListener('visibilitychange', poll);
    return () => {
      active.current = false;
      controller.current?.abort();
      avatarCache.clear();
      window.clearInterval(interval);
      window.removeEventListener('focus', poll);
      document.removeEventListener('visibilitychange', poll);
    };
  }, [accountId, refresh]);

  const act = useCallback(async (action: FriendshipAction, peerId: string, relationshipId?: string) => {
    if (!accountId || mutation.current || !active.current) return;
    mutation.current = true;
    controller.current?.abort();
    setBusyPeer(peerId);
    setActionFailed(false);
    try {
      await changeFriendship(action, peerId, relationshipId);
    } catch {
      if (active.current) setActionFailed(true);
    } finally {
      if (active.current) {
        await refresh();
        if (active.current) setBusyPeer(undefined);
      }
      mutation.current = false;
    }
  }, [accountId, refresh]);

  return useMemo(() => {
    const accepted = relationships.filter(row => row.status === 'accepted');
    return {
      relationships, accepted, status, busyPeer, actionFailed, act, refresh,
      byPeer: new Map(relationships.map(row => [row.peer.id, row])),
    };
  }, [relationships, status, busyPeer, actionFailed, act, refresh]);
}
