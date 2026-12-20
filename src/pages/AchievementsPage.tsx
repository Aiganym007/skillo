import { useEffect, useState } from 'react';
import {
  Award,
  Sprout,
  Heart,
  GraduationCap,
  Lightbulb,
  Users,
  Compass,
  Flame,
  Star,
  Lock,
  Loader2,
  type LucideIcon,
} from 'lucide-react';

import { useLanguage } from '@/context/LanguageContext';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/Button';

import {
  getAchievementProgress,
  type AchievementProgress,
} from '@/services/progress';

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

const messages = {
  en: {
    loading: 'Loading achievements...',
    error: 'Unable to load achievements.',
    retry: 'Try again',
    noEarned: 'Complete your first learning goal to earn a badge.',
    allEarned: 'Congratulations! You have earned all available badges.',
    noAchievements: 'No achievements available yet.',
    earnedOn: 'Earned on',
    subtitle: 'Celebrate your growth and unlock new achievements.',
    badges: {
      first_step: {
        name: 'First Step',
        description: 'Complete your first learning goal.',
      },
      goal_getter: {
        name: 'Goal Getter',
        description: 'Complete 5 learning goals.',
      },
      lifelong_learner: {
        name: 'Lifelong Learner',
        description: 'Complete 10 learning goals.',
      },
    },
  },

  ru: {
    loading: 'Загрузка достижений...',
    error: 'Не удалось загрузить достижения.',
    retry: 'Повторить',
    noEarned: 'Завершите первую учебную цель, чтобы получить награду.',
    allEarned: 'Поздравляем! Вы получили все доступные награды.',
    noAchievements: 'Пока нет доступных достижений.',
    earnedOn: 'Получено',
    subtitle: 'Отмечайте свой прогресс и открывайте новые достижения.',
    badges: {
      first_step: {
        name: 'Первый шаг',
        description: 'Завершите свою первую учебную цель.',
      },
      goal_getter: {
        name: 'Целеустремлённость',
        description: 'Завершите 5 учебных целей.',
      },
      lifelong_learner: {
        name: 'Вечный ученик',
        description: 'Завершите 10 учебных целей.',
      },
    },
  },

  kk: {
    loading: 'Жетістіктер жүктелуде...',
    error: 'Жетістіктерді жүктеу мүмкін болмады.',
    retry: 'Қайталау',
    noEarned: 'Марапат алу үшін алғашқы оқу мақсатыңызды аяқтаңыз.',
    allEarned: 'Құттықтаймыз! Барлық қолжетімді марапаттарды алдыңыз.',
    noAchievements: 'Әзірге қолжетімді жетістіктер жоқ.',
    earnedOn: 'Алынған күні',
    subtitle: 'Өз жетістіктеріңізді атап өтіп, жаңа марапаттарға ие болыңыз.',
    badges: {
      first_step: {
        name: 'Алғашқы қадам',
        description: 'Алғашқы оқу мақсатыңызды аяқтаңыз.',
      },
      goal_getter: {
        name: 'Мақсатқа жетуші',
        description: '5 оқу мақсатын аяқтаңыз.',
      },
      lifelong_learner: {
        name: 'Үздіксіз білім алушы',
        description: '10 оқу мақсатын аяқтаңыз.',
      },
    },
  },
};

type BadgeLabels = Record<
  string,
  { name: string; description: string }
>;

function getLabel(
  achievement: AchievementProgress,
  labels: BadgeLabels
) {
  return labels[achievement.id] ?? {
    name: achievement.name,
    description: achievement.description,
  };
}

// Achievement card

