
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  Star,
  Pencil,
  Trash2,
  Loader2,
} from 'lucide-react';

import { useLanguage } from '@/context/LanguageContext';
import { Button } from '@/components/Button';

import {
  createReview,
  updateReview,
  deleteReview,
} from '@/services/reviews';

import {
  getPeerReviewOverview,
  type PeerReviewOverview,
} from '@/services/peerReviews';

const messages = {
  en: {
    title: 'Reviews & Reputation',
    reviews: 'Reviews',
    noRating: 'No rating yet',
    write: 'Leave a review',
    edit: 'Edit review',
    delete: 'Delete',
    yourReview: 'Your review',
    rating: 'Your rating',
    comment: 'Comment',
    placeholder: 'Share your experience...',
    submit: 'Submit review',
    save: 'Save changes',
    eligibility: 'You can review confirmed friends or students from shared completed meetups.',
    visibility: 'Your review is visible to signed-in students.',
    loading: 'Loading rating...',
    loadError: 'Unable to load the rating.',
    saveError: 'Unable to save your review.',
    deleteError: 'Unable to delete the review.',
    validation: 'Choose a rating and enter a comment.',
    duplicate: 'You have already reviewed this student. Reload the rating.',
    notAllowed: 'You are not eligible to review this student.',
    confirmDelete: 'Are you sure you want to delete your review?',
    retry: 'Try again',
  },

  ru: {
    title: 'Отзывы и репутация',
    reviews: 'Отзывы',
    noRating: 'Пока нет рейтинга',
    write: 'Оставить отзыв',
    edit: 'Редактировать отзыв',
    delete: 'Удалить',
    yourReview: 'Ваш отзыв',
    rating: 'Ваша оценка',
    comment: 'Комментарий',
    placeholder: 'Поделитесь своим опытом...',
    submit: 'Отправить отзыв',
    save: 'Сохранить изменения',
    eligibility: 'Можно оставлять отзывы друзьям или участникам общих завершённых встреч.',
    visibility: 'Ваш отзыв виден авторизованным студентам.',
    loading: 'Загрузка рейтинга...',
    loadError: 'Не удалось загрузить рейтинг.',
    saveError: 'Не удалось сохранить отзыв.',
    deleteError: 'Не удалось удалить отзыв.',
    validation: 'Поставьте оценку и напишите комментарий.',
    duplicate: 'Вы уже оставили отзыв этому студенту. Обновите рейтинг.',
    notAllowed: 'Вы не можете оставить отзыв этому студенту.',
    confirmDelete: 'Вы уверены, что хотите удалить свой отзыв?',
    retry: 'Повторить',
  },

  kk: {
    title: 'Пікірлер және бедел',
    reviews: 'Пікірлер',
    noRating: 'Әзірге рейтинг жоқ',
    write: 'Пікір қалдыру',
    edit: 'Пікірді өңдеу',
    delete: 'Жою',
    yourReview: 'Сіздің пікіріңіз',
    rating: 'Сіздің бағаңыз',
    comment: 'Пікір',
    placeholder: 'Өз тәжірибеңізбен бөлісіңіз...',
    submit: 'Пікір жіберу',
    save: 'Өзгерістерді сақтау',
    eligibility: 'Достарыңызға немесе ортақ аяқталған кездесулердің қатысушыларына пікір қалдыра аласыз.',
    visibility: 'Пікіріңіз жүйеге кірген студенттерге көрінеді.',
    loading: 'Рейтинг жүктелуде...',
    loadError: 'Рейтингті жүктеу мүмкін болмады.',
    saveError: 'Пікірді сақтау мүмкін болмады.',
    deleteError: 'Пікірді жою мүмкін болмады.',
    validation: 'Баға беріп, пікір жазыңыз.',
    duplicate: 'Сіз бұл студентке пікір қалдырғансыз. Рейтингті жаңартыңыз.',
    notAllowed: 'Бұл студентке пікір қалдыра алмайсыз.',
    confirmDelete: 'Өз пікіріңізді жойғыңыз келе ме?',
    retry: 'Қайталау',
  },
};

type ErrorKey =
  | 'loadError'
  | 'saveError'
  | 'deleteError'
  | 'validation'
  | 'duplicate'
  | 'notAllowed';

const stars = [1, 2, 3, 4, 5];

