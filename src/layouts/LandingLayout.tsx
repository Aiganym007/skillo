import { Link, Outlet } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

export function LandingLayout() {
  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-20 border-b border-gray-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo size="md" />
          <div className="flex items-center gap-3">
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>
            <Link
              to="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-ink transition hover:bg-gray-100"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-primary-700"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>
      <Outlet />
      <footer className="border-t border-gray-200/70 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <Logo size="sm" />
          <p className="text-center text-sm text-ink-muted">
            Find your people. Share your skills. Grow together.
          </p>
          <p className="text-xs text-ink-subtle">© 2026 Skillo. Demo preview.</p>
        </div>
      </footer>
    </div>
  );
}
