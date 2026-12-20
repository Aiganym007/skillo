import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import { supabase } from '@/lib/supabase';
import { useApp } from '@/context/AppContext';

type UserRole = 'guest' | 'student' | 'admin';

interface RoleResult {
  userId: string;
  role: 'student' | 'admin' | null;
  error: boolean;
}

interface AdminContextValue {
  role: UserRole | null;
  isAdmin: boolean;
  loading: boolean;
  error: boolean;
  refreshRole: () => void;
}

const AdminContext =
  createContext<AdminContextValue | null>(null);

export function AdminProvider({
  children,
}: {
  children: ReactNode;
}) {

  const {
    user,
    isAuthenticated,
    profileLoading,
  } = useApp();

  const [result, setResult] =
    useState<RoleResult | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  const refreshRole = useCallback(() => {
    setResult(null);
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {

    if (!isAuthenticated || profileLoading || !user.id) {
      setResult(null);
      return;
    }

    let active = true;

    setResult(null);

    const loadRole = async () => {

      try {

        const { data, error } = await supabase.rpc(
          'get_skillo_role'
        );

        if (error) throw error;

        if (data !== 'student' && data !== 'admin') {
          throw new Error('Invalid user role');
        }

        if (active) {
          setResult({
            userId: user.id,
            role: data,
            error: false,
          });
        }

      } catch (error) {

        console.error('Role loading error:', error);

        if (active) {
          setResult({
            userId: user.id,
            role: null,
            error: true,
          });
        }

      }
    };

    void loadRole();

    return () => {
      active = false;
    };

  }, [
    isAuthenticated,
    user.id,
    profileLoading,
    reloadKey,
  ]);

  const current =
    isAuthenticated && result?.userId === user.id
      ? result
      : null;

  const role: UserRole | null =
    !isAuthenticated
      ? 'guest'
      : current?.role ?? null;

  return (
    <AdminContext.Provider
      value={{
        role,
        isAdmin: role === 'admin' && !profileLoading,
        loading:
          isAuthenticated &&
          (profileLoading || !current),
        error: current?.error ?? false,
        refreshRole,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {

  const context = useContext(AdminContext);

  if (!context) {
    throw new Error(
      'useAdmin must be used within AdminProvider'
    );
  }

  return context;
}