import { useEffect, useRef, useState, type FormEvent } from 'react';

import {
  ShieldCheck,
  Users,
  CalendarDays,
  Megaphone,
  Star,
  BarChart3,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Search,
} from 'lucide-react';

import { useLanguage } from '@/context/LanguageContext';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';

import {
  getAdminSnapshot,
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  deleteAdminReview,
  type AdminSnapshot,
  type Announcement,
  type AnnouncementInput,
} from '@/services/admin';

type AdminTab =
  | 'overview'
  | 'users'
  | 'meetups'
  | 'announcements'
  | 'reviews';

type ErrorKey =
  | 'loadError'
  | 'saveError'
  | 'deleteError'
  | 'validation';

const messages = {
  en: {
    subtitle: 'Manage the Skillo platform',
    overview: 'Overview',
    users: 'Users',
    meetups: 'Meetups',
    announcements: 'Announcements',
    reviews: 'Reviews',
    totalUsers: 'Student profiles',
    totalMeetups: 'Total meetups',
    totalReviews: 'Total reviews',
    totalAnnouncements: 'Total announcements',
    student: 'Student',
    admin: 'Administrator',
    search: 'Search records...',
    loading: 'Loading admin data...',
    empty: 'No records found.',
    unknown: 'Unknown user',
    cancelled: 'Cancelled',
    organizer: 'Organizer',
    newAnnouncement: 'New announcement',
    editAnnouncement: 'Edit announcement',
    published: 'Published',
    draft: 'Draft',
    publish: 'Publish to students',
    title: 'Title',
    body: 'Announcement text',
    translations: 'Enter the announcement in all three languages.',
    create: 'Create announcement',
    save: 'Save changes',
    edit: 'Edit',
    delete: 'Delete',
    removeReview: 'Remove review',
    confirmAnnouncement: 'Permanently delete this announcement?',
    confirmReview: 'Permanently remove this review?',
    loadError: 'Unable to load admin data.',
    saveError: 'Unable to save the announcement.',
    deleteError: 'Unable to delete this record.',
    validation: 'Complete all language fields with valid text.',
    retry: 'Try again',
    from: 'From',
    to: 'To',
  },

  ru: {
    subtitle: 'Управление платформой Skillo',
    overview: 'Обзор',
    users: 'Пользователи',
    meetups: 'Встречи',
    announcements: 'Объявления',
    reviews: 'Отзывы',
    totalUsers: 'Профили студентов',
    totalMeetups: 'Всего встреч',
    totalReviews: 'Всего отзывов',
    totalAnnouncements: 'Всего объявлений',
    student: 'Студент',
    admin: 'Администратор',
    search: 'Поиск записей...',
    loading: 'Загрузка данных...',
    empty: 'Записи не найдены.',
    unknown: 'Неизвестный пользователь',
    cancelled: 'Отменено',
    organizer: 'Организатор',
    newAnnouncement: 'Новое объявление',
    editAnnouncement: 'Редактирование объявления',
    published: 'Опубликовано',
    draft: 'Черновик',
    publish: 'Опубликовать для студентов',
    title: 'Заголовок',
    body: 'Текст объявления',
    translations: 'Введите объявление на всех трёх языках.',
    create: 'Создать объявление',
    save: 'Сохранить изменения',
    edit: 'Редактировать',
    delete: 'Удалить',
    removeReview: 'Удалить отзыв',
    confirmAnnouncement: 'Удалить объявление навсегда?',
    confirmReview: 'Удалить отзыв навсегда?',
    loadError: 'Не удалось загрузить данные.',
    saveError: 'Не удалось сохранить объявление.',
    deleteError: 'Не удалось удалить запись.',
    validation: 'Корректно заполните поля на всех языках.',
    retry: 'Повторить',
    from: 'От',
    to: 'Кому',
  },

  kk: {
    subtitle: 'Skillo платформасын басқару',
    overview: 'Шолу',
    users: 'Пайдаланушылар',
    meetups: 'Кездесулер',
    announcements: 'Хабарландырулар',
    reviews: 'Пікірлер',
    totalUsers: 'Студент профильдері',
    totalMeetups: 'Барлық кездесулер',
    totalReviews: 'Барлық пікірлер',
    totalAnnouncements: 'Барлық хабарландырулар',
    student: 'Студент',
    admin: 'Әкімші',
    search: 'Жазбаларды іздеу...',
    loading: 'Деректер жүктелуде...',
    empty: 'Жазбалар табылмады.',
    unknown: 'Белгісіз пайдаланушы',
    cancelled: 'Тоқтатылды',
    organizer: 'Ұйымдастырушы',
    newAnnouncement: 'Жаңа хабарландыру',
    editAnnouncement: 'Хабарландыруды өңдеу',
    published: 'Жарияланған',
    draft: 'Жоба',
    publish: 'Студенттерге жариялау',
    title: 'Тақырып',
    body: 'Хабарландыру мәтіні',
    translations: 'Хабарландыруды үш тілде енгізіңіз.',
    create: 'Хабарландыру құру',
    save: 'Өзгерістерді сақтау',
    edit: 'Өңдеу',
    delete: 'Жою',
    removeReview: 'Пікірді жою',
    confirmAnnouncement: 'Хабарландыруды біржола жою керек пе?',
    confirmReview: 'Пікірді біржола жою керек пе?',
    loadError: 'Деректерді жүктеу мүмкін болмады.',
    saveError: 'Хабарландыруды сақтау мүмкін болмады.',
    deleteError: 'Жазбаны жою мүмкін болмады.',
    validation: 'Барлық тілдердегі өрістерді дұрыс толтырыңыз.',
    retry: 'Қайталау',
    from: 'Кімнен',
    to: 'Кімге',
  },
};

