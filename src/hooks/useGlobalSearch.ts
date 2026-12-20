import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { searchSkillo } from '@/lib/globalSearch';
import type { MeetupAvatarCache } from '@/lib/meetups';
import { cleanQuery, EMPTY_SEARCH_RESULTS, SEARCH_DEBOUNCE_MS, type SearchCategory, type SearchFilters, type SearchResults } from '@/services/globalSearch';

type SearchState = { key: string; status: 'idle' | 'loading' | 'ready' | 'error'; results: SearchResults };

export function useGlobalSearch(query: string, categories: SearchCategory[], filters: SearchFilters, limit: number, offset: number, enabled = true) {
  const { user, meetupState } = useApp();
  const [retry, setRetry] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const normalized = cleanQuery(query);
  const active = enabled && !!user.id && (!!normalized || !!filters.students.skill || !!filters.meetups.skill);
  // AccountProvider remounts on account changes. The account is also part of the key.
  const meetupsVersion = useMemo(() => meetupState.items.map(item => `${item.id}:${item.revision}:${item.participantVersion}`).join(','), [meetupState.items]);
  const settings = JSON.stringify({ categories, filters, limit, offset });
  const relevantMeetups = categories.some(category => category !== 'students') ? meetupsVersion : '';
  const key = JSON.stringify([user.id, user.revision, relevantMeetups, normalized, settings, retry, refresh]);
  const [state, setState] = useState<SearchState>({ key: '', status: 'idle', results: EMPTY_SEARCH_RESULTS });
  const cache = useRef(new Map<string, { expires: number; results: SearchResults }>());
  const avatars = useRef<MeetupAvatarCache>(new Map());
  useEffect(() => {
    if (!active) return;
    const update = () => { if (!document.hidden) setRefresh(v => v + 1); };
    const interval = window.setInterval(update, 30000);
    window.addEventListener('focus', update);
    return () => { window.clearInterval(interval); window.removeEventListener('focus', update); };
  }, [active]);
  useEffect(() => {
    const resultsCache = cache.current;
    const avatarCache = avatars.current;
    return () => { resultsCache.clear(); avatarCache.clear(); };
  }, [user.id]);
  useEffect(() => {
    if (!active) return;
    const saved = cache.current.get(key);
    if (saved && saved.expires > Date.now()) {
      setState({ key, status: 'ready', results: saved.results });
      return;
    }
    const controller = new AbortController();
    const request = JSON.parse(settings) as { categories: SearchCategory[]; filters: SearchFilters; limit: number; offset: number };
    const timer = window.setTimeout(() => {
      void searchSkillo(normalized, request.categories, request.filters, request.limit, request.offset, controller.signal, avatars.current)
        .then(results => {
          if (controller.signal.aborted) return;
          if (cache.current.size >= 12) cache.current.delete(cache.current.keys().next().value!);
          cache.current.set(key, { expires: Date.now() + 15000, results });
          setState({ key, status: 'ready', results });
        }).catch(() => {
          if (!controller.signal.aborted) {
            setState({ key, status: 'error', results: EMPTY_SEARCH_RESULTS });
            controller.abort();
          }
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [active, key, normalized, settings]);
  const current = !active ? { status: 'idle' as const, results: EMPTY_SEARCH_RESULTS }
    : state.key === key ? state : { status: 'loading' as const, results: EMPTY_SEARCH_RESULTS };
  return { ...current, retry: () => setRetry(v => v + 1) };
}