function Badge({
  achievement,
}: {
  achievement: AchievementProgress;
}) {
  const { t, language } = useLanguage();

  const copy = messages[language] ?? messages.en;

  const label = getLabel(achievement, copy.badges);

  const Icon = iconMap[achievement.icon] ?? Award;

  const percentage = Math.min(
    Math.round(
      (achievement.progress / achievement.target) * 100
    ),
    100
  );

  const locale =
    language === 'ru'
      ? 'ru-RU'
      : language === 'kk'
        ? 'kk-KZ'
        : 'en-GB';

  return (
    <div
      className={`card flex flex-col items-center p-6 text-center transition ${
        achievement.earned ? 'ring-2 ring-amber-300' : ''
      }`}
    >

      <span
        className={`grid h-16 w-16 place-items-center rounded-3xl ${
          achievement.earned
            ? 'bg-amber-100 text-amber-600'
            : 'bg-gray-100 text-ink-subtle'
        }`}
      >
        {achievement.earned ? (
          <Icon className="h-7 w-7" />
        ) : (
          <Lock className="h-7 w-7" />
        )}
      </span>

      <h3 className="mt-4 font-bold text-ink">
        {label.name}
      </h3>

      <p className="mt-1 text-sm leading-relaxed text-ink-muted">
        {label.description}
      </p>

      {achievement.earned ? (
        <>
          <span className="chip mt-4 bg-amber-100 text-amber-700">
            {t('achievements.earned')}
          </span>

          {achievement.earnedAt && (
            <p className="mt-2 text-xs text-ink-muted">
              {copy.earnedOn}:{' '}
              {new Date(
                achievement.earnedAt
              ).toLocaleDateString(locale)}
            </p>
          )}
        </>
      ) : (
        <div className="mt-4 w-full">

          <div className="h-2 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-primary-500 transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>

          <p className="mt-2 text-xs font-semibold text-ink-muted">
            {achievement.progress} / {achievement.target}
          </p>
        </div>
      )}
    </div>
  );
}

// Achievements page

export function AchievementsPage() {
  const { t, language } = useLanguage();

  const copy = messages[language] ?? messages.en;

  const [achievements, setAchievements] =
    useState<AchievementProgress[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(false);

    getAchievementProgress()
      .then((data) => {
        if (active) setAchievements(data);
      })
      .catch((error) => {
        console.error('Achievements error:', error);

        if (active) {
          setAchievements([]);
          setError(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const earned = achievements.filter(
    (achievement) => achievement.earned
  );

  const locked = achievements.filter(
    (achievement) => !achievement.earned
  );

  const nextUp = [...locked].sort(
    (a, b) =>
      b.progress / b.target - a.progress / a.target
  )[0];

  return (
    <div>
      <PageHeader
        icon={Award}
        title={t('achievements.title')}
        subtitle={copy.subtitle}
      />

      {loading ? (
        <div className="card flex items-center justify-center gap-3 p-12 text-ink-muted">
          <Loader2 className="h-5 w-5 animate-spin text-primary-600" />
          {copy.loading}
        </div>
      ) : error ? (
        <div role="alert" className="card p-8 text-center">

          <p className="mb-4 text-sm text-red-600">
            {copy.error}
          </p>

          <Button
            onClick={() => setReloadKey((prev) => prev + 1)}
          >
            {copy.retry}
          </Button>

        </div>
      ) : achievements.length === 0 ? (
        <div className="card p-8 text-center text-sm text-ink-muted">
          {copy.noAchievements}
        </div>
      ) : (
        <>
          {/* Next achievement */}

          {nextUp && (
            <section className="mb-8">
              <h2 className="mb-3 font-bold text-ink">
                {t('achievements.next')}
              </h2>

              <div className="card mx-auto max-w-md p-6">
                <div className="flex items-start gap-5">

                  <span className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-primary-50 text-primary-500">
                    <Award className="h-9 w-9" />
                  </span>

                  <div className="min-w-0 flex-1">

                    <h3 className="text-lg font-bold text-ink">
                      {getLabel(nextUp, copy.badges).name}
                    </h3>

                    <p className="mt-1 text-sm text-ink-muted">
                      {getLabel(nextUp, copy.badges).description}
                    </p>

                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-primary-500 transition-all duration-500"
                        style={{
                          width: `${Math.min(
                            Math.round(
                              (nextUp.progress / nextUp.target) * 100
                            ),
                            100
                          )}%`,
                        }}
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

          {/* Earned achievements */}

          <section className="mb-8">
            <h2 className="mb-3 font-bold text-ink">
              {t('achievements.earned')}{' '}
              <span className="text-ink-muted">
                ({earned.length})
              </span>
            </h2>

            {earned.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-gray-200 bg-white/60 px-4 py-6 text-center text-sm text-ink-muted">
                {copy.noEarned}
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {earned.map((achievement) => (
                  <Badge
                    key={achievement.id}
                    achievement={achievement}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Locked achievements */}

          <section>
            <h2 className="mb-3 font-bold text-ink">
              {t('achievements.locked')}{' '}
              <span className="text-ink-muted">
                ({locked.length})
              </span>
            </h2>

            {locked.length === 0 ? (
              <div className="card p-6 text-center">

                <Award className="mx-auto mb-3 h-10 w-10 text-amber-500" />

                <p className="font-semibold text-ink">
                  {copy.allEarned}
                </p>

              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {locked.map((achievement) => (
                  <Badge
                    key={achievement.id}
                    achievement={achievement}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}