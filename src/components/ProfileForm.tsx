import { displayLegacyDegree } from '@/services/educationDisplay';
import { EducationAutocomplete, SelectionField } from './SelectionField';
import { majors, universities } from '@/data/education';
import { Avatar } from '@/components/Avatar';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { validPhoto } from '@/lib/profile';
import { Camera, Plus } from 'lucide-react';
import { Button } from '@/components/Button';
import { useApp } from '@/context/AppContext';
import { canonicalLabel } from '@/i18n/content';
import { useLanguage } from '@/context/LanguageContext';
import type { TranslationKey } from '@/i18n/translations';
import type { DegreeLevel, Student } from '@/types';

const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const formats: Student['format'][] = ['Online', 'In person', 'Both'];
const interestSuggestions = ['Chess', 'Hiking', 'Music', 'Photography', 'Football', 'Books', 'Travel', 'Gaming', 'Films', 'Startups'];
const teachSuggestions = ['Python', 'Excel', 'English', 'Guitar', 'Calculus', 'Public Speaking', 'Video Editing', 'Photoshop'];
const learnSuggestions = ['English', 'Korean', 'Python', 'Guitar', 'Public Speaking', 'Data Visualization', 'Sketching', 'Chess'];

function TagInput({
  values,
  onChange,
  placeholder,
  suggestions,
  label,
}: {
  values: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
  suggestions: string[];
  label: string;
}) {
  const { l, language } = useLanguage();
  const [draft, setDraft] = useState('');

  const add = (raw: string) => {
    const next = [...values];
    for (const part of raw.split(',')) {
      const v = canonicalLabel(part, [...interestSuggestions, ...teachSuggestions, ...learnSuggestions], language);
      if (v && !next.some(x => x.toLowerCase() === v.toLowerCase())) next.push(v);
    }
    onChange(next);
    setDraft('');
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 rounded-xl border border-gray-200 bg-white p-2 focus-within:border-primary-400 focus-within:ring-2 focus-within:ring-primary-200">
        {values.map((v) => (
          <span key={v} className="chip max-w-full break-all bg-primary-50 text-primary-700">
            {l(v)}
            <button
              type="button"
              onClick={() => onChange(values.filter((x) => x !== v))}
              className="ml-0.5 cursor-pointer text-primary-400 hover:text-primary-700"
              aria-label={`${l("Remove")} ${l(v)}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          aria-label={label}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              add(draft);
            }
          }}
          onBlur={() => draft && add(draft)}
          placeholder={values.length ? '' : placeholder}
          className="min-w-32 max-w-full flex-1 bg-transparent px-2 py-1 text-sm outline-none placeholder:text-ink-subtle"
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {suggestions
          .filter((s) => !values.some((v) => v.toLowerCase() === s.toLowerCase()))
          .slice(0, 6)
          .map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-dashed border-gray-300 px-2.5 py-1 text-xs font-medium text-ink-muted transition hover:border-primary-400 hover:text-primary-600"
            >
              <Plus className="h-3 w-3" />
              {l(s)}
            </button>
          ))}
      </div>
    </div>
  );
}

interface Props {
  setup?: boolean;
  onSaved: () => void;
  onCancel: () => void;
}

export function ProfileForm({ setup, onSaved, onCancel }: Props) {
  const { user, updateProfile, profileFailed } = useApp();
  const { t, l, language } = useLanguage();
  const [name, setName] = useState(user.name);
  const [university, setUniversity] = useState(user.university);
  const [degreeLevel, setDegreeLevel] = useState(user.degreeLevel);
  const [major, setMajor] = useState(user.major);
  const legacyOnly = !!user.degree.trim() && !user.degreeLevel && !user.major;
  const [year, setYear] = useState(user.year);
  const [bio, setBio] = useState(user.bio);
  const [interests, setInterests] = useState(user.interests);
  const [teach, setTeach] = useState(user.skillsToTeach);
  const [learn, setLearn] = useState(user.skillsToLearn);
  const [format, setFormat] = useState<Student['format']>(user.format);
  const [availability, setAvailability] = useState<string[]>(user.availability);
  const [error, setError] = useState<TranslationKey>();
  const [photo, setPhoto] = useState<File | null>();
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    const url = photo ? URL.createObjectURL(photo) : '';
    setPreview(url);
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [photo]);

  const image = photo === undefined ? user.avatarUrl : preview;
  const choosePhoto = async (file: File) => {
    setBusy(true);
    setError(undefined);
    if (await validPhoto(file).catch(() => false)) setPhoto(file);
    else setError('profile.invalidPhoto');
    setBusy(false);
  };

  const toggleDay = (d: string) =>
    setAvailability(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || profileFailed) return;
    const keepLegacy = legacyOnly && !degreeLevel && !major.trim();
    const educationComplete = degreeLevel && major.trim();
    if (!name.trim() || !university.trim() || (!keepLegacy && !educationComplete)) {
      setError('profile.required');
      return;
    }
    if ([...interests, ...teach, ...learn].some(label => label.length > 80)) {
      setError('profile.tagLength');
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      await updateProfile({
        name: name.trim(), university: university.trim(), degreeLevel, major: major.trim(), year,
        bio: bio.trim(), interests, skillsToTeach: teach, skillsToLearn: learn, format, availability,
      }, photo);
      if (mounted.current) onSaved();
    } catch (err) {
      const key = err instanceof Error ? err.message : '';
      const known = ['profile.invalidPhoto', 'profile.uploadFailed', 'profile.cleanupFailed', 'profile.conflict'];
      setError(known.includes(key) ? key as TranslationKey : 'profile.saveFailed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} aria-busy={busy} className={setup ? 'mt-8' : 'card p-6'}>
      <fieldset disabled={busy || profileFailed} className="min-w-0 space-y-6">
        <section className={setup ? 'card p-6' : undefined}>
          <h2 className="mb-4 font-bold text-ink">{l("Basics")}</h2>
          <div className="flex items-center gap-5">
            <div className="relative shrink-0">
              {image ? (
                <img src={image} alt={name} className="h-20 w-20 rounded-2xl object-cover" />
              ) : <Avatar name={name || '?'} size="xl" />}
              <label
                htmlFor="setup-photo"
                className="absolute -bottom-1 -right-1 grid h-8 w-8 cursor-pointer place-items-center rounded-xl bg-primary-600 text-white shadow-soft transition hover:bg-primary-700"
                title={t('setup.photo')}
              >
                <Camera className="h-4 w-4" />
                <input
                  id="setup-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label={t('setup.photo')}
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) void choosePhoto(file);
                  }}
                />
              </label>
            </div>
            <div className="text-sm text-ink-muted">
              <p>{t('profile.photoHint')}</p>
              {(photo || (photo === undefined && user.avatarPath)) && (
                <button type="button" className="mt-1 font-semibold text-error"
                  onClick={() => { setPhoto(null); setError(undefined); }}>
                  {t('profile.removePhoto')}
                </button>
              )}
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="su-name">{t('setup.name')}</label>
              <input id="su-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <EducationAutocomplete label={t('setup.university')} placeholder={t('education.findUniversity')}
              options={universities} other={t('education.otherUniversity')} value={university} onChange={setUniversity} />
            <SelectionField label={t('education.level')} placeholder={t('education.selectLevel')}
              choices={(['bachelor', 'master', 'phd', 'other'] as const).map(value => ({
                value, label: t(`education.${value}`),
              }))}
              value={degreeLevel} onChange={value => setDegreeLevel(value as DegreeLevel)} />
            <EducationAutocomplete label={t('education.major')} placeholder={t('education.findMajor')}
              options={majors} other={t('education.otherMajor')} value={major} onChange={setMajor} />
            <SelectionField label={t('setup.year')} placeholder={t('education.selectYear')}
              choices={[0, 1, 2, 3, 4, 5, 6].map(y => ({
                value: String(y), label: y ? `${l('Year')} ${y}` : t('education.selectYear'),
              }))}
              value={String(year)} onChange={value => setYear(Number(value))} />
            {user.degree && (
              <p className="self-center break-words text-sm text-ink-muted">
                {t('education.previous')} · {displayLegacyDegree(user.degree, language)}
              </p>
            )}
          </div>
          <div className="mt-4">
            <label className="label" htmlFor="su-bio">{t('setup.bio')}</label>
            <textarea
              id="su-bio"
              rows={3}
              className="input resize-none"
              placeholder={t('setup.bioPlaceholder')}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
        </section>

        <section className={setup ? 'card p-6' : undefined}>
          <h2 className="mb-1 font-bold text-ink">{l("Interests & skills")}</h2>
          <p className="mb-4 text-xs text-ink-muted">{t('setup.interestsHint')}</p>
          <div className={setup ? 'space-y-5' : 'grid gap-4 sm:grid-cols-3'}>
            <div>
              <label className="label">{t('setup.interests')}</label>
              <TagInput label={t('setup.interests')} values={interests} onChange={setInterests} placeholder={l("Chess, Hiking, Music...")} suggestions={interestSuggestions} />
            </div>
            <div>
              <label className="label">{t('setup.teach')}</label>
              <TagInput label={t('setup.teach')} values={teach} onChange={setTeach} placeholder="Python, Excel..." suggestions={teachSuggestions} />
            </div>
            <div>
              <label className="label">{t('setup.learn')}</label>
              <TagInput label={t('setup.learn')} values={learn} onChange={setLearn} placeholder={l("English, Guitar...")} suggestions={learnSuggestions} />
            </div>
          </div>
        </section>

        <section className={setup ? 'card p-6' : undefined}>
          <h2 className="mb-4 font-bold text-ink">{l("Preferences")}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="su-format">{t('setup.format')}</label>
              <select
                id="su-format"
                className="input"
                value={format}
                onChange={(e) => setFormat(e.target.value as Student['format'])}
              >
                <option value="">—</option>
                {formats.map((f) => (
                  <option key={f} value={f}>{l(f)}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4">
            <label className="label">{t('setup.availability')}</label>
            <div className="flex flex-wrap gap-2">
              {weekDays.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={`cursor-pointer rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                    availability.includes(d)
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-200 bg-white text-ink-muted hover:border-primary-300'
                  }`}
                  aria-pressed={availability.includes(d)}
                >
                  {t(`weekdays.${d}` as TranslationKey)}
                </button>
              ))}
            </div>
          </div>
        </section>

        {error && (
          <p role="alert" className="rounded-xl bg-error-light px-4 py-2.5 text-sm font-medium text-error">
            {t(error)}
          </p>
        )}
      </fieldset>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button disabled={busy || profileFailed} type="submit" size={setup ? 'lg' : 'md'}>
          {busy ? t('common.loading') : t(setup ? 'setup.finish' : 'common.save')}
        </Button>
        <Button disabled={busy} variant="outline" size={setup ? 'lg' : 'md'} onClick={onCancel}>
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
}
