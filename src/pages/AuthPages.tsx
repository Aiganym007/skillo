
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User as UserIcon, Info } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/Button';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import type { TranslationKey } from '@/i18n/translations';

function AuthShell({
  children,
  title,
  subtitle,
}: {
  children: ReactNode;
  title: string;
  subtitle: string;
}) {
  const { t } = useLanguage();

  return (
    <div className="flex min-h-screen">
      <div className="relative hidden flex-1 overflow-hidden bg-primary-600 lg:block">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-primary-400/50 blur-3xl" />

        <div className="relative flex h-full flex-col justify-between p-12">
          <Logo size="lg" showText={false} />

          <div>
            <h2 className="max-w-md text-4xl font-extrabold leading-tight text-white">
              {t('brand.tagline')}
            </h2>

            <p className="mt-4 max-w-md text-primary-100">
              {t('auth.brandDescription')}
            </p>
          </div>

          <p className="text-sm text-primary-200">
            © 2026 Skillo
          </p>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo size="md" />
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            {title}
          </h1>

          <p className="mt-1.5 text-sm text-ink-muted">
            {subtitle}
          </p>

          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { signIn } = useApp();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<TranslationKey | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      setError('auth.fillBothFields');
      return;
    }

    // MOCK AUTH: Supabase authentication will replace this.
    setError(null);
    signIn();
    navigate('/dashboard');
  };

  return (
    <AuthShell
      title={t('auth.signInTitle')}
      subtitle={t('auth.demoSubtitle')}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">
            {t('auth.email')}
          </label>

          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />

            <input
              id="email"
              type="email"
              className="input pl-10"
              placeholder="you@university.edu"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="password">
            {t('auth.password')}
          </label>

          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />

            <input
              id="password"
              type="password"
              className="input pl-10"
              placeholder="••••••••"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-error-light px-4 py-2.5 text-sm font-medium text-error"
          >
            {t(error)}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full">
          {t('common.signIn')}
        </Button>

        <div className="flex items-start gap-2 rounded-xl bg-primary-50 p-3.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />

          <p className="text-xs leading-relaxed text-primary-800">
            {t('auth.registerNote')}
          </p>
        </div>

        <p className="text-center text-sm text-ink-muted">
          {t('auth.noAccount')}{' '}
          <Link
            to="/register"
            className="font-semibold text-primary-600 hover:underline"
          >
            {t('common.getStarted')}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { signIn } = useApp();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<TranslationKey | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('auth.fillAllFields');
      return;
    }

    // MOCK AUTH: Supabase registration will replace this.
    setError(null);
    signIn();
    navigate('/setup');
  };

  return (
    <AuthShell
      title={t('auth.createAccount')}
      subtitle={t('auth.demoSubtitle')}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="name">
            {t('auth.fullName')}
          </label>

          <div className="relative">
            <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />

            <input
              id="name"
              className="input pl-10"
              placeholder={t('auth.namePlaceholder')}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="reg-email">
            {t('auth.email')}
          </label>

          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />

            <input
              id="reg-email"
              type="email"
              className="input pl-10"
              placeholder="you@university.edu"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="reg-password">
            {t('auth.password')}
          </label>

          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />

            <input
              id="reg-password"
              type="password"
              className="input pl-10"
              placeholder={t('auth.passwordPlaceholder')}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-error-light px-4 py-2.5 text-sm font-medium text-error"
          >
            {t(error)}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full">
          {t('auth.createAccount')}
        </Button>

        <div className="flex items-start gap-2 rounded-xl bg-primary-50 p-3.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />

          <p className="text-xs leading-relaxed text-primary-800">
            {t('auth.registerNote')}
          </p>
        </div>

        <p className="text-center text-sm text-ink-muted">
          {t('auth.haveAccount')}{' '}
          <Link
            to="/login"
            className="font-semibold text-primary-600 hover:underline"
          >
            {t('common.signIn')}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
