
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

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
  MapPin,
} from 'lucide-react';

import { badgeText } from '@/services/chatLogic';
import {
  formatMeetupDate,
  meetupStatus,
} from '@/services/meetupLogic';

import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';

import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/Button';
import { Avatar } from '@/components/Avatar';
import { AnnouncementsPanel } from '@/components/AnnouncementsPanel';
import { MeetupFeedback } from '@/components/MeetupFeedback';
import { FriendshipFeedback } from '@/components/FriendshipActions';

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
    upcoming: 'Upcoming meetups',
    learning: 'Your learning goals',
    learningActivity: 'Recent learning activity',
    noGoals: 'No active learning goals yet.',
    loading: 'Loading your learning progress...',
    error: 'Unable to load your learning progress.',
    retry: 'Try again',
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
    upcoming: 'Предстоящие встречи',
    learning: 'Твои учебные цели',
    learningActivity: 'Последняя учебная активность',
    noGoals: 'Пока нет активных учебных целей.',
    loading: 'Загрузка учебного прогресса...',
    error: 'Не удалось загрузить учебный прогресс.',
    retry: 'Повторить',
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
    upcoming: 'Алдағы кездесулер',
    learning: 'Оқу мақсаттарың',
    learningActivity: 'Соңғы оқу белсенділігі',
    noGoals: 'Әзірге белсенді оқу мақсаттары жоқ.',
    loading: 'Оқу үлгерімі жүктелуде...',
    error: 'Оқу үлгерімін жүктеу мүмкін болмады.',
    retry: 'Қайталау',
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

interface ProgressData {
  owner: string;
  goals: LearningGoal[];
  achievements: AchievementProgress[];
}

const activityIcons = {
  created: Target,
  completed: CheckCircle2,
  achievement: Award,
};