const tabs = [
  { key: 'overview', icon: BarChart3 },
  { key: 'users', icon: Users },
  { key: 'meetups', icon: CalendarDays },
  { key: 'announcements', icon: Megaphone },
  { key: 'reviews', icon: Star },
] as const;

const languages = ['en', 'ru', 'kk'] as const;

const emptyForm: AnnouncementInput = {
  title_en: '',
  title_ru: '',
  title_kk: '',
  body_en: '',
  body_ru: '',
  body_kk: '',
  is_published: false,
};

export function AdminPage() {
  const { t, l, language } = useLanguage();
  const copy = messages[language] ?? messages.en;

  const [tab, setTab] = useState<AdminTab>('overview');

  const [snapshot, setSnapshot] =
    useState<AdminSnapshot | null>(null);

  const [announcements, setAnnouncements] =
    useState<Announcement[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const [error, setError] = useState<ErrorKey | null>(null);
  const [formError, setFormError] =
    useState<ErrorKey | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] =
    useState<AnnouncementInput>(emptyForm);

  const [reloadKey, setReloadKey] = useState(0);

  const busyRef = useRef(false);

  // Load real admin data

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(null);

    Promise.all([
      getAdminSnapshot(),
      getAnnouncements(),
    ])
      .then(([data, announcementData]) => {
        if (!active) return;

        setSnapshot(data);
        setAnnouncements(announcementData);
      })
      .catch((error) => {
        console.error('Admin loading error:', error);

        if (active) {
          setSnapshot(null);
          setAnnouncements([]);
          setError('loadError');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const locale =
    language === 'ru'
      ? 'ru-RU'
      : language === 'kk'
        ? 'kk-KZ'
        : 'en-GB';

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));

  const matches = (...values: (string | null | undefined)[]) => {
    const query = search.trim().toLowerCase();

    return (
      !query ||
      values.some((value) =>
        value?.toLowerCase().includes(query)
      )
    );
  };

  const users = (snapshot?.users ?? []).filter((user) =>
    matches(
      user.full_name,
      user.university,
      user.degree,
      user.role,
      copy[user.role]
    )
  );

  const meetups = (snapshot?.meetups ?? []).filter((meetup) =>
    matches(
      meetup.title,
      meetup.category,
      meetup.organizer_name
    )
  );

  const reviews = (snapshot?.reviews ?? []).filter((review) =>
    matches(
      review.comment,
      review.reviewer_name,
      review.reviewee_name
    )
  );

  const filteredAnnouncements = announcements.filter(
    (announcement) =>
      matches(
        announcement.title_en,
        announcement.title_ru,
        announcement.title_kk,
        announcement.body_en,
        announcement.body_ru,
        announcement.body_kk
      )
  );

  // Create announcement modal

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setFormError(null);
    setShowForm(true);
  };

  // Edit announcement modal

  const openEdit = (announcement: Announcement) => {
    setEditingId(announcement.id);

    setForm({
      title_en: announcement.title_en,
      title_ru: announcement.title_ru,
      title_kk: announcement.title_kk,
      body_en: announcement.body_en,
      body_ru: announcement.body_ru,
      body_kk: announcement.body_kk,
      is_published: announcement.is_published,
    });

    setFormError(null);
    setShowForm(true);
  };

  const closeForm = () => {
    if (!saving) setShowForm(false);
  };

  // Create or update an announcement

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (busyRef.current) return;

    const input: AnnouncementInput = {
      title_en: form.title_en.trim(),
      title_ru: form.title_ru.trim(),
      title_kk: form.title_kk.trim(),
      body_en: form.body_en.trim(),
      body_ru: form.body_ru.trim(),
      body_kk: form.body_kk.trim(),
      is_published: form.is_published,
    };

    const valid = languages.every((lang) => {
      const title = input[`title_${lang}`];
      const body = input[`body_${lang}`];

      return (
        title.length >= 1 &&
        title.length <= 120 &&
        body.length >= 1 &&
        body.length <= 1000
      );
    });

    if (!valid) {
      setFormError('validation');
      return;
    }

    busyRef.current = true;
    setSaving(true);
    setFormError(null);

    try {
      if (editingId) {
        await updateAnnouncement(editingId, input);
      } else {
        await createAnnouncement(input);
      }

      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });
      setSearch('');
      setTab('announcements');
      setReloadKey((prev) => prev + 1);

    } catch (error) {
      console.error('Announcement save error:', error);

      setFormError('saveError');

    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  };

  // Delete protected records

  const handleDelete = async (
    type: 'announcement' | 'review',
    id: string
  ) => {
    if (busyRef.current) return;

    const confirmation =
      type === 'announcement'
        ? copy.confirmAnnouncement
        : copy.confirmReview;

    if (!window.confirm(confirmation)) return;

    busyRef.current = true;
    setSaving(true);
    setError(null);

    try {
      if (type === 'announcement') {
        await deleteAnnouncement(id);
      } else {
        await deleteAdminReview(id);
      }

      setReloadKey((prev) => prev + 1);

    } catch (error) {
      console.error('Admin delete error:', error);

      setError('deleteError');

    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  };

  const emptyState = (
    <div className="card p-8 text-center text-sm text-ink-muted">
      {copy.empty}
    </div>
  );

  return (
    <div>

      <PageHeader
        icon={ShieldCheck}
        title={t('admin.title')}
        subtitle={copy.subtitle}
      />

      {/* Navigation tabs */}

      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">

        {tabs.map(({ key, icon: Icon }) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => {
              setTab(key);
              setSearch('');
            }}
            className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              tab === key
                ? 'bg-primary-600 text-white shadow-soft'
                : 'bg-white text-ink-muted hover:bg-primary-50'
            }`}
          >

            <Icon className="h-4 w-4" />

            {copy[key]}

          </button>
        ))}

      </div>

      {error && (
        <div role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">
          {copy[error]}

          {error === 'loadError' && (
            <button
              type="button"
              onClick={() => setReloadKey((prev) => prev + 1)}
              className="ml-2 font-bold underline"
            >
              {copy.retry}
            </button>
          )}
        </div>
      )}

      {loading ? (

        <div className="card flex items-center justify-center gap-3 p-12 text-ink-muted">

          <Loader2 className="h-5 w-5 animate-spin text-primary-600" />

          {copy.loading}

        </div>

      ) : snapshot && (

        <>

          {/* Search */}

          {tab !== 'overview' && (
            <div className="relative mb-5">

              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={copy.search}
                aria-label={copy.search}
                className="input pl-10"
              />

            </div>
          )}

          {/* Overview */}

          {tab === 'overview' && (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">

              {[
                {
                  icon: Users,
                  label: copy.totalUsers,
                  value: snapshot.counts.users,
                },
                {
                  icon: CalendarDays,
                  label: copy.totalMeetups,
                  value: snapshot.counts.meetups,
                },
                {
                  icon: Star,
                  label: copy.totalReviews,
                  value: snapshot.counts.reviews,
                },
                {
                  icon: Megaphone,
                  label: copy.totalAnnouncements,
                  value: snapshot.counts.announcements,
                },
              ].map(({ icon: Icon, label, value }) => (

                <div key={label} className="card p-5">

                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-50 text-primary-600">
                    <Icon className="h-6 w-6" />
                  </span>

                  <p className="mt-4 text-3xl font-extrabold text-ink">
                    {value}
                  </p>

                  <p className="mt-1 text-sm text-ink-muted">
                    {label}
                  </p>

                </div>

              ))}

            </div>
          )}

          {/* Users */}

          {tab === 'users' && (

            <section>

              <h2 className="mb-3 font-bold text-ink">
                {copy.users} ({snapshot.counts.users})
              </h2>

              {users.length === 0 ? emptyState : (

                <div className="card divide-y divide-gray-100 p-2">

                  {users.map((user) => (

                    <div
                      key={user.id}
                      className="flex items-center gap-3 px-3 py-4"
                    >

                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-50 font-bold text-primary-600">
                        {user.full_name?.charAt(0).toUpperCase() || '?'}
                      </span>

                      <div className="min-w-0 flex-1">

                        <p className="break-words font-bold text-ink">
                          {user.full_name || copy.unknown}
                        </p>

                        <p className="mt-1 text-xs text-ink-muted">
                          {[user.university, user.degree]
                            .filter(Boolean)
                            .map((value) => l(value!))
                            .join(' · ') || '—'}
                        </p>

                      </div>

                      <span className={`chip ${
                        user.role === 'admin'
                          ? 'bg-primary-50 text-primary-700'
                          : 'bg-surface text-ink-muted'
                      }`}>

                        {copy[user.role]}

                      </span>

                    </div>

                  ))}

                </div>

              )}

            </section>

          )}

          {/* Meetups */}

          {tab === 'meetups' && (

            <section>

              <h2 className="mb-3 font-bold text-ink">
                {copy.meetups} ({snapshot.counts.meetups})
              </h2>

              {meetups.length === 0 ? emptyState : (

                <div className="card divide-y divide-gray-100 p-2">

                  {meetups.map((meetup) => (

                    <div
                      key={meetup.id}
                      className="flex items-start gap-3 px-3 py-4"
                    >

                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600">
                        <CalendarDays className="h-5 w-5" />
                      </span>

                      <div className="min-w-0 flex-1">

                        <p className="break-words font-bold text-ink">
                          {meetup.title}
                        </p>

                        <p className="mt-1 text-sm text-ink-muted">
                          {l(meetup.category)} · {formatDate(meetup.starts_at)}
                        </p>

                        <p className="mt-1 text-xs text-ink-subtle">
                          {copy.organizer}: {meetup.organizer_name ?? copy.unknown}
                        </p>

                      </div>

                      {meetup.cancelled_at && (
                        <span className="chip bg-red-50 text-red-600">
                          {copy.cancelled}
                        </span>
                      )}

                    </div>

                  ))}

                </div>

              )}

            </section>

          )}

          {/* Announcements */}

          {tab === 'announcements' && (

            <section>

              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

                <h2 className="font-bold text-ink">
                  {copy.announcements} ({snapshot.counts.announcements})
                </h2>

                <Button onClick={openCreate} disabled={saving}>
                  <Plus className="h-4 w-4" />
                  {copy.newAnnouncement}
                </Button>

              </div>

              {filteredAnnouncements.length === 0 ? emptyState : (

                <div className="grid gap-4 md:grid-cols-2">

                  {filteredAnnouncements.map((announcement) => (

                    <div key={announcement.id} className="card p-5">

                      <div className="flex items-start justify-between gap-3">

                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600">
                          <Megaphone className="h-5 w-5" />
                        </span>

                        <span className={`chip ${
                          announcement.is_published
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-gray-100 text-ink-muted'
                        }`}>
                          {announcement.is_published
                            ? copy.published
                            : copy.draft}
                        </span>

                      </div>

                      <h3 className="mt-4 break-words font-bold text-ink">
                        {announcement[`title_${language}`]}
                      </h3>

                      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-muted">
                        {announcement[`body_${language}`]}
                      </p>

                      <p className="mt-3 text-xs text-ink-subtle">
                        {formatDate(announcement.updated_at)}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4">

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(announcement)}
                          disabled={saving}
                        >
                          <Pencil className="h-4 w-4" />
                          {copy.edit}
                        </Button>

                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            handleDelete(
                              'announcement',
                              announcement.id
                            )
                          }
                          disabled={saving}
                        >
                          <Trash2 className="h-4 w-4" />
                          {copy.delete}
                        </Button>

                      </div>

                    </div>

                  ))}

                </div>

              )}

            </section>

          )}

          {/* Reviews moderation */}

          {tab === 'reviews' && (

            <section>

              <h2 className="mb-3 font-bold text-ink">
                {copy.reviews} ({snapshot.counts.reviews})
              </h2>

              {reviews.length === 0 ? emptyState : (

                <div className="grid gap-4 md:grid-cols-2">

                  {reviews.map((review) => (

                    <div key={review.id} className="card p-5">

                      <div className="flex items-start justify-between gap-3">

                        <div>

                          <p className="font-semibold text-ink">
                            {copy.from}: {review.reviewer_name ?? copy.unknown}
                          </p>

                          <p className="mt-1 text-sm text-ink-muted">
                            {copy.to}: {review.reviewee_name ?? copy.unknown}
                          </p>

                        </div>

                        <span className="chip bg-amber-50 text-amber-600">
                          <Star className="h-4 w-4 fill-amber-400" />
                          {review.rating}/5
                        </span>

                      </div>

                      <p className="mt-4 whitespace-pre-wrap break-words text-sm text-ink-muted">
                        {review.comment}
                      </p>

                      <p className="mt-3 text-xs text-ink-subtle">
                        {formatDate(review.created_at)}
                      </p>

                      <div className="mt-4 border-t border-gray-100 pt-4">

                        <Button
                          size="sm"
                          variant="danger"
                          disabled={saving}
                          onClick={() =>
                            handleDelete('review', review.id)
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                          {copy.removeReview}
                        </Button>

                      </div>

                    </div>

                  ))}

                </div>

              )}

            </section>

          )}

        </>

      )}

      {/* Create / update announcement modal */}

      <Modal
        open={showForm}
        onClose={closeForm}
        title={
          editingId
            ? copy.editAnnouncement
            : copy.newAnnouncement
        }
      >

        <form onSubmit={handleSubmit} className="space-y-4">

          <p className="text-sm text-ink-muted">
            {copy.translations}
          </p>

          <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">

            {languages.map((lang) => (

              <div
                key={lang}
                className="space-y-3 rounded-xl border border-gray-200 p-4"
              >

                <span className="chip bg-primary-50 font-bold text-primary-700">
                  {lang.toUpperCase()}
                </span>

                <div>

                  <label
                    className="label"
                    htmlFor={`announcement-title-${lang}`}
                  >
                    {copy.title} ({lang.toUpperCase()})
                  </label>

                  <input
                    id={`announcement-title-${lang}`}
                    className="input"
                    required
                    maxLength={120}
                    disabled={saving}
                    value={form[`title_${lang}`]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        [`title_${lang}`]: e.target.value,
                      }))
                    }
                  />

                </div>

                <div>

                  <label
                    className="label"
                    htmlFor={`announcement-body-${lang}`}
                  >
                    {copy.body} ({lang.toUpperCase()})
                  </label>

                  <textarea
                    id={`announcement-body-${lang}`}
                    className="input min-h-20"
                    required
                    maxLength={1000}
                    disabled={saving}
                    value={form[`body_${lang}`]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        [`body_${lang}`]: e.target.value,
                      }))
                    }
                  />

                </div>

              </div>

            ))}

          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-primary-50 p-4 text-sm font-semibold text-primary-700">

            <input
              type="checkbox"
              checked={form.is_published}
              disabled={saving}
              className="h-4 w-4 accent-primary-600"
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  is_published: e.target.checked,
                }))
              }
            />

            {copy.publish}

          </label>

          {formError && (

            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {copy[formError]}
            </p>

          )}

          <div className="flex gap-2">

            <Button
              type="submit"
              className="flex-1"
              disabled={saving}
            >

              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                editingId ? copy.save : copy.create
              )}

            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={closeForm}
              disabled={saving}
            >
              {t('common.cancel')}
            </Button>

          </div>

        </form>

      </Modal>

    </div>
  );
}