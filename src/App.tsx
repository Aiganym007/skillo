
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';

import { AppProvider, useApp } from '@/context/AppContext';
import { LanguageProvider, useLanguage } from '@/context/LanguageContext';
import { AdminProvider } from '@/context/AdminContext';

import { RequireAdmin } from '@/components/RequireAdmin';

import { indexStudents } from '@/services/matching';
import { mockStudents } from '@/data/students';

import { AppLayout } from '@/layouts/AppLayout';
import { LandingLayout } from '@/layouts/LandingLayout';

import { LandingPage } from '@/pages/LandingPage';
import { LoginPage, RegisterPage } from '@/pages/AuthPages';
import { ProfileSetupPage } from '@/pages/ProfileSetupPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { DiscoverPage } from '@/pages/DiscoverPage';
import { MeetupsPage } from '@/pages/MeetupsPage';
import { FriendsPage } from '@/pages/FriendsPage';
import { MessagesPage } from '@/pages/MessagesPage';
import { AiPage } from '@/pages/AiPage';
import { ProgressPage } from '@/pages/ProgressPage';
import { AchievementsPage } from '@/pages/AchievementsPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SearchPage } from '@/pages/SearchPage';
import { AdminPage } from '@/pages/AdminPage';

indexStudents(mockStudents);

function RequireAuth() {
  const {
    isAuthenticated,
    profileLoading,
    profileFailed,
    photoWarning,
  } = useApp();

  const { t } = useLanguage();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (profileLoading) {
    return (
      <p role="status" className="p-8 text-center">
        {t('common.loading')}
      </p>
    );
  }

  return (
    <>
      {profileFailed && (
        <p
          role="alert"
          className="bg-error-light p-3 text-center text-error"
        >
          {t('auth.profileFailed')}
        </p>
      )}

      {photoWarning && (
        <p
          role="alert"
          className="bg-error-light p-3 text-center text-error"
        >
          {t('profile.photoWarning')}
        </p>
      )}

      <Outlet />
    </>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <AppProvider>
          <AdminProvider>
            <Routes>

              {/* Public routes */}
              <Route element={<LandingLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>

              {/* Authentication required */}
              <Route element={<RequireAuth />}>
                <Route path="/setup" element={<ProfileSetupPage />} />

                <Route element={<AppLayout />}>

                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/discover" element={<DiscoverPage />} />
                  <Route path="/meetups" element={<MeetupsPage />} />
                  <Route path="/friends" element={<FriendsPage />} />
                  <Route path="/messages" element={<MessagesPage />} />
                  <Route path="/ai" element={<AiPage />} />
                  <Route path="/progress" element={<ProgressPage />} />
                  <Route path="/achievements" element={<AchievementsPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/settings" element={<SettingsPage />} />

                  {/* Admin-only route */}
                  <Route
                    path="/admin"
                    element={
                      <RequireAdmin>
                        <AdminPage />
                      </RequireAdmin>
                    }
                  />

                </Route>
              </Route>

              <Route
                path="*"
                element={<Navigate to="/" replace />}
              />

            </Routes>
          </AdminProvider>
        </AppProvider>
      </BrowserRouter>
    </LanguageProvider>
  );
}
