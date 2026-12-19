import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Student, UserStats, SkillGoal, Meetup } from '@/types';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';
import { useLanguage } from './LanguageContext';
import { mockUserStats, mockGoals } from '@/data/social';
import { mockMeetups } from '@/data/meetups';

interface AppContextValue {
  user: Student;
  stats: UserStats;
  goals: SkillGoal[];
  meetups: Meetup[];
  connectedIds: string[];
  joinedMeetupIds: string[];
  isAuthenticated: boolean;
  connect: (id: string) => void;
  disconnect: (id: string) => void;
  toggleMeetup: (id: string) => void;
  createMeetup: (meetup: Omit<Meetup, 'id' | 'attendees' | 'hostId'>) => void;
  updateProfile: (patch: Partial<Student>) => void;
  addGoal: (goal: Omit<SkillGoal, 'id'>) => void;
  profileLoading: boolean;
  profileFailed: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [account, setAccount] = useState<User | null>();

  useEffect(() => {
    // INITIAL_SESSION includes the persisted session after Supabase initializes.
    const { data } = supabase.auth.onAuthStateChange((_, session) => {
      setAccount(session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (account === undefined) {
    return <p role="status" className="p-8 text-center">{t('common.loading')}</p>;
  }

  // Remount all temporary state, including page-local drafts, on account changes.
  return <AccountProvider key={account?.id} account={account}>{children}</AccountProvider>;
}

function AccountProvider({ account, children }: { account: User | null; children: ReactNode }) {
  const id = account?.id ?? '';
  const isAuthenticated = !!account;
  const [profileLoading, setProfileLoading] = useState(isAuthenticated);
  const [profileFailed, setProfileFailed] = useState(false);
  const [user, setUser] = useState<Student>(() => {
    const name = account?.user_metadata.full_name;
    return {
      id, name: typeof name === 'string' ? name.trim() : '',
      avatarUrl: '', university: '', bio: '', degree: '', year: 0,
      interests: [], skillsToTeach: [], skillsToLearn: [], format: '',
      availability: [], connections: 0,
    };
  });

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    async function loadProfile() {
      try {
        const { data, error } = await supabase.from('profiles')
          .select('full_name, avatar_url, university, bio')
          .eq('id', id).abortSignal(controller.signal).single();
        if (error) throw error;
        if (!controller.signal.aborted) {
          setUser(prev => ({
            ...prev, name: data.full_name?.trim() || prev.name,
            avatarUrl: data.avatar_url ?? '', university: data.university ?? '',
            bio: data.bio ?? '',
          }));
        }
      } catch {
        if (!controller.signal.aborted) setProfileFailed(true);
      } finally {
        if (!controller.signal.aborted) setProfileLoading(false);
      }
    }
    void loadProfile();
    return () => controller.abort();
  }, [id]);

  // Social features and profile edits remain in-memory previews.
  const [stats] = useState<UserStats>(mockUserStats);
  const [goals, setGoals] = useState<SkillGoal[]>(mockGoals);
  const [meetups, setMeetups] = useState<Meetup[]>(mockMeetups);
  const [connectedIds, setConnectedIds] = useState<string[]>(['s1', 's2', 's4', 's7']);
  const [joinedMeetupIds, setJoinedMeetupIds] = useState<string[]>(
    mockMeetups.filter((m) => m.attendees.includes('me')).map((m) => m.id)
  );


  const connect = useCallback((id: string) => {
    setConnectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const disconnect = useCallback((id: string) => {
    setConnectedIds((prev) => prev.filter((x) => x !== id));
  }, []);

  const toggleMeetup = useCallback((id: string) => {
    setJoinedMeetupIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const createMeetup = useCallback((meetup: Omit<Meetup, 'id' | 'attendees' | 'hostId'>) => {
    const id = `m${Date.now()}`;
    setMeetups((prev) => [{ ...meetup, id, hostId: user.id, attendees: ['me'] }, ...prev]);
    setJoinedMeetupIds((prev) => [...prev, id]);
  }, [user.id]);

  const updateProfile = useCallback((patch: Partial<Student>) => {
    setUser((prev) => ({ ...prev, ...patch }));
  }, []);

  const addGoal = useCallback((goal: Omit<SkillGoal, 'id'>) => {
    setGoals((prev) => [...prev, { ...goal, id: `g${Date.now()}` }]);
  }, []);

  const value = useMemo(
    () => ({
      user, stats, goals, meetups, connectedIds, joinedMeetupIds, isAuthenticated,
      connect, disconnect, toggleMeetup, createMeetup, updateProfile, addGoal, profileLoading, profileFailed,
    }),
    [user, stats, goals, meetups, connectedIds, joinedMeetupIds, isAuthenticated,
      connect, disconnect, toggleMeetup, createMeetup, updateProfile, addGoal, profileLoading, profileFailed]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
