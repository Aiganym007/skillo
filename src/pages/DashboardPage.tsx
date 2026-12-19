import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnnouncementsPanel } from '@/components/AnnouncementsPanel';

import {
  LayoutDashboard,
  Users,
  CalendarDays,
  ArrowRight,
  TrendingUp,
  Target,
  CheckCircle2,
  Award,
  Loader2,
} from 'lucide-react';

import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/Button';

import {
  getLearningGoals,
  getAchievementProgress,
  type LearningGoal,
  type AchievementProgress,
} from '@/services/progress';

const messages = {
  en: {
    active: 'Active goals',
    completed: 'Completed goals',
    achievements: 'Achievements earned',
    learning: 'Your learning goals',
    noGoals: 'No active learning goals yet.',
    loading: 'Loading your dashboard...',
    error: 'Unable to load your dashboard.',
    retry: 'Try again',
    community: 'Your community',
    findFriends: 'Find and connect with students',
    exploreMeetups: 'Discover university activities',
    createdGoal: 'Created a learning goal',
    completedGoal: 'Completed a learning goal',
    earnedBadge: 'Earned an achievement',
    noActivity: 'Your activity will appear here.',
    badgeNames: {
      first_step: 'First Step',
      goal_getter: 'Goal Getter',
      lifelong_learner: 'Lifelong Learner',
    },
  },

  ru: {
    active: 'Активные цели',
    completed: 'Завершённые цели',
    achievements: 'Полученные достижения',
    learning: 'Твои учебные цели',
    noGoals: 'Пока нет активных учебных целей.',
    loading: 'Загрузка панели...',
    error: 'Не удалось загрузить панель.',
    retry: 'Повторить',
    community: 'Твоё сообщество',
    findFriends: 'Найди новых друзей среди студентов',
    exploreMeetups: 'Открой для себя студенческие мероприятия',
    createdGoal: 'Создана учебная цель',
    completedGoal: 'Завершена учебная цель',
    earnedBadge: 'Получено достижение',
    noActivity: 'Твоя активность появится здесь.',
    badgeNames: {
      first_step: 'Первый шаг',
      goal_getter: 'Целеустремлённость',
      lifelong_learner: 'Вечный ученик',
    },
  },

  kk: {
    active: 'Белсенді мақсаттар',
    completed: 'Аяқталған мақсаттар',
    achievements: 'Алынған жетістіктер',
    learning: 'Оқу мақсаттарың',
    noGoals: 'Әзірге белсенді оқу мақсаттары жоқ.',
    loading: 'Басқару тақтасы жүктелуде...',
    error: 'Басқару тақтасын жүктеу мүмкін болмады.',
    retry: 'Қайталау',
    community: 'Сенің қауымдастығың',
    findFriends: 'Студенттер арасынан жаңа достар тап',
    exploreMeetups: 'Студенттік іс-шараларды зертте',
    createdGoal: 'Оқу мақсаты құрылды',
    completedGoal: 'Оқу мақсаты аяқталды',
    earnedBadge: 'Жетістік алынды',
    noActivity: 'Белсенділігің осы жерде көрсетіледі.',
    badgeNames: {
      first_step: 'Алғашқы қадам',
      goal_getter: 'Мақсатқа жетуші',
      lifelong_learner: 'Үздіксіз білім алушы',
    },
  },
};

interface DashboardActivity {
  id: string;
  type: 'created' | 'completed' | 'achievement';
  text: string;
  date: string;
}

const activityIcons = {
  created: Target,
  completed: CheckCircle2,
  achievement: Award,
};

