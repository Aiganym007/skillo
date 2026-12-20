import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  Star,
  Plus,
  Pencil,
  Trash2,
  Loader2,
} from 'lucide-react';

import { useLanguage } from '@/context/LanguageContext';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';

import {
  getReviewOverview,
  createReview,
  updateReview,
  deleteReview,
  type Review,
  type ReviewOverview,
} from '@/services/reviews';

const messages = {
  en: {
    title: 'Reviews & Reputation',
    received: 'Received',
    sent: 'My reviews',
    reviews: 'Number of reviews',
    write: 'Leave a review',
    edit: 'Edit review',
    delete: 'Delete',
    student: 'Select a student',
    choose: 'Choose a student',
    rating: 'Your rating',
    comment: 'Your review',
    placeholder: 'Share your experience...',
    submit: 'Submit review',
    save: 'Save changes',
    noRating: 'No rating yet',
    noReceived: 'You have not received any reviews yet.',
    noSent: 'You have not written any reviews yet.',
    noCandidates: 'There are no new students available to review.',
    eligibility: 'You can review confirmed friends or students from shared completed meetups.',
    visibility: 'Reviews are visible to signed-in students.',
    loading: 'Loading reviews...',
    loadError: 'Unable to load reviews.',
    saveError: 'Unable to save the review. Please try again.',
    deleteError: 'Unable to delete the review.',
    validation: 'Select a student, choose a rating and enter a review.',
    duplicate: 'You have already reviewed this student.',
    notAllowed: 'You are not eligible to review this student.',
    confirmDelete: 'Are you sure you want to delete this review?',
    retry: 'Try again',
    unknownStudent: 'Student',
  },

  ru: {
    title: 'Отзывы и репутация',
    received: 'Полученные',
    sent: 'Мои отзывы',
    reviews: 'Количество отзывов',
    write: 'Оставить отзыв',
    edit: 'Редактировать отзыв',
    delete: 'Удалить',
    student: 'Выберите студента',
    choose: 'Выбрать студента',
    rating: 'Ваша оценка',
    comment: 'Ваш отзыв',
    placeholder: 'Поделитесь своим опытом...',
    submit: 'Отправить отзыв',
    save: 'Сохранить изменения',
    noRating: 'Пока нет рейтинга',
    noReceived: 'Вы пока не получили ни одного отзыва.',
    noSent: 'Вы пока не оставили ни одного отзыва.',
    noCandidates: 'Нет новых студентов, которым можно оставить отзыв.',
    eligibility: 'Можно оценивать друзей или студентов из общих завершившихся встреч.',
    visibility: 'Отзывы видны авторизованным студентам.',
    loading: 'Загрузка отзывов...',
    loadError: 'Не удалось загрузить отзывы.',
    saveError: 'Не удалось сохранить отзыв. Попробуйте ещё раз.',
    deleteError: 'Не удалось удалить отзыв.',
    validation: 'Выберите студента, поставьте оценку и напишите отзыв.',
    duplicate: 'Вы уже оставили отзыв этому студенту.',
    notAllowed: 'Вы не можете оставить отзыв этому студенту.',
    confirmDelete: 'Вы уверены, что хотите удалить отзыв?',
    retry: 'Повторить',
    unknownStudent: 'Студент',
  },

  kk: {
    title: 'Пікірлер және бедел',
    received: 'Алынған пікірлер',
    sent: 'Менің пікірлерім',
    reviews: 'Пікірлер саны',
    write: 'Пікір қалдыру',
    edit: 'Пікірді өңдеу',
    delete: 'Жою',
    student: 'Студентті таңдаңыз',
    choose: 'Студентті таңдау',
    rating: 'Сіздің бағаңыз',
    comment: 'Сіздің пікіріңіз',
    placeholder: 'Өз тәжірибеңізбен бөлісіңіз...',
    submit: 'Пікір жіберу',
    save: 'Өзгерістерді сақтау',
    noRating: 'Әзірге рейтинг жоқ',
    noReceived: 'Әзірге пікір алған жоқсыз.',
    noSent: 'Әзірге пікір қалдырған жоқсыз.',
    noCandidates: 'Пікір қалдыруға болатын жаңа студенттер жоқ.',
    eligibility: 'Достарыңызға немесе ортақ аяқталған кездесулердің қатысушыларына пікір қалдыра аласыз.',
    visibility: 'Пікірлер жүйеге кірген студенттерге көрінеді.',
    loading: 'Пікірлер жүктелуде...',
    loadError: 'Пікірлерді жүктеу мүмкін болмады.',
    saveError: 'Пікірді сақтау мүмкін болмады.',
    deleteError: 'Пікірді жою мүмкін болмады.',
    validation: 'Студентті таңдап, баға беріп, пікір жазыңыз.',
    duplicate: 'Сіз бұл студентке пікір қалдырғансыз.',
    notAllowed: 'Бұл студентке пікір қалдыра алмайсыз.',
    confirmDelete: 'Бұл пікірді жойғыңыз келе ме?',
    retry: 'Қайталау',
    unknownStudent: 'Студент',
  },
};

