import { useCallback, useEffect, useRef, useState } from 'react';
import { changeMeetup, loadMeetupDetails, loadMeetupNotices, loadMeetups, readMeetupNotice, saveMeetup, type MeetupAvatarCache } from '@/lib/meetups';
import type { MeetupDraft, MeetupNotice, MeetupSummary } from '@/types';
import type { TranslationKey } from '@/i18n/translations';

function errorMessage(error: unknown): TranslationKey {
  const message = typeof error === 'object' && error && 'message' in error ? error.message : '';
  switch (message) {
    case 'meetup_full': return 'meetups.full';
    case 'meetup_capacity': return 'meetups.invalidCapacity';
    case 'meetup_changed': return 'meetups.changed';
    case 'meetup_closed': return 'meetups.closed';
    case 'meetup_joined': return 'meetups.alreadyJoined';
    case 'meetup_profile_required': return 'meetups.completeProfile';
    default: return 'meetups.saveFailed';
  }
}

export function useMeetups(accountId: string) {
  const [items, setItems] = useState<MeetupSummary[]>([]);
  const [notices, setNotices] = useState<MeetupNotice[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [noticesFailed, setNoticesFailed] = useState(false);
  const [now, setNow] = useState(Date.now);
  const [busyId, setBusyId] = useState<string>();
  const [error, setError] = useState<TranslationKey>();
  const [success, setSuccess] = useState<TranslationKey>();
  const active = useRef(false);
  const mutating = useRef(false);
  const controller = useRef<AbortController>();
  const cache = useRef<MeetupAvatarCache>(new Map());

  const refresh = useCallback(async () => {
    if (!accountId || !active.current) return;
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setNow(Date.now());
    const [meetups, notifications] = await Promise.allSettled([
      loadMeetups(request.signal, cache.current),
      loadMeetupNotices(request.signal),
    ]);
    if (!request.signal.aborted) {
      if (meetups.status === 'fulfilled') {
        setItems(meetups.value);
        setStatus('ready');
      } else setStatus('error');
      if (notifications.status === 'fulfilled') {
        setNotices(notifications.value);
        setNoticesFailed(false);
      } else setNoticesFailed(true);
    }
    if (controller.current === request) controller.current = undefined;
  }, [accountId]);

  useEffect(() => {
    if (!accountId) return;
    active.current = true;
    const avatarCache = cache.current;
    const poll = () => {
      if (!document.hidden && !mutating.current && !controller.current) void refresh();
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

  const run = useCallback(async (id: string, operation: () => Promise<void>, message: TranslationKey) => {
    if (!accountId || !active.current || mutating.current) return false;
    mutating.current = true;
    controller.current?.abort();
    setBusyId(id);
    setSuccess(undefined);
    setError(undefined);
    let ok = false;
    try {
      await operation();
      ok = true;
      if (active.current) setSuccess(message);
    } catch (err) {
      if (active.current) setError(errorMessage(err));
    } finally {
      if (active.current) {
        await refresh();
        if (active.current) setBusyId(undefined);
      }
      mutating.current = false;
    }
    return ok;
  }, [accountId, refresh]);

  const save = useCallback((id: string, revision: number | null, draft: MeetupDraft) =>
    run(id, () => saveMeetup(id, revision, draft), revision === null ? 'meetups.created' : 'meetups.updated'), [run]);
  const act = useCallback((id: string, action: 'join' | 'leave' | 'cancel', revision: number) =>
    run(id, () => changeMeetup(id, action, revision), action === 'join' ? 'meetups.joinSuccess' : action === 'leave' ? 'meetups.leaveSuccess' : 'meetups.cancelSuccess'), [run]);
  const details = useCallback((id: string, signal: AbortSignal) => loadMeetupDetails(id, signal, cache.current), []);
  const readNotice = useCallback(async (id: string) => {
    try {
      await readMeetupNotice(id);
      if (active.current) setNotices(prev => prev.map(notice => notice.id === id ? { ...notice, read_at: notice.read_at ?? new Date().toISOString() } : notice));
    } catch {
      if (active.current) setNoticesFailed(true);
    }
  }, []);

  return { items, notices, noticesFailed, status, now, busyId, error, success, save, act, details, readNotice, refresh };
}
