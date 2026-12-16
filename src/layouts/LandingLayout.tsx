
import { Link, Outlet } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useLanguage } from '@/context/LanguageContext';

export function LandingLayout() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-20 border-b border-gray-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <Logo size="md" />

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <LanguageSwitcher />

            <Link
              to="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-ink transition hover:bg-gray-100"
            >
              {t('common.signIn')}
            </Link>

            <Link
              to="/register"
              className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-primary-700"
            >
              {t('common.getStarted')}
            </Link>
          </div>
        </div>
      </header>

      <Outlet />

      <footer className="border-t border-gray-200/70 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <Logo size="sm" />

          <p className="text-center text-sm text-ink-muted">
            {t('brand.tagline')}
          </p>

          <p className="text-xs text-ink-subtle">
            {t('brand.footer')}
          </p>
        </div>
      </footer>
    </div>
  );
}
