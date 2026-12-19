import { useEffect, useRef, useState } from 'react';

import {
  Bell,
  HeartHandshake,
  CalendarDays,
  MessageCircle,
  Award,
  Star,
  CheckCheck,
  Loader2,
  type LucideIcon,
} from 'lucide-react';

import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';

import {
  getNotificationFeed,
  markNotificationRead,
  markAllNotificationsRead,
  type NotificationItem,
  type NotificationKind,
  type NotificationFeed,
} from '@/services/notifications';

const typeIcon: Record<NotificationKind, LucideIcon> = {
  'friend-request': HeartHandshake,
  'friend-accepted': HeartHandshake,
  'meetup-updated': CalendarDays,
  'meetup-cancelled': CalendarDays,
  message: MessageCircle,
  achievement: Award,
  review: Star,
};

const typeColor: Record<NotificationKind, string> = {
  'friend-request': 'bg-rose-50 text-rose-600',
  'friend-accepted': 'bg-emerald-50 text-emerald-600',
  'meetup-updated': 'bg-primary-50 text-primary-600',
  'meetup-cancelled': 'bg-red-50 text-red-600',
  message: 'bg-sky-50 text-sky-600',
  achievement: 'bg-amber-50 text-amber-600',
  review: 'bg-amber-50 text-amber-600',
};

const messages = {

  en: {
    title: 'Notifications',
    markAll: 'Mark all as read',
    empty: 'No notifications yet',
    loading: 'Loading notifications...',
    loadError: 'Unable to load notifications.',
    markError: 'Unable to mark notifications as read.',
    retry: 'Try again',

    events: {
      'friend-request': 'You received a new friend request.',
      'friend-accepted': 'Your friend request was accepted.',
      'meetup-updated': 'Meetup details were updated',
      'meetup-cancelled': 'A meetup was cancelled',
      message: 'You received a new message.',
      achievement: 'You earned a new achievement',
      review: 'You received a new review.',
    },

    badges: {
      first_step: 'First Step',
      goal_getter: 'Goal Getter',
      lifelong_learner: 'Lifelong Learner',
    },
  },

  ru: {
    title: 'Уведомления',
    markAll: 'Прочитать все',
    empty: 'Пока нет уведомлений',
    loading: 'Загрузка уведомлений...',
    loadError: 'Не удалось загрузить уведомления.',
    markError: 'Не удалось отметить уведомления как прочитанные.',
    retry: 'Повторить',

    events: {
      'friend-request': 'Вы получили новую заявку в друзья.',
      'friend-accepted': 'Ваша заявка в друзья принята.',
      'meetup-updated': 'Информация о встрече обновлена',
      'meetup-cancelled': 'Встреча отменена',
      message: 'Вы получили новое сообщение.',
      achievement: 'Вы получили новое достижение',
      review: 'Вы получили новый отзыв.',
    },

    badges: {
      first_step: 'Первый шаг',
      goal_getter: 'Целеустремлённость',
      lifelong_learner: 'Вечный ученик',
    },
  },

  kk: {
    title: 'Хабарландырулар',
    markAll: 'Барлығын оқылған деп белгілеу',
    empty: 'Әзірге хабарландырулар жоқ',
    loading: 'Хабарландырулар жүктелуде...',
    loadError: 'Хабарландыруларды жүктеу мүмкін болмады.',
    markError: 'Хабарландыруларды оқылған деп белгілеу мүмкін болмады.',
    retry: 'Қайталау',

    events: {
      'friend-request': 'Сіз жаңа достық сұранысын алдыңыз.',
      'friend-accepted': 'Достық сұранысыңыз қабылданды.',
      'meetup-updated': 'Кездесу ақпараты жаңартылды',
      'meetup-cancelled': 'Кездесу тоқтатылды',
      message: 'Сіз жаңа хабарлама алдыңыз.',
      achievement: 'Сіз жаңа жетістікке ие болдыңыз',
      review: 'Сіз жаңа пікір алдыңыз.',
    },

    badges: {
      first_step: 'Алғашқы қадам',
      goal_getter: 'Мақсатқа жетуші',
      lifelong_learner: 'Үздіксіз білім алушы',
    },
  },
};

