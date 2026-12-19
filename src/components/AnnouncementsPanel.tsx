
import { useEffect, useState } from 'react';
import { Megaphone, Loader2, CalendarDays } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { getAnnouncements } from '@/services/admin';

type AnnouncementList = Awaited<
  ReturnType<typeof getAnnouncements>
>;

const messages = {
  en: {
    title: 'Announcements',
    subtitle: 'Latest updates from the Skillo team',
    loading: 'Loading announcements...',
    error: 'Unable to load announcements.',
    retry: 'Try again',
  },
  ru: {
    title: 'Объявления',
    subtitle: 'Последние новости от команды Skillo',
    loading: 'Загрузка объявлений...',
    error: 'Не удалось загрузить объявления.',
    retry: 'Повторить',
  },
  kk: {
    title: 'Хабарландырулар',
    subtitle: 'Skillo командасының соңғы жаңалықтары',
    loading: 'Хабарландырулар жүктелуде...',
    error: 'Хабарландыруларды жүктеу мүмкін болмады.',
    retry: 'Қайталау',
  },
};

const locales = {
  en: 'en-GB',
  ru: 'ru-RU',
  kk: 'kk-KZ',
};

export function AnnouncementsPanel() {
  const { user } = useApp();
  const { language } = useLanguage();

  const copy = messages[language] ?? messages.en;

  const [announcements, setAnnouncements] =
    useState<AnnouncementList>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedUserId, setLoadedUserId] = useState('');

  useEffect(() => {
    let active = true;
    let requestId = 0;

    async function loadAnnouncements() {
      const currentRequest = ++requestId;

      setLoading(true);
      setError(false);

      try {
        const data = await getAnnouncements(true);

        if (active && currentRequest === requestId) {
          setAnnouncements(data);
          setLoadedUserId(user.id);
        }
      } catch {
        if (active && currentRequest === requestId) {
          setAnnouncements([]);
          setError(true);
        }
      } finally {
        if (active && currentRequest === requestId) {
          setLoading(false);
        }
      }
    }

    void loadAnnouncements();

    const onFocus = () => {
      void loadAnnouncements();
    };

    window.addEventListener('focus', onFocus);

    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
    };
  }, [user.id, reloadKey]);

  if (loading) {
    return (
      <div
        role="status"
        className="card mb-8 flex items-center gap-3 p-5 text-sm text-ink-muted"
      >
        <Loader2 className="h-5 w-5 animate-spin text-primary-600" />
        {copy.loading}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="card mb-8 flex items-center justify-between gap-3 p-5"
      >
        <p className="text-sm text-error">
          {copy.error}
        </p>

        <button
          onClick={() => setReloadKey((prev) => prev + 1)}
          className="text-sm font-semibold text-primary-600"
        >
          {copy.retry}
        </button>
      </div>
    );
  }

  if (loadedUserId !== user.id || announcements.length === 0) {
    return null;
  }

  return (
    <section className="mb-8">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary-50 text-primary-600">
          <Megaphone className="h-5 w-5" />
        </span>

        <div>
          <h2 className="font-bold text-ink">
            {copy.title}
          </h2>

          <p className="text-xs text-ink-muted">
            {copy.subtitle}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {announcements.map((announcement) => {
          const title =
            language === 'ru'
              ? announcement.title_ru
              : language === 'kk'
                ? announcement.title_kk
                : announcement.title_en;

          const body =
            language === 'ru'
              ? announcement.body_ru
              : language === 'kk'
                ? announcement.body_kk
                : announcement.body_en;

          return (
            <article
              key={announcement.id}
              className="card border-l-4 border-l-primary-500 p-5"
            >
              <div className="flex items-start gap-3">
                <Megaphone className="mt-1 h-5 w-5 shrink-0 text-primary-600" />

                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-bold text-ink">
                    {title}
                  </h3>

                  <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-muted">
                    {body}
                  </p>

                  <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-subtle">
                    <CalendarDays className="h-3.5 w-3.5" />

                    {new Date(
                      announcement.created_at
                    ).toLocaleDateString(
                      locales[language],
                      {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      }
                    )}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
