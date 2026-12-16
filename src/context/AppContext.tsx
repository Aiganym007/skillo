import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Student, UserStats, SkillGoal, Meetup } from '@/types';
import { mockStudents, CURRENT_USER_ID } from '@/data/students';
import { mockUserStats, mockGoals } from '@/data/social';
import { mockMeetups } from '@/data/meetups';

/**
 * Demo-only application state. Everything here lives in memory and is
 * MOCK functionality: it resets on reload. Real persistence, auth and
 * mutations will be wired to Supabase in the next stage.
 */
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
  signIn: () => void;
  signOut: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Student>(
    () => mockStudents.find((s) => s.id === CURRENT_USER_ID)!
  );
  const [stats] = useState<UserStats>(mockUserStats);
  const [goals, setGoals] = useState<SkillGoal[]>(mockGoals);
  const [meetups, setMeetups] = useState<Meetup[]>(mockMeetups);
  const [connectedIds, setConnectedIds] = useState<string[]>(['s1', 's2', 's4', 's7']);
  const [joinedMeetupIds, setJoinedMeetupIds] = useState<string[]>(
    mockMeetups.filter((m) => m.attendees.includes('me')).map((m) => m.id)
  );
  const [isAuthenticated, setIsAuthenticated] = useState(true);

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
    setMeetups((prev) => [{ ...meetup, id, hostId: CURRENT_USER_ID, attendees: ['me'] }, ...prev]);
    setJoinedMeetupIds((prev) => [...prev, id]);
  }, []);

  const updateProfile = useCallback((patch: Partial<Student>) => {
    setUser((prev) => ({ ...prev, ...patch }));
  }, []);

  const addGoal = useCallback((goal: Omit<SkillGoal, 'id'>) => {
    setGoals((prev) => [...prev, { ...goal, id: `g${Date.now()}` }]);
  }, []);

  const signIn = useCallback(() => setIsAuthenticated(true), []);
  const signOut = useCallback(() => setIsAuthenticated(false), []);

  const value = useMemo(
    () => ({
      user, stats, goals, meetups, connectedIds, joinedMeetupIds, isAuthenticated,
      connect, disconnect, toggleMeetup, createMeetup, updateProfile, addGoal, signIn, signOut,
    }),
    [user, stats, goals, meetups, connectedIds, joinedMeetupIds, isAuthenticated,
      connect, disconnect, toggleMeetup, createMeetup, updateProfile, addGoal, signIn, signOut]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
