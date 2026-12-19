import { badgeText } from '@/services/chatLogic';
import { formatMeetupDate, meetupStatus } from '@/services/meetupLogic';
import { MeetupFeedback } from '@/components/MeetupFeedback';
import { FriendshipFeedback } from '@/components/FriendshipActions';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard, Users, GraduationCap, Lightbulb, Clock3, CalendarDays,
  MapPin, ArrowRight, Flame, Star, Zap, TrendingUp,
} from 'lucide-react';
import type { ActivityItem } from '@/types';
import { mockRecentActivity } from '@/data/social';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { Avatar } from '@/components/Avatar';

const activityIcon: Record<ActivityItem['type'], typeof Users> = {
  match: Zap,
  friend: Users,
  meetup: CalendarDays,
  skill: GraduationCap,
  achievement: Star,
};

export function DashboardPage() {
  const { user, stats, meetupState, friendships, messaging } = useApp();
  const { t, l, language } = useLanguage();

  const upcoming = meetupState.items
    .filter(m => m.joined && meetupStatus(m, meetupState.now) === 'upcoming')
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    .slice(0, 3);

  const friendStudents = friendships.accepted.slice(0, 8).map(row => row.peer);

  const statCards = [
    { icon: Users, label: t('dashboard.friends'), value: friendships.status === 'ready' ? stats.friends : '—' },
    { icon: GraduationCap, label: t('dashboard.skillsTaught'), value: stats.skillsTaught },
    { icon: Lightbulb, label: t('dashboard.skillsLearned'), value: stats.skillsLearned },
    { icon: Clock3, label: t('dashboard.hoursShared'), value: stats.hoursShared },
  ];

  return (
    <div>
      <PageHeader
        icon={LayoutDashboard}
        title={`${t('dashboard.greeting')}${user.name ? ', ' + user.name.split(' ')[0] : ''}!`}
        subtitle={t('brand.tagline')}
        action={<Link to="/messages" className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold hover:bg-primary-50">
          {t('nav.messages')}
          {messaging.unread > 0 && <span className="rounded-full bg-error px-2 py-0.5 text-xs text-white">{badgeText(messaging.unread)}</span>}
        </Link>}
      />

      {/* Points strip */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card flex items-center gap-4 p-5">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-50 text-primary-600">
            <Zap className="h-6 w-6" />
          </span>
          <div>
            <p className="text-2xl font-extrabold text-ink">{stats.points}</p>
            <p className="text-xs font-semibold text-ink-muted">{t('dashboard.points')}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-5">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-600">
            <Flame className="h-6 w-6" />
          </span>
          <div>
            <p className="text-2xl font-extrabold text-ink">{stats.streak}</p>
            <p className="text-xs font-semibold text-ink-muted">{t('dashboard.streak')}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4 p-5">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Star className="h-6 w-6" />
          </span>
          <div>
            <p className="text-2xl font-extrabold text-ink">{stats.rating}</p>
            <p className="text-xs font-semibold text-ink-muted">{t('dashboard.rating')}</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <section className="mb-8">
        <h2 className="mb-3 font-bold text-ink">{t('dashboard.stats')}</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statCards.map(({ icon: Icon, label, value }) => (
            <div key={label} className="card p-4">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-50 text-primary-600">
                <Icon className="h-4.5 w-4.5" />
              </span>
              <p className="mt-3 text-2xl font-extrabold text-ink">{value}</p>
              <p className="text-xs font-medium text-ink-muted">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming meetups */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-ink">{t('dashboard.upcoming')}</h2>
            <Link to="/meetups" className="flex items-center gap-1 text-sm font-semibold text-primary-600 hover:underline">
              {t('common.viewAll')} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <MeetupFeedback />
          {meetupState.status === 'ready' && (upcoming.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="h-7 w-7" />}
              title={t('dashboard.noUpcoming')}
            />
          ) : (
            <div className="space-y-3">
              {upcoming.map(m => (
                <Link key={m.id} to={`/meetups?meetup=${m.id}`} className="card flex items-center gap-4 p-4 transition hover:shadow-lift">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600">
                    <CalendarDays className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{m.title}</p>
                    <p className="text-xs text-ink-muted">{formatMeetupDate(m.startsAt, language)}</p>
                    <p className="flex items-center gap-1 text-xs text-ink-subtle"><MapPin className="h-3 w-3" />{l(m.format === 'online' ? 'Online' : 'In person')}</p>
                  </div>
                  <span className="chip shrink-0 bg-primary-50 text-primary-700">{m.participantCount}/{m.capacity}</span>
                </Link>
              ))}
            </div>
          ))}

          {/* Friends preview */}
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-ink">{t('dashboard.friends')}</h2>
              <Link to="/friends" className="flex items-center gap-1 text-sm font-semibold text-primary-600 hover:underline">
                {t('common.viewAll')} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="card p-4">
              <FriendshipFeedback />
              {friendships.status === 'ready' && friendStudents.length === 0 && <p className="text-sm text-ink-muted">{t('friends.empty')}</p>}
              <div className="flex flex-wrap gap-3">
                {friendships.status === 'ready' && friendStudents.map((s) => (
                  <div key={s.id} className="flex items-center gap-2 rounded-xl border border-gray-100 py-1.5 pl-1.5 pr-3">
                    <Avatar student={s} size="sm" />
                    <span className="text-xs font-semibold text-ink">{s.name.split(' ')[0]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Recent activity */}
        <section>
          <h2 className="mb-3 font-bold text-ink">{t('dashboard.activity')}</h2>
          <div className="card p-5">
            <ol className="relative space-y-5 border-l border-gray-100 pl-5">
              {mockRecentActivity.filter(activity => activity.type !== 'friend' && activity.type !== 'meetup').map((a) => {
                const Icon = activityIcon[a.type];
                return (
                  <li key={a.id} className="relative">
                    <span className="absolute -left-[30px] grid h-6 w-6 place-items-center rounded-full bg-primary-50 text-primary-600 ring-4 ring-white">
                      <Icon className="h-3 w-3" />
                    </span>
                    <p className="text-sm font-medium leading-snug text-ink">{l(a.text)}</p>
                    <p className="mt-0.5 text-xs text-ink-subtle">{l(a.time)}</p>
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
        </section>
      </div>
    </div>
  );
}