export function PeerReviewsPanel({
  viewerId,
  peerId,
  isFriend,
}: {
  viewerId: string;
  peerId: string;
  isFriend: boolean;
}) {

  const { t, language } = useLanguage();
  const copy = messages[language] ?? messages.en;

  const commentId = useId();

  const [data, setData] =
    useState<PeerReviewOverview | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const [error, setError] =
    useState<ErrorKey | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  const busyRef = useRef(false);

  const ownReview = data?.ownReview ?? null;

  const canWrite =
    viewerId !== peerId &&
    Boolean(data?.canReview || ownReview);

  const locale =
    language === 'ru'
      ? 'ru-RU'
      : language === 'kk'
        ? 'kk-KZ'
        : 'en-GB';

  // Load profile rating and existing review.
  // Reload eligibility when friendship status changes.

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(null);
    setData(null);

    getPeerReviewOverview(viewerId, peerId)
      .then((result) => {
        if (active) {
          setData(result);
        }
      })
      .catch((err) => {
        console.error('Peer rating loading error:', err);

        if (active) {
          setError('loadError');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };

  }, [viewerId, peerId, isFriend, reloadKey]);

  const openForm = () => {
    if (!canWrite) return;

    setRating(ownReview?.rating ?? 0);
    setComment(ownReview?.comment ?? '');
    setError(null);
    setShowForm(true);
  };

  // Create or update your own review.

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (busyRef.current || !canWrite) return;

    if (
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5 ||
      !comment.trim() ||
      comment.trim().length > 1000
    ) {
      setError('validation');
      return;
    }

    busyRef.current = true;
    setSaving(true);
    setError(null);

    try {
      const input = {
        rating,
        comment: comment.trim(),
      };

      if (ownReview) {
        await updateReview(
          ownReview.id,
          input
        );
      } else {
        await createReview(
          peerId,
          input
        );
      }

      setShowForm(false);
      setReloadKey((prev) => prev + 1);

    } catch (err) {
      console.error('Peer review save error:', err);

      const code =
        (err as { code?: string })?.code;

      if (code === '23505') {
        setError('duplicate');
      } else if (code === '42501') {
        setError('notAllowed');
      } else {
        setError('saveError');
      }

    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  };

  // Delete your own review.

  const handleDelete = async () => {
    if (!ownReview || busyRef.current) return;

    if (!window.confirm(copy.confirmDelete)) {
      return;
    }

    busyRef.current = true;
    setSaving(true);
    setError(null);

    try {
      await deleteReview(ownReview.id);

      setShowForm(false);
      setRating(0);
      setComment('');
      setReloadKey((prev) => prev + 1);

    } catch (err) {
      console.error('Peer review deletion error:', err);

      setError('deleteError');

    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4 border-t border-gray-200 pt-5">

      <h4 className="flex items-center gap-2 font-bold text-ink">
        <Star className="h-5 w-5 text-amber-500" />
        {copy.title}
      </h4>

      {loading ? (

        <div
          role="status"
          className="flex items-center justify-center gap-2 py-4 text-sm text-ink-muted"
        >
          <Loader2 className="h-4 w-4 animate-spin text-primary-600" />
          {copy.loading}
        </div>

      ) : (
        <>

          {/* Average rating */}

          {data && (
            <div className="flex items-center gap-4 rounded-2xl bg-amber-50 p-4">

              <p className="text-3xl font-extrabold text-amber-600">
                {data.averageRating !== null
                  ? data.averageRating.toLocaleString(locale, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })
                  : '—'}
              </p>

              <div>

                <div className="flex gap-1">

                  {stars.map((n) => (
                    <Star
                      key={n}
                      className={`h-5 w-5 ${
                        n <= Math.round(
                          data.averageRating ?? 0
                        )
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}

                </div>

                <p className="mt-1 text-xs text-ink-muted">
                  {data.averageRating === null
                    ? copy.noRating
                    : `${copy.reviews}: ${data.reviewCount}`}
                </p>

              </div>

            </div>
          )}

          {/* Existing review */}

          {ownReview && !showForm && (
            <div className="rounded-xl border border-gray-200 p-3">

              <div className="flex items-center justify-between gap-3">

                <p className="text-sm font-bold text-ink">
                  {copy.yourReview}
                </p>

                <span className="chip bg-amber-50 text-amber-600">

                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {ownReview.rating}/5

                </span>

              </div>

              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-ink-muted">
                {ownReview.comment}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">

                <Button
                  size="sm"
                  variant="outline"
                  onClick={openForm}
                  disabled={saving}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {copy.edit}
                </Button>

                <Button
                  size="sm"
                  variant="danger"
                  onClick={handleDelete}
                  disabled={saving}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {copy.delete}
                </Button>

              </div>

            </div>
          )}

          {/* Leave a review */}

          {!ownReview && !showForm && data && (
            canWrite ? (

              <Button
                onClick={openForm}
                className="w-full"
                disabled={saving}
              >
                <Star className="h-4 w-4" />
                {copy.write}
              </Button>

            ) : (
              <p className="rounded-xl bg-primary-50 p-3 text-xs leading-relaxed text-primary-700">
                {copy.eligibility}
              </p>
            )
          )}

          {/* Inline review form */}

          {showForm && data && canWrite && (
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-xl border border-gray-200 p-4"
            >

              <div>

                <p className="label">
                  {copy.rating}
                </p>

                <div className="flex items-center gap-2">

                  {stars.map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={`${n}/5`}
                      aria-pressed={rating === n}
                      disabled={saving}
                      onClick={() => setRating(n)}
                      className="cursor-pointer rounded-md transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                    >
                      <Star
                        className={`h-7 w-7 sm:h-8 sm:w-8 ${
                          n <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}

                  <span className="ml-1 text-sm font-bold text-amber-600">
                    {rating}/5
                  </span>

                </div>
              </div>

              <div>

                <label
                  className="label"
                  htmlFor={commentId}
                >
                  {copy.comment}
                </label>

                <textarea
                  id={commentId}
                  className="input min-h-24"
                  value={comment}
                  disabled={saving}
                  required
                  maxLength={1000}
                  placeholder={copy.placeholder}
                  onChange={(e) =>
                    setComment(e.target.value)
                  }
                />

                <p className="mt-1 text-right text-xs text-ink-muted">
                  {comment.length}/1000
                </p>

              </div>

              <p className="text-xs text-ink-muted">
                {copy.visibility}
              </p>

              <div className="flex gap-2">

                <Button
                  type="submit"
                  className="flex-1"
                  disabled={saving || rating === 0}
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    ownReview
                      ? copy.save
                      : copy.submit
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={() => {
                    setShowForm(false);
                    setError(null);
                  }}
                >
                  {t('common.cancel')}
                </Button>

              </div>

            </form>
          )}

        </>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 p-3 text-sm text-red-600"
        >
          {copy[error]}

          {(error === 'loadError' ||
            error === 'duplicate') && (
            <button
              type="button"
              className="ml-2 font-semibold underline"
              onClick={() => {
                setShowForm(false);
                setReloadKey((prev) => prev + 1);
              }}
            >
              {copy.retry}
            </button>
          )}

        </div>
      )}

    </section>
  );
}
