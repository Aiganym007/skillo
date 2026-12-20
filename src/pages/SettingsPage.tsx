
import { useState } from 'react';

import {
  Settings,
  Bell,
  Shield,
  Eye,
  Lock,
} from 'lucide-react';

import { LanguageSetting } from '@/components/LanguageSwitcher';
import { ThemeSetting } from '@/components/ThemeSetting';
import { useLanguage } from '@/context/LanguageContext';
import { PageHeader } from '@/components/PageHeader';

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">
          {label}
        </p>

        <p className="text-xs text-ink-muted">
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition ${
          checked
            ? 'bg-primary-600'
            : 'bg-gray-200'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-[#ffffff] shadow transition-all ${
            checked
              ? 'left-[22px]'
              : 'left-0.5'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage() {
  const { t, l } = useLanguage();

  const [emailNotifications, setEmailNotifications] =
    useState(true);

  const [pushNotifications, setPushNotifications] =
    useState(false);

  const [profileVisibility, setProfileVisibility] =
    useState(true);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        icon={Settings}
        title={t('settings.title')}
        subtitle={t('settings.subtitle')}
      />

      <div className="space-y-5">

        {/* Language */}
        <section className="card p-6">
          <LanguageSetting />
        </section>

        {/* Appearance */}
        <section className="card p-6">
          <ThemeSetting />
        </section>

        {/* Notifications */}
        <section className="card p-6">
          <p className="label flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary-600" />
            {t('settings.account')}
          </p>

          <div className="divide-y divide-gray-100">
            <Toggle
              checked={emailNotifications}
              onChange={setEmailNotifications}
              label={t('settings.emailNotifications')}
              description={l(
                'Weekly digest and important updates'
              )}
            />

            <Toggle
              checked={pushNotifications}
              onChange={setPushNotifications}
              label={t('settings.pushNotifications')}
              description={l(
                'New messages, requests and meetup reminders'
              )}
            />
          </div>
        </section>

        {/* Privacy */}
        <section className="card p-6">
          <p className="label flex items-center gap-2">
            <Eye className="h-4 w-4 text-primary-600" />
            {l('Privacy')}
          </p>

          <Toggle
            checked={profileVisibility}
            onChange={setProfileVisibility}
            label={t('settings.profileVisibility')}
            description={l(
              'Other students can find you through matching'
            )}
          />
        </section>

        {/* Password */}
        <section className="card p-6">
          <p className="label flex items-center gap-2">
            <Lock className="h-4 w-4 text-primary-600" />
            {t('settings.changePassword')}
          </p>

          <button
            type="button"
            className="cursor-pointer rounded-xl bg-primary-50 px-4 py-2.5 text-sm font-semibold text-primary-700 transition hover:bg-primary-100"
            onClick={() =>
              alert(
                l(
                  'Password change will be available once the backend is connected.'
                )
              )
            }
          >
            {t('settings.changePassword')}
          </button>
        </section>

        <div className="flex items-start gap-2 rounded-xl bg-primary-50 p-3.5">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />

          <p className="text-xs leading-relaxed text-primary-800">
            {t('settings.demoNote')}
          </p>
        </div>
      </div>
    </div>
  );
}
