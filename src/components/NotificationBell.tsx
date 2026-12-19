import { useNavigate } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { useEffect, useRef, useState } from 'react';
import { Bell, HeartHandshake, CalendarDays, MessageCircle, Award, Sparkles } from 'lucide-react';
import { mockNotifications } from '@/data/social';
import { useLanguage } from '@/context/LanguageContext';

const typeIcon = {
  'friend-request': HeartHandshake,
  meetup: CalendarDays,
  message: MessageCircle,
  achievement: Award,
  match: Sparkles,
};

const typeColor = {
  'friend-request': 'bg-rose-50 text-rose-600',
  meetup: 'bg-emerald-50 text-emerald-600',
  message: 'bg-sky-50 text-sky-600',
  achievement: 'bg-amber-50 text-amber-600',
  match: 'bg-primary-50 text-primary-600',
};

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const ref = useRef<HTMLDivElement>(null);
  const { t, l, language } = useLanguage();
  const { friendships, meetupState, messaging } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const incoming = friendships.status === 'ready' ? friendships.relationships
    .filter(row => row.status === 'pending' && row.direction === 'incoming'
      && !messaging.chats.some(chat => chat.peer.id === row.peer.id && chat.mode === 'incoming' && chat.hasMessages))
    .map(row => ({
      id: row.id, type: 'friend-request' as const, read: readIds.includes(row.id),
      text: t('friends.incomingNotice').replace('{name}', row.peer.name),
      time: new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(new Date(row.createdAt)),
    })) : [];
  const meetupNotices = meetupState.notices.map(notice => ({
    id: notice.id, type: 'meetup' as const, read: !!notice.read_at,
    text: t(notice.kind === 'cancelled' ? 'meetups.noticeCancelled' : 'meetups.noticeUpdated').replace('{title}', notice.meetup_title),
    time: new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(notice.created_at)),
  }));
  const messageNotices = messaging.chats.filter(chat => chat.unread > 0).map(chat => ({
    id: chat.id, type: 'message' as const, read: false,
    text: t('messages.notice').replace('{name}', chat.peer.name).replace('{count}', String(chat.unread)),
    time: new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(chat.lastAt)),
  }));
  const notifications = [
    ...messageNotices,
    ...meetupNotices,
    ...incoming,
    ...mockNotifications.filter(n => n.type !== 'friend-request' && n.type !== 'meetup' && n.type !== 'message').map(n => ({
      ...n, text: l(n.text), time: l(n.time), read: n.read || readIds.includes(n.id),
    })),
  ];
  const unread = messaging.unread + notifications.filter(n => n.type !== 'message' && !n.read).length;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative grid h-10 w-10 cursor-pointer place-items-center rounded-xl text-ink-muted transition hover:bg-gray-100 hover:text-ink"
        aria-label={l("Notifications")}
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-error px-1 text-[10px] font-bold text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-lift">
          <div className="border-b border-gray-100 px-4 py-3">
            <p className="text-sm font-bold text-ink">{l("Notifications")}</p>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {meetupState.noticesFailed && <p role="alert" className="p-3 text-xs text-error">{t('meetups.noticeFailed')}</p>}
            {notifications.map((n) => {
              const Icon = typeIcon[n.type];
              return (
                <button
                  key={n.id}
                  onClick={() => {
                    setReadIds(prev => [...prev, n.id]);
                    if (n.type === 'message') {
                      setOpen(false);
                      navigate('/messages?chat=' + n.id);
                    }
                    if (n.type === 'meetup') {
                      const notice = meetupState.notices.find(item => item.id === n.id);
                      if (notice) {
                        void meetupState.readNotice(notice.id);
                        setOpen(false);
                        navigate(`/meetups?meetup=${notice.meetup_id}`);
                      }
                    }
                    if (n.type === 'friend-request') {
                      setOpen(false);
                      navigate('/friends');
                    }
                  }}
                  className={`flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition hover:bg-primary-50/60 ${!n.read ? 'bg-primary-50/40' : ''}`}
                >
                  <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${typeColor[n.type]}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium leading-snug text-ink">{n.text}</span>
                    <span className="mt-0.5 block text-xs text-ink-subtle">{n.time}</span>
                  </span>
                  {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary-500" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {/* t('nav.achievements') kept for i18n continuity in dropdowns */}
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  );
}