export function NotificationBell() {

  const { user } = useApp();
  const { language } = useLanguage();

  const copy = messages[language] ?? messages.en;

  const userId = user.id;

  const [open, setOpen] = useState(false);

  const [result, setResult] =
    useState<{
      owner: string;
      feed: NotificationFeed;
    } | null>(null);

  const [busy, setBusy] = useState(false);

  const [error, setError] =
    useState<'loadError' | 'markError' | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  const ref = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);

  const feed =
    result?.owner === userId
      ? result.feed
      : null;

  const notifications = feed?.items ?? [];
  const unread = feed?.unread ?? 0;

  // Close dropdown when clicking outside

  useEffect(() => {

    const onClick = (e: MouseEvent) => {
      if (
        ref.current &&
        !ref.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKeyDown);
    };

  }, []);

  // Automatically refresh notifications every 15 seconds

  useEffect(() => {

    if (!userId) return;

    let active = true;
    let inFlight = false;

    const load = async () => {

      if (inFlight) return;

      inFlight = true;

      try {

        const data = await getNotificationFeed(userId);

        if (active) {
          setResult({
            owner: userId,
            feed: data,
          });

          setError((prev) =>
            prev === 'loadError' ? null : prev
          );
        }

      } catch (error) {

        console.error('Notifications loading error:', error);

        if (active) setError('loadError');

      } finally {

        inFlight = false;

      }
    };

    void load();

    const timer = window.setInterval(() => {
      void load();
    }, 15000);

    const onFocus = () => {
      void load();
    };

    window.addEventListener('focus', onFocus);

    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };

  }, [userId, reloadKey]);

  const handleMarkRead = async (
    notification: NotificationItem
  ) => {

    if (busyRef.current || notification.readAt) return;

    busyRef.current = true;
    setBusy(true);
    setError(null);

    try {

      await markNotificationRead(notification, userId);

    } catch (error) {

      console.error('Notification read error:', error);
      setError('markError');

    } finally {

      busyRef.current = false;
      setBusy(false);
      setReloadKey((prev) => prev + 1);

    }
  };

  const handleMarkAll = async () => {

    if (busyRef.current || unread === 0) return;

    busyRef.current = true;
    setBusy(true);
    setError(null);

    try {

      await markAllNotificationsRead(userId);

    } catch (error) {

      console.error('Mark all notifications error:', error);
      setError('markError');

    } finally {

      busyRef.current = false;
      setBusy(false);
      setReloadKey((prev) => prev + 1);

    }
  };

  const getText = (
    notification: NotificationItem
  ) => {

    const text = copy.events[notification.kind];

    if (notification.kind === 'achievement') {

      const badgeNames: Record<string, string> =
        copy.badges;

      const name = badgeNames[notification.entityId];

      return name ? `${text}: ${name}` : text;
    }

    if (
      notification.kind === 'meetup-updated' ||
      notification.kind === 'meetup-cancelled'
    ) {

      return notification.meetupTitle
        ? `${text}: ${notification.meetupTitle}`
        : text;
    }

    return text;
  };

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
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));
  };

  return (

    <div ref={ref} className="relative">

      {/* Bell button */}

      <button
        type="button"
        onClick={() => {
          setOpen(!open);

          if (!open) {
            setReloadKey((prev) => prev + 1);
          }
        }}
        className="relative grid h-10 w-10 cursor-pointer place-items-center rounded-xl text-ink-muted transition hover:bg-gray-100 hover:text-ink"
        aria-label={copy.title}
        aria-expanded={open}
      >

        <Bell className="h-5 w-5" />

        {unread > 0 && (
          <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-error px-1 text-[10px] font-bold text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}

      </button>

      {open && (

        <div className="absolute right-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-lift">

          {/* Header */}

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">

            <p className="text-sm font-bold text-ink">
              {copy.title}
            </p>

            {unread > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                disabled={busy}
                className="flex items-center gap-1 text-xs font-semibold text-primary-600 hover:underline disabled:opacity-50"
              >

                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCheck className="h-3.5 w-3.5" />
                )}

                {copy.markAll}

              </button>
            )}

          </div>

          {/* Error */}

          {error && (
            <div role="alert" className="bg-red-50 px-4 py-3 text-xs text-red-600">
              {copy[error]}

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setReloadKey((prev) => prev + 1);
                }}
                className="ml-2 font-semibold underline"
              >
                {copy.retry}
              </button>

            </div>
          )}

          {/* Notifications list */}

          <div className="max-h-80 overflow-y-auto">

            {!feed && !error ? (

              <div className="flex items-center justify-center gap-2 p-6 text-sm text-ink-muted">
                <Loader2 className="h-4 w-4 animate-spin text-primary-600" />
                {copy.loading}
              </div>

            ) : notifications.length === 0 && feed ? (

              <div className="flex flex-col items-center gap-2 p-8 text-center">

                <Bell className="h-8 w-8 text-ink-subtle" />

                <p className="text-sm text-ink-muted">
                  {copy.empty}
                </p>

              </div>

            ) : (

              notifications.map((notification) => {

                const Icon = typeIcon[notification.kind];
                const read = notification.readAt !== null;

                return (

                  <button
                    key={`${notification.source}-${notification.id}`}
                    type="button"
                    disabled={busy || read}
                    onClick={() =>
                      handleMarkRead(notification)
                    }
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition ${
                      !read
                        ? 'cursor-pointer bg-primary-50/40 hover:bg-primary-50'
                        : 'cursor-default'
                    }`}
                  >

                    <span
                      className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                        typeColor[notification.kind]
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>

                    <span className="min-w-0 flex-1">

                      <span className="block break-words text-sm font-medium leading-snug text-ink">
                        {getText(notification)}
                      </span>

                      <span className="mt-1 block text-xs text-ink-subtle">
                        {formatDate(notification.createdAt)}
                      </span>

                    </span>

                    {!read && (
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary-500" />
                    )}

                  </button>
                );
              })
            )}

          </div>

        </div>
      )}

    </div>
  );
}