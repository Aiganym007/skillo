
import { Link } from 'react-router-dom';
import {
  Compass,
  CalendarDays,
  HeartHandshake,
  MessageCircle,
  Sparkles,
  TrendingUp,
  Award,
  Users,
  GraduationCap,
  ArrowRight,
  Check,
} from 'lucide-react';
import { Avatar } from '@/components/Avatar';
import { mockStudents } from '@/data/students';
import { useLanguage } from '@/context/LanguageContext';
import type { TranslationKey } from '@/i18n/translations';

const benefits = [
  {
    icon: HeartHandshake,
    title: 'landing.benefit1Title',
    text: 'landing.benefit1Text',
  },
  {
    icon: GraduationCap,
    title: 'landing.benefit2Title',
    text: 'landing.benefit2Text',
  },
  {
    icon: Sparkles,
    title: 'landing.benefit3Title',
    text: 'landing.benefit3Text',
  },
  {
    icon: CalendarDays,
    title: 'landing.benefit4Title',
    text: 'landing.benefit4Text',
  },
  {
    icon: TrendingUp,
    title: 'landing.benefit5Title',
    text: 'landing.benefit5Text',
  },
  {
    icon: Award,
    title: 'landing.benefit6Title',
    text: 'landing.benefit6Text',
  },
] as const;

const features = [
  {
    icon: Compass,
    label: 'landing.feature1Title',
    desc: 'landing.feature1Text',
  },
  {
    icon: MessageCircle,
    label: 'landing.feature2Title',
    desc: 'landing.feature2Text',
  },
  {
    icon: Users,
    label: 'landing.feature3Title',
    desc: 'landing.feature3Text',
  },
  {
    icon: Sparkles,
    label: 'landing.feature4Title',
    desc: 'landing.feature4Text',
  },
] as const;

export function LandingPage() {
  const { t, l } = useLanguage();

  const featured = mockStudents
    .filter((s) => s.id !== 'me')
    .slice(0, 5);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-primary-100/60 blur-3xl" />

        <div className="pointer-events-none absolute -left-40 top-64 h-80 w-80 rounded-full bg-primary-50 blur-3xl" />

        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="chip bg-primary-50 text-primary-700">
              <Sparkles className="h-3.5 w-3.5" />
              {t('landing.studentBadge')}
            </span>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.15] tracking-tight text-ink sm:text-5xl">
              {t('landing.heroStart')}{' '}
              <span className="text-primary-600">
                {t('landing.heroHighlight')}
              </span>{' '}
              {t('landing.heroEnd')}
            </h1>

            <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-muted">
              {t('landing.heroSubtitle')}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-base font-semibold text-white shadow-soft transition hover:bg-primary-700"
              >
                {t('common.getStarted')}
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                to="/login"
                className="inline-flex items-center rounded-xl border border-gray-200 bg-white px-6 py-3 text-base font-semibold text-ink transition hover:border-primary-300 hover:bg-primary-50/50"
              >
                {t('common.signIn')}
              </Link>
            </div>

            <div className="mt-8 flex items-center gap-4">
              <div className="flex -space-x-3">
                {featured.map((s) => (
                  <Avatar key={s.id} student={s} size="sm" />
                ))}
              </div>

              <p className="text-sm font-semibold text-ink-muted">
                {t('landing.community')}
              </p>
            </div>
          </div>

          {/* Student preview */}
          <div className="relative hidden lg:block">
            <div className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-ink">
                  {t('landing.todayMatches')}
                </p>

                <span className="chip bg-success-light text-success">
                  {t('landing.livePreview')}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {featured.slice(0, 3).map((s, index) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-3 rounded-xl border border-gray-100 p-3"
                  >
                    <Avatar student={s} size="md" />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">
                        {s.name}
                      </p>

                      <p className="truncate text-xs text-ink-muted">
                        {s.skillsToTeach.map(l).join(' · ')}
                      </p>
                    </div>

                    <span className="chip bg-primary-50 text-primary-700">
                      {[76, 82, 91][index % 3]}%{' '}
                      {t('discover.match')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl bg-primary-50 p-4">
                <p className="text-sm font-semibold text-primary-800">
                  {t('landing.previewMessage')}
                </p>

                <p className="mt-1 text-xs text-primary-700/80">
                  {t('landing.previewAuthor')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-center text-3xl font-extrabold tracking-tight text-ink">
          {t('landing.benefitsTitle')}
        </h2>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="card p-6 transition hover:shadow-lift"
            >
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary-50 text-primary-600">
                <Icon className="h-5 w-5" />
              </span>

              <h3 className="mt-4 font-bold text-ink">
                {t(title as TranslationKey)}
              </h3>

              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {t(text as TranslationKey)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-extrabold tracking-tight text-ink">
            {t('landing.featuresTitle')}
          </h2>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, label, desc }) => (
              <div
                key={label}
                className="flex items-start gap-4 rounded-2xl border border-gray-100 p-5"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-600 text-white">
                  <Icon className="h-5 w-5" />
                </span>

                <div>
                  <p className="font-bold text-ink">
                    {t(label as TranslationKey)}
                  </p>

                  <p className="mt-0.5 text-sm text-ink-muted">
                    {t(desc as TranslationKey)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl bg-primary-600 px-6 py-14 text-center shadow-lift sm:px-12">
          <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />

          <div className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-primary-400/40 blur-3xl" />

          <h2 className="relative text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {t('landing.ctaTitle')}
          </h2>

          <p className="relative mx-auto mt-3 max-w-md text-primary-100">
            {t('landing.ctaSubtitle')}
          </p>

          <Link
            to="/register"
            className="relative mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3 text-base font-bold text-primary-700 shadow-soft transition hover:bg-primary-50"
          >
            {t('common.getStarted')}
            <Check className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