type ErrorKey =
  | 'loadError'
  | 'saveError'
  | 'deleteError'
  | 'validation'
  | 'duplicate'
  | 'notAllowed';

export function ReviewsPanel({
  userId,
}: {
  userId: string;
}) {

  const { t, language } = useLanguage();
  const copy = messages[language] ?? messages.en;

  const [data, setData] =
    useState<ReviewOverview | null>(null);

  const [tab, setTab] =
    useState<'received' | 'sent'>('received');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [formError, setFormError] = useState<ErrorKey | null>(null);

  const [studentId, setStudentId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const [editing, setEditing] =
    useState<Review | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  const busyRef = useRef(false);

  // Load real reviews

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(null);
    setData(null);

    getReviewOverview(userId)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((error) => {
        console.error('Reviews loading error:', error);

        if (active) setError('loadError');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, reloadKey]);

  const availableStudents =
    data?.candidates.filter(
      (student) =>
        !data.sent.some(
          (review) => review.reviewee_id === student.id
        )
    ) ?? [];

  const visibleReviews =
    tab === 'received'
      ? data?.received ?? []
      : data?.sent ?? [];

  const locale =
    language === 'ru'
      ? 'ru-RU'
      : language === 'kk'
        ? 'kk-KZ'
        : 'en-GB';

  const openCreate = () => {
    setEditing(null);
    setStudentId('');
    setRating(5);
    setComment('');
    setFormError(null);
    setShowModal(true);
  };

  const openEdit = (review: Review) => {
    setEditing(review);
    setStudentId(review.reviewee_id);
    setRating(review.rating);
    setComment(review.comment);
    setFormError(null);
    setShowModal(true);
  };

  const closeModal = () => {
    if (!saving) setShowModal(false);
  };

  // Create or update a review

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (busyRef.current) return;

    if (
      !studentId ||
      !comment.trim() ||
      comment.trim().length > 1000 ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      setFormError('validation');
      return;
    }

    busyRef.current = true;
    setSaving(true);
    setFormError(null);

    try {
      const input = {
        rating,
        comment: comment.trim(),
      };

      if (editing) {
        await updateReview(editing.id, input);
      } else {
        await createReview(studentId, input);
      }

      setShowModal(false);
      setTab('sent');
      setReloadKey((prev) => prev + 1);

    } catch (error) {
      console.error('Review save error:', error);

      const code = (error as { code?: string })?.code;

      if (code === '23505') {
        setFormError('duplicate');
      } else if (code === '42501') {
        setFormError('notAllowed');
      } else {
        setFormError('saveError');
      }

    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  };

  // Delete your own review

  const handleDelete = async (reviewId: string) => {
    if (busyRef.current) return;

    if (!window.confirm(copy.confirmDelete)) return;

    busyRef.current = true;
    setSaving(true);
    setError(null);

    try {
      await deleteReview(reviewId);

      setReloadKey((prev) => prev + 1);

    } catch (error) {
      console.error('Review deletion error:', error);
      setError('deleteError');

    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  };

  return (
    <section className="card p-5 sm:p-6">

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
          <Star className="h-5 w-5 text-amber-500" />
          {copy.title}
        </h2>

        <Button
          onClick={openCreate}
          disabled={
            loading ||
            saving ||
            availableStudents.length === 0
          }
        >
          <Plus className="h-4 w-4" />
          {copy.write}
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-3 py-8 text-sm text-ink-muted">
          <Loader2 className="h-5 w-5 animate-spin text-primary-600" />
          {copy.loading}
        </div>
      ) : (
        <>

          {error && (
            <div role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {copy[error]}

              {error === 'loadError' && (
                <button
                  type="button"
                  onClick={() =>
                    setReloadKey((prev) => prev + 1)
                  }
                  className="ml-2 font-semibold underline"
                >
                  {copy.retry}
                </button>
              )}
            </div>
          )}

          {data && (
            <>

              {/* Rating summary */}

              <div className="mb-5 flex items-center gap-5 rounded-2xl bg-amber-50 p-5">

                <span className="text-4xl font-extrabold text-amber-600">
                  {data.averageRating !== null
                    ? data.averageRating.toLocaleString(locale, {
                        minimumFractionDigits: 1,
                        maximumFractionDigits: 1,
                      })
                    : '—'}
                </span>

                <div>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-5 w-5 ${
                          n <= Math.round(data.averageRating ?? 0)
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

              {/* Tabs */}

              <div className="mb-4 flex flex-wrap gap-2">

                <button
                  type="button"
                  aria-pressed={tab === 'received'}
                  onClick={() => setTab('received')}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                    tab === 'received'
                      ? 'bg-primary-600 text-white'
                      : 'bg-surface text-ink-muted'
                  }`}
                >
                  {copy.received} ({data.received.length})
                </button>

                <button
                  type="button"
                  aria-pressed={tab === 'sent'}
                  onClick={() => setTab('sent')}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                    tab === 'sent'
                      ? 'bg-primary-600 text-white'
                      : 'bg-surface text-ink-muted'
                  }`}
                >
                  {copy.sent} ({data.sent.length})
                </button>

              </div>

              {/* Reviews list */}

              {visibleReviews.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-200 p-5 text-center text-sm text-ink-muted">
                  {tab === 'received'
                    ? copy.noReceived
                    : copy.noSent}
                </p>
              ) : (
                <div className="space-y-3">

                  {visibleReviews.map((review) => (
                    <div
                      key={review.id}
                      className="rounded-xl border border-gray-100 p-4"
                    >

                      <div className="flex items-start justify-between gap-3">

                        <div>
                          <p className="font-bold text-ink">
                            {review.studentName ?? copy.unknownStudent}
                          </p>

                          <p className="text-xs text-ink-muted">
                            {new Date(
                              review.created_at
                            ).toLocaleDateString(locale)}
                          </p>
                        </div>

                        <span className="chip shrink-0 bg-amber-50 font-bold text-amber-600">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          {review.rating}/5
                        </span>

                      </div>

                      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-muted">
                        {review.comment}
                      </p>

                      {tab === 'sent' && (
                        <div className="mt-3 flex flex-wrap gap-2">

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(review)}
                            disabled={saving}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            {copy.edit}
                          </Button>

                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleDelete(review.id)}
                            disabled={saving}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {copy.delete}
                          </Button>

                        </div>
                      )}

                    </div>
                  ))}

                </div>
              )}

              {availableStudents.length === 0 && (
                <p className="mt-4 rounded-xl bg-primary-50 p-3 text-xs leading-relaxed text-primary-700">
                  {copy.noCandidates} {copy.eligibility}
                </p>
              )}

            </>
          )}
        </>
      )}

      {/* Review modal */}

      <Modal
        open={showModal}
        onClose={closeModal}
        title={editing ? copy.edit : copy.write}
      >

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label className="label" htmlFor="review-student">
              {copy.student}
            </label>

            {editing ? (
              <p className="rounded-xl bg-surface p-3 text-sm font-semibold text-ink">
                {editing.studentName ?? copy.unknownStudent}
              </p>
            ) : (
              <select
                id="review-student"
                className="input"
                value={studentId}
                required
                disabled={saving}
                onChange={(e) => setStudentId(e.target.value)}
              >

                <option value="">{copy.choose}</option>

                {availableStudents.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.full_name}
                  </option>
                ))}

              </select>
            )}
          </div>

          {/* Interactive star rating */}

          <div>
            <p className="label">{copy.rating}</p>

            <div className="flex items-center gap-2">

              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={saving}
                  aria-label={`${n}/5`}
                  aria-pressed={rating === n}
                  onClick={() => setRating(n)}
                  className="cursor-pointer transition hover:scale-110"
                >
                  <Star
                    className={`h-8 w-8 ${
                      n <= rating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}

              <span className="ml-2 font-bold text-amber-600">
                {rating}/5
              </span>

            </div>
          </div>

          <div>
            <label className="label" htmlFor="review-comment">
              {copy.comment}
            </label>

            <textarea
              id="review-comment"
              className="input min-h-28"
              value={comment}
              required
              maxLength={1000}
              disabled={saving}
              placeholder={copy.placeholder}
              onChange={(e) => setComment(e.target.value)}
            />

            <p className="mt-1 text-right text-xs text-ink-muted">
              {comment.length}/1000
            </p>
          </div>

          <p className="text-xs text-ink-muted">
            {copy.visibility}
          </p>

          {formError && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {copy[formError]}
            </p>
          )}

          <div className="flex gap-2">

            <Button type="submit" className="flex-1" disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                editing ? copy.save : copy.submit
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={closeModal}
              disabled={saving}
            >
              {t('common.cancel')}
            </Button>

          </div>

        </form>

      </Modal>

    </section>
  );
}