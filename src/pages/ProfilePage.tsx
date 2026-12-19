import { useState, type FormEvent } from 'react';
import { User, Camera, Check, Pencil, MapPin, GraduationCap, Heart, Wrench, Lightbulb, CalendarDays } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { mockStudents } from '@/data/students';
import { canonicalLabel } from '@/i18n/content';
import { useLanguage } from '@/context/LanguageContext';
import type { TranslationKey } from '@/i18n/translations';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';

export function ProfilePage() {
  const { user, updateProfile } = useApp();
  const { t, l, language } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  const [name, setName] = useState(user.name);
  const [university, setUniversity] = useState(user.university);
  const [degree, setDegree] = useState(user.degree);
  const [year, setYear] = useState(user.year);
  const [bio, setBio] = useState(user.bio);
  const [interests, setInterests] = useState(user.interests.join(', '));
  const [teach, setTeach] = useState(user.skillsToTeach.join(', '));
  const [learn, setLearn] = useState(user.skillsToLearn.join(', '));
  const [error, setError] = useState('');

  const startEdit = () => {
    setName(user.name);
    setUniversity(user.university);
    setDegree(user.degree);
    setYear(user.year);
    setBio(user.bio);
    setInterests(user.interests.join(', '));
    setTeach(user.skillsToTeach.join(', '));
    setLearn(user.skillsToLearn.join(', '));
    setError('');
    setEditing(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !university.trim() || !degree.trim()) {
      setError('Please fill in your name, university and degree.');
      return;
    }
    const catalog = mockStudents.flatMap((s) => [...s.interests, ...s.skillsToTeach, ...s.skillsToLearn]);
    const toList = (v: string) => v.split(',').map((x) => canonicalLabel(x, catalog, language)).filter(Boolean);
    updateProfile({
      name,
      university,
      degree,
      year,
      bio,
      interests: toList(interests),
      skillsToTeach: toList(teach),
      skillsToLearn: toList(learn),
    });
    setEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        icon={User}
        title={t('profile.title')}
        action={
          editing ? undefined : (
            <Button onClick={startEdit}>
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
        <form onSubmit={handleSubmit} className="card space-y-4 p-6">
          <p className="text-xs text-ink-muted">{t('auth.preview')}</p>
          <div className="flex items-center gap-5">
            <div className="relative">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="h-20 w-20 rounded-2xl object-cover" />
              ) : <Avatar student={user} size="xl" />}
              <label
                htmlFor="edit-photo"
                className="absolute -bottom-1 -right-1 grid h-8 w-8 cursor-pointer place-items-center rounded-xl bg-primary-600 text-white shadow-soft transition hover:bg-primary-700"
                title={t('setup.photo')}
              >
                <Camera className="h-4 w-4" />
                <input
                  id="edit-photo"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    updateProfile({ avatarUrl: URL.createObjectURL(file) });
                  }}
                />
              </label>
            </div>
            <p className="text-sm text-ink-muted">{l("A friendly photo helps other students recognize you.")}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="pf-name">{t('setup.name')}</label>
              <input id="pf-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="pf-uni">{t('setup.university')}</label>
              <input id="pf-uni" className="input" value={university} onChange={(e) => setUniversity(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="pf-deg">{t('setup.degree')}</label>
              <input id="pf-deg" className="input" value={degree} onChange={(e) => setDegree(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="pf-year">{t('setup.year')}</label>
              <select id="pf-year" className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>
                  <option value={0}>—</option>
                {[1, 2, 3, 4, 5, 6].map((y) => (
                  <option key={y} value={y}>{l("Year")} {y}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="pf-bio">{t('setup.bio')}</label>
            <textarea id="pf-bio" rows={3} className="input resize-none" value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="pf-int">{t('profile.interests')}</label>
              <input id="pf-int" className="input" value={interests} onChange={(e) => setInterests(e.target.value)} placeholder={l("Chess, Hiking")} />
            </div>
            <div>
              <label className="label" htmlFor="pf-teach">{t('profile.teaches')}</label>
              <input id="pf-teach" className="input" value={teach} onChange={(e) => setTeach(e.target.value)} placeholder="Python, Excel" />
            </div>
            <div>
              <label className="label" htmlFor="pf-learn">{t('profile.learns')}</label>
              <input id="pf-learn" className="input" value={learn} onChange={(e) => setLearn(e.target.value)} placeholder={l("English, Guitar")} />
            </div>
          </div>
          {error && <p className="rounded-xl bg-error-light px-4 py-2.5 text-sm font-medium text-error">{l(error)}</p>}
          <div className="flex gap-2 pt-1">
            <Button type="submit">{t('common.save')}</Button>
            <Button variant="outline" onClick={() => setEditing(false)}>{t('common.cancel')}</Button>
          </div>
        </form>
      ) : (
        <div className="space-y-5">
          <div className="card p-6">
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <Avatar student={user} size="xl" />
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-extrabold text-ink">{user.name}</h2>
                <p className="break-all text-xs text-ink-muted">ID: {user.id}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
                  {(user.degree || user.year > 0) && (
                    <span className="flex items-center gap-1.5">
                      <GraduationCap className="h-4 w-4 text-primary-500" />
                      {user.degree} {user.year > 0 && `${l("Year")} ${user.year}`}
                    </span>
                  )}
                  {user.university && (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-primary-500" />
                      {user.university}
                    </span>
                  )}
                </p>
                <p className="mt-2 text-xs font-semibold text-primary-600">
                  {user.connections} {t('profile.connections')}
                </p>
              </div>
            </div>
            <div className="mt-5 border-t border-gray-100 pt-5">
              <p className="label">{t('profile.about')}</p>
              <p className="text-sm leading-relaxed text-ink-muted">{user.bio}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="card p-5">
              <p className="label flex items-center gap-2">
                <Heart className="h-4 w-4 text-rose-500" /> {t('profile.interests')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {user.interests.map((x) => (
                  <span key={x} className="chip bg-rose-50 text-rose-700">{l(x)}</span>
                ))}
              </div>
            </div>
            <div className="card p-5">
              <p className="label flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary-500" /> {t('profile.availability')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {user.availability.map((d) => (
                  <span key={d} className="chip bg-primary-50 text-primary-700">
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
                {user.skillsToTeach.map((x) => (
                  <span key={x} className="chip bg-emerald-50 text-emerald-700">{l(x)}</span>
                ))}
              </div>
            </div>
            <div className="card p-5">
              <p className="label flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-500" /> {t('profile.learns')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {user.skillsToLearn.map((x) => (
                  <span key={x} className="chip bg-amber-50 text-amber-700">{l(x)}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
