import { useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ProfileForm } from '@/components/ProfileForm';
import { useLanguage } from '@/context/LanguageContext';

export function ProfileSetupPage() {
  const { t, l } = useLanguage();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-gray-200/70 bg-white">
        <div className="mx-auto flex min-h-16 max-w-3xl flex-wrap items-center gap-2 px-4 py-2 sm:px-6">
          <Logo size="md" />
          <div className="ml-auto"><LanguageSwitcher /></div>
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">{l("Step 2 of 2")}</span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{t('setup.title')}</h1>
        <p className="mt-1.5 text-ink-muted">{t('setup.subtitle')}</p>

        <ProfileForm
          setup
          onSaved={() => navigate('/dashboard', { replace: true })}
          onCancel={() => navigate('/')}
        />
      </main>
    </div>
  );
}
