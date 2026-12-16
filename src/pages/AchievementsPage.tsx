import {
  Award, Sprout, Heart, GraduationCap, Lightbulb, Users, Compass, Flame, Star, Lock,
  type LucideIcon,
} from 'lucide-react';
import { mockAchievements } from '@/data/social';
import { useLanguage } from '@/context/LanguageContext';
import { PageHeader } from '@/components/PageHeader';
import type { Achievement } from '@/types';

const iconMap: Record<string, LucideIcon> = {
  Sprout,
  Heart,
  GraduationCap,
  Lightbulb,
  Users,
  Compass,
  Flame,
  Star,
};

function Badge({ achievement }: { achievement: Achievement }) {
  const { t, l } = useLanguage();
  const Icon = iconMap[achievement.icon] ?? Award;
  const pct = Math.min(Math.round((achievement.progress / achievement.target) * 100), 100);

  return (
    <div className={`card flex flex-col items-center p-6 text-center transition ${achievement.earned ? 'ring-2 ring-amber-300' : ''}`}>
      <span
        className={`grid h-16 w-16 place-items-center rounded-3xl ${
          achievement.earned ? 'bg-amber-100 text-amber-600' : 'bg-gray-100 text-ink-subtle'
        }`}
      >
        {achievement.earned ? <Icon className="h-7 w-7" /> : <Lock className="h-7 w-7" />}
      </span>
      <h3 className="mt-4 font-bold text-ink">{l(achievement.name)}</h3>
      <p className="mt-1 text-sm leading-relaxed text-ink-muted">{l(achievement.description)}</p>
      {achievement.earned ? (
        <span className="chip mt-4 bg-amber-100 text-amber-700">{t('achievements.earned')}</span>
      ) : (
        <div className="mt-4 w-full">
          <div className="h-2 overflow-hidden rounded-full bg-gray-100">
            <div className="h-full rounded-full bg-primary-500" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs font-semibold text-ink-muted">
            {achievement.progress} / {achievement.target}
          </p>
        </div>
      )}
    </div>
  );
}

export function AchievementsPage() {
  const { t, l } = useLanguage();
  const earned = mockAchievements.filter((a) => a.earned);
  const locked = mockAchievements.filter((a) => !a.earned);
  const nextUp = [...locked].sort((a, b) => b.progress / b.target - a.progress / a.target)[0];

  return (
    <div>
      <PageHeader icon={Award} title={t('achievements.title')} subtitle={t('achievements.subtitle')} />

      {nextUp && (
        <section className="mb-8">
          <h2 className="mb-3 font-bold text-ink">{t('achievements.next')}</h2>
          <div className="card mx-auto max-w-md p-6">
            <div className="flex items-start gap-5">
              <span className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-primary-50 text-primary-500">
                <Award className="h-9 w-9" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-bold text-ink">{l(nextUp.name)}</h3>
                <p className="mt-1 text-sm text-ink-muted">{l(nextUp.description)}</p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-primary-500"
                    style={{ width: `${Math.min(Math.round((nextUp.progress / nextUp.target) * 100), 100)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs font-semibold text-ink-muted">
                  {nextUp.progress} / {nextUp.target}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="mb-8">
        <h2 className="mb-3 font-bold text-ink">
          {t('achievements.earned')} <span className="text-ink-muted">({earned.length})</span>
        </h2>
        {earned.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-gray-200 bg-white/60 px-4 py-6 text-center text-sm text-ink-muted">
            {l("Nothing earned yet — join a meetup or complete your profile to start.")}
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {earned.map((a) => (
              <Badge key={a.id} achievement={a} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-bold text-ink">{t('achievements.locked')}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {locked.map((a) => (
            <Badge key={a.id} achievement={a} />
          ))}
        </div>
      </section>
    </div>
  );
}
