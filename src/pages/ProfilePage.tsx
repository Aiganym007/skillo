import { meetupCounts } from '@/services/meetupLogic';
import { MeetupFeedback } from '@/components/MeetupFeedback';
import { educationDescription } from '@/services/educationDisplay';
import { FriendshipFeedback } from '@/components/FriendshipActions';
import { educationLabel, universities } from '@/data/education';
import { useState, useEffect } from 'react';
import { User, Check, Pencil, MapPin, GraduationCap, Heart, Wrench, Lightbulb, CalendarDays } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ProfileForm } from '@/components/ProfileForm';
import { useLanguage } from '@/context/LanguageContext';
import type { TranslationKey } from '@/i18n/translations';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { ReviewsPanel } from '@/components/ReviewsPanel';

export function ProfilePage() {
  const { user, profileFailed, friendships, meetupState } = useApp();
  const { t, l, language } = useLanguage();
  const counts = meetupCounts(meetupState.items, user.id);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 3000);
    return () => clearTimeout(timer);
  }, [saved]);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        icon={User}
        title={t('profile.title')}
        action={
          editing ? undefined : (
            <Button disabled={profileFailed} onClick={() => { setEditing(true); setSaved(false); }}>
              <Pencil className="h-4 w-4" />
              {t('common.edit')}
            </Button>
          )
        }
      />

      {saved && (
        <p className="mb-4 flex items-center gap-2 rounded-xl bg-success-light px-4 py-2.5 text-sm font-semibold text-success">
          <Check className="h-4 w-4" /> {t('profile.saveSuccess')}
        </p>
      )}

      {editing ? (
        <ProfileForm
          onSaved={() => { setEditing(false); setSaved(true); }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <div className="space-y-5">
          <div className="card p-6">
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <Avatar student={user} size="xl" />
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-extrabold text-ink">{user.name}</h2>
                <p className="break-all text-xs text-ink-muted">ID: {user.id}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
                  {(user.degreeLevel || user.degree || user.major || user.year > 0) && (
                    <span className="flex min-w-0 items-center gap-1.5 [overflow-wrap:anywhere]">
                      <GraduationCap className="h-4 w-4 text-primary-500" />
                      {educationDescription(user, language)}
                    </span>
                  )}
                  {user.university && (
                    <span className="flex min-w-0 items-center gap-1.5 [overflow-wrap:anywhere]">
                      <MapPin className="h-4 w-4 text-primary-500" />
                      {educationLabel(universities, user.university, language)}
                    </span>
                  )}
                </p>
                <p className="mt-2 text-xs font-semibold text-primary-600">
                  {friendships.status === 'ready' ? user.connections : '—'} {t('profile.connections')}
                </p>
                <p className="mt-1 text-xs font-semibold text-primary-600">
                  {t('meetups.profileOrganized')} · {meetupState.status === 'ready' ? counts.organized : '—'}
                  {' · '}{t('meetups.profileJoined')} · {meetupState.status === 'ready' ? counts.joined : '—'}
                </p>
              </div>
            </div>
            <div className="mt-5 border-t border-gray-100 pt-5">
              <FriendshipFeedback />
              <MeetupFeedback />
              <p className="label">{t('profile.about')}</p>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-muted">{user.bio || t('profile.empty')}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="card p-5">
              <p className="label flex items-center gap-2">
                <Heart className="h-4 w-4 text-rose-500" /> {t('profile.interests')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {!user.interests.length && <span className="text-sm text-ink-muted">{t('profile.empty')}</span>}
                {user.interests.map((x) => (
                  <span key={x} className="chip max-w-full break-all bg-rose-50 text-rose-700">{l(x)}</span>
                ))}
              </div>
            </div>
            <div className="card p-5">
              <p className="label flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary-500" /> {t('profile.availability')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {!user.availability.length && <span className="text-sm text-ink-muted">{t('profile.empty')}</span>}
                {user.availability.map((d) => (
                  <span key={d} className="chip max-w-full break-all bg-primary-50 text-primary-700">
                    {t(`weekdays.${d}` as TranslationKey)}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-xs text-ink-muted">
                {t('profile.format')}: {user.format ? l(user.format) : '—'}
              </p>
            </div>
            <div className="card p-5">
              <p className="label flex items-center gap-2">
                <Wrench className="h-4 w-4 text-primary-500" /> {t('profile.teaches')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {!user.skillsToTeach.length && <span className="text-sm text-ink-muted">{t('profile.empty')}</span>}
                {user.skillsToTeach.map((x) => (
                  <span key={x} className="chip max-w-full break-all bg-emerald-50 text-emerald-700">{l(x)}</span>
                ))}
              </div>
            </div>
            <div className="card p-5">
              <p className="label flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-500" /> {t('profile.learns')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {!user.skillsToLearn.length && <span className="text-sm text-ink-muted">{t('profile.empty')}</span>}
                {user.skillsToLearn.map((x) => (
                  <span key={x} className="chip max-w-full break-all bg-amber-50 text-amber-700">{l(x)}</span>
                ))}
              </div>
            </div>
          </div>
          <ReviewsPanel userId={user.id} />
        </div>
      )}
    </div>
  );
}
