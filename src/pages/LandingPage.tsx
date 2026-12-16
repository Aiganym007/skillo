import { Link } from 'react-router-dom';
import {
  Compass, CalendarDays, HeartHandshake, MessageCircle, Sparkles, TrendingUp,
  Award, Users, GraduationCap, ArrowRight, Check,
} from 'lucide-react';
import { Avatar } from '@/components/Avatar';
import { mockStudents } from '@/data/students';
import { useLanguage } from '@/context/LanguageContext';

const benefits = [
  {
    icon: HeartHandshake,
    title: 'Friendship first',
    text: 'Match with students who share your interests. Skills are a bonus, never a requirement.',
  },
  {
    icon: GraduationCap,
    title: 'Teach what you know',
    text: 'Turn what you are already good at into help for someone else — and earn recognition.',
  },
  {
    icon: Sparkles,
    title: 'Learn what you love',
    text: 'Find students who can teach you exactly the skills on your wishlist.',
  },
  {
    icon: CalendarDays,
    title: 'Real-world meetups',
    text: 'Study circles, sports, arts and culture — activities that turn online chats into friendships.',
  },
  {
    icon: TrendingUp,
    title: 'See your growth',
    text: 'Set learning goals, track your progress and celebrate every milestone.',
  },
  {
    icon: Award,
    title: 'Get recognized',
    text: 'Earn badges and points for helping your community grow.',
  },
];

const features = [
  { icon: Compass, label: 'Smart matching', desc: 'Compatibility based on interests and skills' },
  { icon: MessageCircle, label: 'Private chat', desc: 'Talk before you meet' },
  { icon: Users, label: 'Communities', desc: 'Find your crowd on campus' },
  { icon: Sparkles, label: 'Skillo AI', desc: 'Guidance for your campus life' },
];

export function LandingPage() {
  const { t } = useLanguage();
  const featured = mockStudents.filter((s) => s.id !== 'me').slice(0, 5);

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
              For university students
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.15] tracking-tight text-ink sm:text-5xl">
              University is better with the{' '}
              <span className="text-primary-600">right people</span> around you
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-muted">
              Skillo matches you with students who share your interests and complement your
              skills — so you can make friends, learn together and grow.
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
              <p className="text-sm text-ink-muted">
                <span className="font-bold text-ink">2,400+ students</span> already growing together
              </p>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="card p-6">
              <div className="flex items-center justify-between">
                <p className="font-bold text-ink">Today's matches</p>
                <span className="chip bg-success-light text-success">Live preview</span>
              </div>
              <div className="mt-4 space-y-3">
                {featured.slice(0, 3).map((s) => (
                  <div key={s.id} className="flex items-center gap-3 rounded-xl border border-gray-100 p-3">
                    <Avatar student={s} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">{s.name}</p>
                      <p className="truncate text-xs text-ink-muted">{s.skillsToTeach.join(' · ')}</p>
                    </div>
                    <span className="chip bg-primary-50 text-primary-700">
                      {[76, 82, 91][featured.indexOf(s) % 3]}% match
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-xl bg-primary-50 p-4">
                <p className="text-sm font-semibold text-primary-800">
                  “I found my language partner and my hiking crew in the same week.”
                </p>
                <p className="mt-1 text-xs text-primary-700/80">— Madina, International Relations</p>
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
            <div key={title} className="card p-6 transition hover:shadow-lift">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary-50 text-primary-600">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-bold text-ink">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features strip */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-extrabold tracking-tight text-ink">
            {t('landing.featuresTitle')}
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, label, desc }) => (
              <div key={label} className="flex items-start gap-4 rounded-2xl border border-gray-100 p-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-600 text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-bold text-ink">{label}</p>
                  <p className="mt-0.5 text-sm text-ink-muted">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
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
