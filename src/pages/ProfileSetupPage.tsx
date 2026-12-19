import { Avatar } from '@/components/Avatar';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Info, Plus } from 'lucide-react';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useApp } from '@/context/AppContext';
import { canonicalLabel } from '@/i18n/content';
import { useLanguage } from '@/context/LanguageContext';
import type { TranslationKey } from '@/i18n/translations';
import type { Student } from '@/types';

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
}: {
  values: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
  suggestions: string[];
}) {
  const { l, language } = useLanguage();
  const [draft, setDraft] = useState('');

  const add = (raw: string) => {
    const v = canonicalLabel(raw, [...interestSuggestions, ...teachSuggestions, ...learnSuggestions], language);
    if (v && !values.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...values, v]);
    setDraft('');
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 rounded-xl border border-gray-200 bg-white p-2 focus-within:border-primary-400 focus-within:ring-2 focus-within:ring-primary-200">
        {values.map((v) => (
          <span key={v} className="chip bg-primary-50 text-primary-700">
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
          className="min-w-32 flex-1 bg-transparent px-2 py-1 text-sm outline-none placeholder:text-ink-subtle"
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

export function ProfileSetupPage() {
  const { user, updateProfile } = useApp();
  const { t, l } = useLanguage();
  const navigate = useNavigate();

  const [name, setName] = useState(user.name);
  const [university, setUniversity] = useState(user.university);
  const [degree, setDegree] = useState(user.degree);
  const [year, setYear] = useState(user.year);
  const [bio, setBio] = useState(user.bio);
  const [interests, setInterests] = useState(user.interests);
  const [teach, setTeach] = useState(user.skillsToTeach);
  const [learn, setLearn] = useState(user.skillsToLearn);
  const [format, setFormat] = useState<Student['format']>(user.format);
  const [availability, setAvailability] = useState<string[]>(user.availability);
  const [error, setError] = useState('');

  const toggleDay = (d: string) =>
    setAvailability((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !university.trim() || !degree.trim()) {
      setError('Please fill in your name, university and degree.');
      return;
    }
    setError('');
    updateProfile({ name, university, degree, year, bio, interests, skillsToTeach: teach, skillsToLearn: learn, format, availability });
    navigate('/dashboard');
  };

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

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <section className="card p-6">
            <h2 className="mb-4 font-bold text-ink">{l("Basics")}</h2>
            <div className="flex items-center gap-5">
              <div className="relative">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="h-20 w-20 rounded-2xl object-cover" />
                ) : <Avatar student={user} size="xl" />}
                <label
                  htmlFor="setup-photo"
                  className="absolute -bottom-1 -right-1 grid h-8 w-8 cursor-pointer place-items-center rounded-xl bg-primary-600 text-white shadow-soft transition hover:bg-primary-700"
                  title={t('setup.photo')}
                >
                  <Camera className="h-4 w-4" />
                  <input
                    id="setup-photo"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = URL.createObjectURL(file);
                      updateProfile({ avatarUrl: url });
                    }}
                  />
                </label>
              </div>
              <p className="text-sm text-ink-muted">
                {l("A friendly photo helps other students recognize you. You can change it anytime.")}
              </p>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="su-name">{t('setup.name')}</label>
                <input id="su-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="su-uni">{t('setup.university')}</label>
                <input id="su-uni" className="input" value={university} onChange={(e) => setUniversity(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="su-deg">{t('setup.degree')}</label>
                <input id="su-deg" className="input" value={degree} onChange={(e) => setDegree(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="su-year">{t('setup.year')}</label>
                <select id="su-year" className="input" value={year} onChange={(e) => setYear(Number(e.target.value))}>
                  <option value={0}>—</option>
                  {[1, 2, 3, 4, 5, 6].map((y) => (
                    <option key={y} value={y}>{l("Year")} {y}</option>
                  ))}
                </select>
              </div>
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

          <section className="card p-6">
            <h2 className="mb-1 font-bold text-ink">{l("Interests & skills")}</h2>
            <p className="mb-4 text-xs text-ink-muted">{t('setup.interestsHint')}</p>
            <div className="space-y-5">
              <div>
                <label className="label">{t('setup.interests')}</label>
                <TagInput values={interests} onChange={setInterests} placeholder={l("Chess, Hiking, Music...")} suggestions={interestSuggestions} />
              </div>
              <div>
                <label className="label">{t('setup.teach')}</label>
                <TagInput values={teach} onChange={setTeach} placeholder="Python, Excel..." suggestions={teachSuggestions} />
              </div>
              <div>
                <label className="label">{t('setup.learn')}</label>
                <TagInput values={learn} onChange={setLearn} placeholder={l("English, Guitar...")} suggestions={learnSuggestions} />
              </div>
            </div>
          </section>

          <section className="card p-6">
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

          {error && <p className="rounded-xl bg-error-light px-4 py-2.5 text-sm font-medium text-error">{l(error)}</p>}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="lg">
              {t('setup.finish')}
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate('/dashboard')}>
              {t('common.cancel')}
            </Button>
          </div>
          <div className="flex items-start gap-2 rounded-xl bg-primary-50 p-3.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
            <p className="text-xs leading-relaxed text-primary-800">
              {t('auth.preview')}
            </p>
          </div>
        </form>
      </main>
    </div>
  );
}