export function DashboardPage() {
  const {
    user,
    meetupState,
    friendships,
    messaging,
  } = useApp();

  const { t, l, language } = useLanguage();

  const copy = messages[language] ?? messages.en;

  const [result, setResult] =
    useState<ProgressData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const progressData =
    result?.owner === user.id
      ? result
      : null;

  const goals = progressData?.goals ?? [];
  const achievements = progressData?.achievements ?? [];

  const progressReady =
    !loading && !error && progressData !== null;

  // Load real learning goals and achievements.

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(false);

    Promise.all([
      getLearningGoals(),
      getAchievementProgress(),
    ])
      .then(([goalData, achievementData]) => {
        if (!active) return;

        setResult({
          owner: user.id,
          goals: goalData,
          achievements: achievementData,
        });
      })
      .catch((err) => {
        console.error('Dashboard progress error:', err);

        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey, user.id]);

  // Real learning statistics.

  const activeGoals = goals.filter(
    (goal) => goal.progress < 100
  );

  const completedGoals = goals.filter(
    (goal) => goal.progress === 100
  );

  const earnedAchievements = achievements.filter(
    (achievement) => achievement.earned
  );

  // Real friendships.

  const friendStudents = friendships.accepted
    .slice(0, 8)
    .map((row) => row.peer);

  const friendsCount =
    friendships.status === 'ready'
      ? friendships.accepted.length
      : '—';

  // Real joined upcoming meetups.

  const upcomingMeetups = meetupState.items
    .filter(
      (meetup) =>
        meetup.joined &&
        meetupStatus(
          meetup,
          meetupState.now
        ) === 'upcoming'
    )
    .sort(
      (a, b) =>
        Date.parse(a.startsAt) -
        Date.parse(b.startsAt)
    );

  const upcoming = upcomingMeetups.slice(0, 3);

  const meetupCount =
    meetupState.status === 'ready'
      ? upcomingMeetups.length
      : '—';

  // Combined dashboard statistics.

  const statCards = [
    {
      icon: Users,
      label: t('dashboard.friends'),
      value: friendsCount,
      color: 'bg-primary-50 text-primary-600',
      link: '/friends',
    },
    {
      icon: CalendarDays,
      label: copy.upcoming,
      value: meetupCount,
      color: 'bg-sky-50 text-sky-600',
      link: '/meetups',
    },
    {
      icon: Target,
      label: copy.active,
      value: progressReady
        ? activeGoals.length
        : '—',
      color: 'bg-primary-50 text-primary-600',
      link: '/progress',
    },
    {
      icon: CheckCircle2,
      label: copy.completed,
      value: progressReady
        ? completedGoals.length
        : '—',
      color: 'bg-emerald-50 text-emerald-600',
      link: '/progress',
    },
    {
      icon: Award,
      label: copy.achievements,
      value: progressReady
        ? earnedAchievements.length
        : '—',
      color: 'bg-amber-50 text-amber-600',
      link: '/achievements',
    },
  ];

  // Build learning activity from database records.

  const activity: DashboardActivity[] = [];

  goals.forEach((goal) => {
    activity.push({
      id: `created-${goal.id}`,
      type: 'created',
      text: `${copy.createdGoal}: ${goal.skill}`,
      date: goal.created_at,
    });

    if (
      goal.completed_at &&
      goal.progress === 100
    ) {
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
      badgeNames[achievement.id] ??
      achievement.name;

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
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return '';
    }

    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  return (
    <div>

      {/* Dashboard header */}

      <PageHeader
        icon={LayoutDashboard}
        title={`${t('dashboard.greeting')}${
          user.name
            ? ', ' + user.name.split(' ')[0]
            : ''
        }!`}
        subtitle={t('brand.tagline')}
        action={
          <Link
            to="/messages"
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-primary-50"
          >
            {t('nav.messages')}

            {messaging.unread > 0 && (
              <span className="rounded-full bg-error px-2 py-0.5 text-xs text-white">
                {badgeText(messaging.unread)}
              </span>
            )}
          </Link>
        }
      />

      {/* Published administrator announcements */}

      <AnnouncementsPanel />

      {/* Real dashboard statistics */}

      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">

        {statCards.map(
          ({ icon: Icon, label, value, color, link }) => (
            <Link
              key={label}
              to={link}
              className="card flex items-center gap-3 p-4 transition hover:shadow-lift"
            >
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${color}`}
              >
                <Icon className="h-5 w-5" />
              </span>

              <div className="min-w-0">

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

      {/* Community information */}

      <div className="mb-8 grid gap-6 lg:grid-cols-2">

        {/* Upcoming meetups */}

        <section>

          <div className="mb-3 flex items-center justify-between gap-3">

            <h2 className="font-bold text-ink">
              {t('dashboard.upcoming')}
            </h2>

            <Link
              to="/meetups"
              className="flex items-center gap-1 text-sm font-semibold text-primary-600 hover:underline"
            >
              {t('common.viewAll')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

          </div>

          <MeetupFeedback />

          {meetupState.status === 'ready' && (
            upcoming.length === 0 ? (

              <EmptyState
                icon={<CalendarDays className="h-7 w-7" />}
                title={t('dashboard.noUpcoming')}
              />

            ) : (
              <div className="space-y-3">

                {upcoming.map((meetup) => (
                  <Link
                    key={meetup.id}
                    to={`/meetups?meetup=${encodeURIComponent(
                      meetup.id
                    )}`}
                    className="card flex items-center gap-4 p-4 transition hover:shadow-lift"
                  >

                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600">
                      <CalendarDays className="h-5 w-5" />
                    </span>

                    <div className="min-w-0 flex-1">

                      <p className="truncate text-sm font-bold text-ink">
                        {meetup.title}
                      </p>

                      <p className="text-xs text-ink-muted">
                        {formatMeetupDate(
                          meetup.startsAt,
                          language
                        )}
                      </p>

                      <p className="flex items-center gap-1 text-xs text-ink-subtle">
                        <MapPin className="h-3 w-3" />
                        {l(
                          meetup.format === 'online'
                            ? 'Online'
                            : 'In person'
                        )}
                      </p>

                    </div>

                    <span className="chip shrink-0 bg-primary-50 text-primary-700">
                      {meetup.participantCount}/{meetup.capacity}
                    </span>

                  </Link>
                ))}

              </div>
            )
          )}

        </section>

        {/* Friends preview */}

        <section>

          <div className="mb-3 flex items-center justify-between gap-3">

            <h2 className="font-bold text-ink">
              {t('dashboard.friends')}
            </h2>

            <Link
              to="/friends"
              className="flex items-center gap-1 text-sm font-semibold text-primary-600 hover:underline"
            >
              {t('common.viewAll')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

          </div>

          <FriendshipFeedback />

          {friendships.status === 'ready' && (
            friendStudents.length === 0 ? (

              <EmptyState
                icon={<Users className="h-7 w-7" />}
                title={t('friends.empty')}
              />

            ) : (
              <div className="card p-4">

                <div className="flex flex-wrap gap-3">

                  {friendStudents.map((student) => (
                    <div
                      key={student.id}
                      className="flex items-center gap-2 rounded-xl border border-gray-100 py-1.5 pl-1.5 pr-3"
                    >
                      <Avatar
                        student={student}
                        size="sm"
                      />

                      <span className="text-xs font-semibold text-ink">
                        {student.name.split(' ')[0]}
                      </span>
                    </div>
                  ))}

                </div>

              </div>
            )
          )}

        </section>

      </div>

      {/* Learning progress and activity */}

      {loading || (!progressData && !error) ? (

        <div
          role="status"
          className="card flex items-center justify-center gap-3 p-12 text-sm text-ink-muted"
        >
          <Loader2 className="h-5 w-5 animate-spin text-primary-600" />
          {copy.loading}
        </div>

      ) : error ? (

        <div
          role="alert"
          className="card p-8 text-center"
        >
          <p className="mb-4 text-sm text-red-600">
            {copy.error}
          </p>

          <Button
            onClick={() =>
              setReloadKey((prev) => prev + 1)
            }
          >
            {copy.retry}
          </Button>
        </div>

      ) : (

        <div className="grid gap-6 lg:grid-cols-2">

          {/* Active learning goals */}

          <section>

            <div className="mb-3 flex items-center justify-between gap-3">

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
                  <Link
                    key={goal.id}
                    to="/progress"
                    className="card block p-5 transition hover:shadow-lift"
                  >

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
                        style={{
                          width: `${goal.progress}%`,
                        }}
                      />

                    </div>

                  </Link>
                ))}

              </div>
            )}

          </section>

          {/* Recent real learning activity */}

          <section>

            <h2 className="mb-3 font-bold text-ink">
              {copy.learningActivity}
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
                    const Icon =
                      activityIcons[item.type];

                    return (
                      <li
                        key={item.id}
                        className="relative"
                      >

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
      )}

    </div>
  );
}
