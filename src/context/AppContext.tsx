import { useMessaging } from '@/hooks/useMessaging';
import { useMeetups } from '@/hooks/useMeetups';
import { meetupCounts } from '@/services/meetupLogic';
import { useFriendships } from '@/hooks/useFriendships';
import { loadProfile, avatarSource, saveProfile } from '@/lib/profile';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AccountProfile, ProfileFields, UserStats, SkillGoal } from '@/types';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';
import { useLanguage } from './LanguageContext';
import { mockUserStats, mockGoals } from '@/data/social';

interface AppContextValue {
  user: AccountProfile;
  photoWarning: boolean;
  stats: UserStats;
  goals: SkillGoal[];
  meetupState: ReturnType<typeof useMeetups>;
  messaging: ReturnType<typeof useMessaging>;
  friendships: ReturnType<typeof useFriendships>;
  isAuthenticated: boolean;
  updateProfile: (fields: ProfileFields, photo?: File | null) => Promise<void>;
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
  const [user, setUser] = useState<AccountProfile>(() => {
    const name = account?.user_metadata.full_name;
    return {
      id, name: typeof name === 'string' ? name.trim() : '',
      avatarUrl: '', avatarPath: '', setupComplete: false, revision: 0, university: '', bio: '', degree: '', degreeLevel: '', major: '', year: 0,
      interests: [], skillsToTeach: [], skillsToLearn: [], format: '',
      availability: [], connections: 0,
    };
  });

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    void loadProfile(id, controller.signal).then(profile => {
      if (!controller.signal.aborted) {
        setUser(prev => ({ ...prev, ...profile, name: profile.name || prev.name }));
      }
    }).catch(() => {
      if (!controller.signal.aborted) setProfileFailed(true);
    }).finally(() => {
      if (!controller.signal.aborted) setProfileLoading(false);
    });
    return () => controller.abort();
  }, [id]);

  const [photoWarning, setPhotoWarning] = useState(false);
  useEffect(() => {
    if (!user.avatarPath) return;
    let active = true;
    let url = '';
    void avatarSource(id, user.avatarPath).then(src => {
      if (!active) {
        URL.revokeObjectURL(src);
        return;
      }
      url = src;
      setUser(prev => prev.avatarPath === user.avatarPath ? { ...prev, avatarUrl: src } : prev);
    }).catch(() => {
      if (active) setPhotoWarning(true);
    });
    return () => {
      active = false;
      if (url.startsWith('blob:')) URL.revokeObjectURL(url);
    };
  }, [id, user.avatarPath]);

  // Social features remain in-memory previews.
  const friendships = useFriendships(id);
  const connectionCount = friendships.accepted.length;
  const meetupState = useMeetups(id);
  const messaging = useMessaging(id);
  const meetupCount = meetupCounts(meetupState.items, id).total;
  const stats = useMemo<UserStats>(() => ({ ...mockUserStats, friends: connectionCount, meetups: meetupCount }), [connectionCount, meetupCount]);
  const accountProfile = useMemo(() => ({ ...user, connections: connectionCount }), [user, connectionCount]);
  const [goals, setGoals] = useState<SkillGoal[]>(mockGoals);
  const updateProfile = useCallback(async (fields: ProfileFields, photo?: File | null) => {
    if (profileFailed || profileLoading || !id) throw new Error('profile.saveFailed');
    const { avatarPath, revision, cleanupFailed } = await saveProfile(user, fields, photo);
    setPhotoWarning(cleanupFailed);
    setUser(prev => ({
      ...prev, ...fields, avatarPath, revision, setupComplete: true,
      avatarUrl: avatarPath === prev.avatarPath ? prev.avatarUrl : '',
    }));
  }, [user, profileFailed, profileLoading, id]);

  const addGoal = useCallback((goal: Omit<SkillGoal, 'id'>) => {
    setGoals((prev) => [...prev, { ...goal, id: `g${Date.now()}` }]);
  }, []);

  const value = useMemo(
    () => ({
      user: accountProfile, stats, goals, meetupState, friendships, messaging, isAuthenticated,
      updateProfile, addGoal, photoWarning, profileLoading, profileFailed,
    }),
    [accountProfile, stats, goals, meetupState, friendships, messaging, isAuthenticated,
      updateProfile, addGoal, photoWarning, profileLoading, profileFailed]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
