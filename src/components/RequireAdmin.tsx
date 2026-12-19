import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Loader2 } from 'lucide-react';

import { useAdmin } from '@/context/AdminContext';
import { useLanguage } from '@/context/LanguageContext';
import { Button } from '@/components/Button';

const messages = {
  en: {
    denied: 'Access denied',
    description: 'This page is only available to administrators.',
    dashboard: 'Back to dashboard',
    error: 'Unable to verify your access permissions.',
    retry: 'Try again',
    loading: 'Checking access permissions...',
  },

  ru: {
    denied: 'Доступ запрещён',
    description: 'Эта страница доступна только администраторам.',
    dashboard: 'Вернуться на главную',
    error: 'Не удалось проверить права доступа.',
    retry: 'Повторить',
    loading: 'Проверка прав доступа...',
  },

  kk: {
    denied: 'Қолжетімділікке тыйым салынған',
    description: 'Бұл бет тек әкімшілерге қолжетімді.',
    dashboard: 'Басты бетке оралу',
    error: 'Қолжетімділік құқықтарын тексеру мүмкін болмады.',
    retry: 'Қайталау',
    loading: 'Қолжетімділік тексерілуде...',
  },
};

export function RequireAdmin({
  children,
}: {
  children: ReactNode;
}) {

  const {
    isAdmin,
    loading,
    error,
    refreshRole,
  } = useAdmin();

  const { language } = useLanguage();

  const copy = messages[language] ?? messages.en;

  if (loading) {
    return (
      <div className="card flex items-center justify-center gap-3 p-12 text-ink-muted">
        <Loader2 className="h-5 w-5 animate-spin text-primary-600" />
        {copy.loading}
      </div>
    );
  }

  if (error || !isAdmin) {
    return (
      <div className="card mx-auto max-w-lg p-10 text-center">

        <span className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-3xl bg-red-50 text-red-600">
          <ShieldAlert className="h-8 w-8" />
        </span>

        <h2 className="text-2xl font-extrabold text-ink">
          {copy.denied}
        </h2>

        <p className="mt-3 text-sm text-ink-muted">
          {error ? copy.error : copy.description}
        </p>

        {error && (
          <div className="mt-4">
            <Button onClick={refreshRole}>
              {copy.retry}
            </Button>
          </div>
        )}

        <Link
          to="/dashboard"
          className="mt-5 inline-block rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-700"
        >
          {copy.dashboard}
        </Link>

      </div>
    );
  }

  return <>{children}</>;
}