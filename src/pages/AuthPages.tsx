import { supabase } from '@/lib/supabase';

import {
  isAuthError,
  isAuthRetryableFetchError,
} from '@supabase/supabase-js';

import {
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';

import { Link, Navigate } from 'react-router-dom';
import { Mail, Lock, User as UserIcon } from 'lucide-react';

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

          <div className="mt-8">
            {children}
          </div>

        </div>

      </div>

    </div>
  );
}

export function LoginPage() {
  return <AuthForm register={false} />;
}

export function RegisterPage() {
  return <AuthForm register />;
}

function authError(
  error: unknown,
  register: boolean
): TranslationKey {

  if (
    isAuthRetryableFetchError(error) ||
    error instanceof TypeError
  ) {
    return 'auth.network';
  }

  if (isAuthError(error)) {

    if (error.code === 'invalid_credentials') {
      return 'auth.invalidCredentials';
    }

    if (error.code === 'email_not_confirmed') {
      return 'auth.confirm';
    }
  }

  return register
    ? 'auth.registerFailed'
    : 'auth.loginFailed';
}

function AuthForm({
  register,
}: {
  register: boolean;
}) {

  const {
    isAuthenticated,
    user,
    profileLoading,
    profileFailed,
  } = useApp();

  const { t, language } = useLanguage();

  const guestLabel = {
    en: 'Continue as guest',
    ru: 'Продолжить как гость',
    kk: 'Қонақ ретінде жалғастыру',
  }[language];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] =
    useState<TranslationKey | null>(null);

  const [pending, setPending] = useState(false);

  const [confirm, setConfirm] = useState(false);

  if (profileLoading) {
    return <p role="status">{t('common.loading')}</p>;
  }

  if (isAuthenticated) {

    return (
      <Navigate
        to={
          !profileFailed && !user.setupComplete
            ? '/setup'
            : '/dashboard'
        }
        replace
      />
    );
  }

  const handleSubmit = async (e: FormEvent) => {

    e.preventDefault();

    if (pending) return;

    setConfirm(false);

    if (
      !email.trim() ||
      !password.trim() ||
      (register && !name.trim())
    ) {

      setError(
        register
          ? 'auth.fillAllFields'
          : 'auth.fillBothFields'
      );

      return;
    }

    if (register && password.length < 8) {
      setError('auth.shortPassword');
      return;
    }

    setPending(true);
    setError(null);

    try {

      const credentials = {
        email: email.trim(),
        password,
      };

      const { data, error } = register

        ? await supabase.auth.signUp({
            ...credentials,
            options: {
              data: {
                full_name: name.trim(),
              },
            },
          })

        : await supabase.auth.signInWithPassword(
            credentials
          );

      if (error) throw error;

      if (!data.session) {

        if (register && data.user) {

          setConfirm(true);
          setPassword('');

        } else {

          setError(
            register
              ? 'auth.registerFailed'
              : 'auth.loginFailed'
          );

        }
      }

    } catch (err) {

      setError(authError(err, register));

    } finally {

      setPending(false);

    }
  };

  return (

    <AuthShell
      title={t(
        register
          ? 'auth.createAccount'
          : 'auth.signInTitle'
      )}
      subtitle={t(
        register
          ? 'auth.passwordHint'
          : 'auth.welcomeBack'
      )}
    >

      <form
        onSubmit={handleSubmit}
        className="space-y-4"
      >

        {register && (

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
                onChange={(e) =>
                  setName(e.target.value)
                }
              />

            </div>

          </div>

        )}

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
              onChange={(e) =>
                setEmail(e.target.value)
              }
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
              placeholder={
                register
                  ? t('auth.passwordPlaceholder')
                  : '••••••••'
              }
              autoComplete={
                register
                  ? 'new-password'
                  : 'current-password'
              }
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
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

        {confirm && (

          <p
            role="status"
            className="rounded-xl bg-primary-50 p-3.5 text-sm text-primary-800"
          >
            {t('auth.confirm')}
          </p>

        )}

        {/* Sign in / Register */}

        <Button
          disabled={pending}
          type="submit"
          size="lg"
          className="w-full"
        >
          {t(
            pending
              ? 'common.loading'
              : register
                ? 'auth.createAccount'
                : 'common.signIn'
          )}
        </Button>

        {/* Continue as guest */}

        <Link
          to="/"
          className="flex w-full items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-ink transition hover:border-primary-300 hover:bg-primary-50"
        >
          {guestLabel}
        </Link>

        {/* Switch between registration and login */}

        <p className="text-center text-sm text-ink-muted">

          {t(
            register
              ? 'auth.haveAccount'
              : 'auth.noAccount'
          )}{' '}

          <Link
            to={register ? '/login' : '/register'}
            className="font-semibold text-primary-600 hover:underline"
          >
            {t(
              register
                ? 'common.signIn'
                : 'common.getStarted'
            )}
          </Link>

        </p>

      </form>

    </AuthShell>
  );
}