export function DashboardPage() {
  const { user } = useApp();
  const { t, language } = useLanguage();

  const copy = messages[language] ?? messages.en;

  const [goals, setGoals] = useState<LearningGoal[]>([]);

  const [achievements, setAchievements] =
    useState<AchievementProgress[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Load real user information from Supabase

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(false);
    setGoals([]);
    setAchievements([]);

    Promise.all([
      getLearningGoals(),
      getAchievementProgress(),
    ])
      .then(([goalData, achievementData]) => {
        if (!active) return;

        setGoals(goalData);
        setAchievements(achievementData);
      })
      .catch((error) => {
        console.error('Dashboard error:', error);

        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey, user.id]);

  // Calculate real statistics

  const activeGoals = goals.filter(
    (goal) => goal.progress < 100
  );

  const completedGoals = goals.filter(
    (goal) => goal.progress === 100
  );

  const earnedAchievements = achievements.filter(
    (achievement) => achievement.earned
  );

  const statCards = [
    {
      icon: Target,
      label: copy.active,
      value: activeGoals.length,
      color: 'bg-primary-50 text-primary-600',
      link: '/progress',
    },
    {
      icon: CheckCircle2,
      label: copy.completed,
      value: completedGoals.length,
      color: 'bg-emerald-50 text-emerald-600',
      link: '/progress',
    },
    {
      icon: Award,
      label: copy.achievements,
      value: earnedAchievements.length,
      color: 'bg-amber-50 text-amber-600',
      link: '/achievements',
    },
  ];

  // Build recent activity using saved database records

  const activity: DashboardActivity[] = [];

  goals.forEach((goal) => {
    activity.push({
      id: `created-${goal.id}`,
      type: 'created',
      text: `${copy.createdGoal}: ${goal.skill}`,
      date: goal.created_at,
    });

    if (goal.completed_at && goal.progress === 100) {
      activity.push({
        id: `completed-${goal.id}`,
        type: 'completed',
        text: `${copy.completedGoal}: ${goal.skill}`,
        date: goal.completed_at,
      });
    }
  });

  const badgeNames: Record<string, string> =
    copy.badgeNames;

  earnedAchievements.forEach((achievement) => {
    if (!achievement.earnedAt) return;

    const name =
      badgeNames[achievement.id] ?? achievement.name;

    activity.push({
      id: `achievement-${achievement.id}`,
      type: 'achievement',
      text: `${copy.earnedBadge}: ${name}`,
      date: achievement.earnedAt,
    });
  });

  const recentActivity = activity
    .sort(
      (a, b) =>
        new Date(b.date).getTime() -
        new Date(a.date).getTime()
    )
    .slice(0, 6);

  const locale =
    language === 'ru'
      ? 'ru-RU'
      : language === 'kk'
        ? 'kk-KZ'
        : 'en-GB';

  const formatDate = (value: string) => {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));
  };

  return (
    <div>
      <PageHeader
        icon={LayoutDashboard}
        title={`${t('dashboard.greeting')}${
          user.name ? ', ' + user.name.split(' ')[0] : ''
        }!`}
        subtitle={t('brand.tagline')}
      />
      <AnnouncementsPanel />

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
      ) : (
        <>
          {/* Real statistics */}

          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            {statCards.map(
              ({ icon: Icon, label, value, color, link }) => (
                <Link
                  key={label}
                  to={link}
                  className="card flex items-center gap-4 p-5 transition hover:shadow-lift"
                >
                  <span
                    className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${color}`}
                  >
                    <Icon className="h-6 w-6" />
                  </span>

                  <div>
                    <p className="text-2xl font-extrabold text-ink">
                      {value}
                    </p>

                    <p className="text-xs font-semibold text-ink-muted">
                      {label}
                    </p>
                  </div>
                </Link>
              )
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">

            <section>
              {/* Current learning goals */}

              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-bold text-ink">
                  {copy.learning}
                </h2>

                <Link
                  to="/progress"
                  className="flex items-center gap-1 text-sm font-semibold text-primary-600 hover:underline"
                >
                  {t('common.viewAll')}

                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {activeGoals.length === 0 ? (
                <EmptyState
                  icon={<Target className="h-7 w-7" />}
                  title={copy.noGoals}
                />
              ) : (
                <div className="space-y-3">
                  {activeGoals.slice(0, 4).map((goal) => (
                    <div key={goal.id} className="card p-5">

                      <div className="flex items-start justify-between gap-3">

                        <div className="min-w-0">
                          <p className="break-words font-bold text-ink">
                            {goal.skill}
                          </p>

                          <p className="mt-1 break-words text-xs text-ink-muted">
                            {goal.milestone}
                          </p>
                        </div>

                        <span className="chip shrink-0 bg-primary-50 text-primary-700">
                          {goal.progress}%
                        </span>

                      </div>

                      <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className="h-full rounded-full bg-primary-500 transition-all duration-500"
                          style={{ width: `${goal.progress}%` }}
                        />
                      </div>

                    </div>
                  ))}
                </div>
              )}

              {/* Community shortcuts */}

              <div className="mt-6">
                <h2 className="mb-3 font-bold text-ink">
                  {copy.community}
                </h2>

                <div className="grid gap-3 sm:grid-cols-2">

                  <Link
                    to="/friends"
                    className="card p-4 transition hover:shadow-lift"
                  >
                    <Users className="mb-3 h-6 w-6 text-primary-600" />

                    <p className="font-bold text-ink">
                      {t('dashboard.friends')}
                    </p>

                    <p className="mt-1 text-xs text-ink-muted">
                      {copy.findFriends}
                    </p>
                  </Link>

                  <Link
                    to="/meetups"
                    className="card p-4 transition hover:shadow-lift"
                  >
                    <CalendarDays className="mb-3 h-6 w-6 text-primary-600" />

                    <p className="font-bold text-ink">
                      {t('nav.meetups')}
                    </p>

                    <p className="mt-1 text-xs text-ink-muted">
                      {copy.exploreMeetups}
                    </p>
                  </Link>

                </div>
              </div>
            </section>

            {/* Recent real activity */}

            <section>
              <h2 className="mb-3 font-bold text-ink">
                {t('dashboard.activity')}
              </h2>

              {recentActivity.length === 0 ? (
                <EmptyState
                  icon={<TrendingUp className="h-7 w-7" />}
                  title={copy.noActivity}
                />
              ) : (
                <div className="card p-5">

                  <ol className="relative space-y-5 border-l border-gray-100 pl-5">
                    {recentActivity.map((item) => {
                      const Icon = activityIcons[item.type];

                      return (
                        <li key={item.id} className="relative">

                          <span
                            className={`absolute -left-[30px] grid h-6 w-6 place-items-center rounded-full ring-4 ring-white ${
                              item.type === 'achievement'
                                ? 'bg-amber-100 text-amber-600'
                                : item.type === 'completed'
                                  ? 'bg-emerald-50 text-emerald-600'
                                  : 'bg-primary-50 text-primary-600'
                            }`}
                          >
                            <Icon className="h-3 w-3" />
                          </span>

                          <p className="break-words text-sm font-medium leading-snug text-ink">
                            {item.text}
                          </p>

                          <p className="mt-0.5 text-xs text-ink-subtle">
                            {formatDate(item.date)}
                          </p>

                        </li>
                      );
                    })}
                  </ol>

                  <Link
                    to="/progress"
                    className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-primary-50 px-4 py-2.5 text-sm font-semibold text-primary-700 transition hover:bg-primary-100"
                  >
                    <TrendingUp className="h-4 w-4" />

                    {t('nav.progress')}
                  </Link>

                </div>
              )}
            </section>

          </div>
        </>
      )}
    </div>
  );
}