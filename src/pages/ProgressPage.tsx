import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  TrendingUp,
  Target,
  Plus,
  CheckCircle2,
  CalendarDays,
  Pencil,
  Trash2,
  Loader2,
} from 'lucide-react';

import { useLanguage } from '@/context/LanguageContext';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { Modal } from '@/components/Modal';
import { Button } from '@/components/Button';

import {
  getLearningGoals,
  createLearningGoal,
  updateLearningGoal,
  deleteLearningGoal,
  type LearningGoal,
  type GoalInput,
} from '@/services/progress';

const messages = {
  en: {
    total: 'Total goals',
    active: 'In progress',
    completed: 'Completed',
    completedGoals: 'Completed goals',
    noCompleted: 'You have not completed any goals yet.',
    edit: 'Edit',
    delete: 'Delete',
    save: 'Save changes',
    editGoal: 'Edit learning goal',
    progress: 'Progress',
    target: 'Target date',
    loading: 'Loading your goals...',
    loadError: 'Unable to load your goals.',
    saveError: 'Unable to save the goal. Please try again.',
    deleteError: 'Unable to delete the goal.',
    retry: 'Try again',
    confirmDelete: 'Are you sure you want to delete this goal?',
    validation: 'Please enter valid goal information.',
    skillPlaceholder: 'Learn Python',
    milestonePlaceholder: 'Complete a beginner course',
    completedAt: 'Completed on',
  },
  ru: {
    total: 'Всего целей',
    active: 'В процессе',
    completed: 'Завершено',
    completedGoals: 'Завершённые цели',
    noCompleted: 'У вас пока нет завершённых целей.',
    edit: 'Редактировать',
    delete: 'Удалить',
    save: 'Сохранить изменения',
    editGoal: 'Редактирование цели',
    progress: 'Прогресс',
    target: 'Целевая дата',
    loading: 'Загрузка целей...',
    loadError: 'Не удалось загрузить цели.',
    saveError: 'Не удалось сохранить цель. Попробуйте ещё раз.',
    deleteError: 'Не удалось удалить цель.',
    retry: 'Повторить',
    confirmDelete: 'Вы уверены, что хотите удалить эту цель?',
    validation: 'Введите корректные данные цели.',
    skillPlaceholder: 'Изучить Python',
    milestonePlaceholder: 'Пройти курс для начинающих',
    completedAt: 'Дата завершения',
  },
  kk: {
    total: 'Барлық мақсаттар',
    active: 'Орындалуда',
    completed: 'Аяқталды',
    completedGoals: 'Аяқталған мақсаттар',
    noCompleted: 'Әзірге аяқталған мақсаттарыңыз жоқ.',
    edit: 'Өңдеу',
    delete: 'Жою',
    save: 'Өзгерістерді сақтау',
    editGoal: 'Мақсатты өңдеу',
    progress: 'Прогресс',
    target: 'Аяқтау мерзімі',
    loading: 'Мақсаттар жүктелуде...',
    loadError: 'Мақсаттарды жүктеу мүмкін болмады.',
    saveError: 'Мақсатты сақтау мүмкін болмады.',
    deleteError: 'Мақсатты жою мүмкін болмады.',
    retry: 'Қайталау',
    confirmDelete: 'Бұл мақсатты жойғыңыз келе ме?',
    validation: 'Мақсаттың дұрыс деректерін енгізіңіз.',
    skillPlaceholder: 'Python үйрену',
    milestonePlaceholder: 'Бастапқы курсты аяқтау',
    completedAt: 'Аяқталған күні',
  },
};

const emptyForm: GoalInput = {
  skill: '',
  milestone: '',
  deadline: '',
  progress: 0,
};

type ErrorKey =
  | 'loadError'
  | 'saveError'
  | 'deleteError'
  | 'validation';

export function ProgressPage() {
  const { t, language } = useLanguage();
  const copy = messages[language] ?? messages.en;

  const [goals, setGoals] = useState<LearningGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<GoalInput>(emptyForm);

  const [pageError, setPageError] = useState<ErrorKey | null>(null);
  const [formError, setFormError] = useState<ErrorKey | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  const busyRef = useRef(false);

  // Load real goals from Supabase

  useEffect(() => {
    let active = true;

    setLoading(true);
    setPageError(null);

    getLearningGoals()
      .then((data) => {
        if (active) setGoals(data);
      })
      .catch((error) => {
        console.error('Unable to load goals:', error);

        if (active) {
          setGoals([]);
          setPageError('loadError');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const completedGoals = goals.filter(
    (goal) => goal.progress === 100
  );

  const activeGoals = goals.filter(
    (goal) => goal.progress < 100
  );

  const locale =
    language === 'ru'
      ? 'ru-RU'
      : language === 'kk'
        ? 'kk-KZ'
        : 'en-GB';

  const formatDate = (value: string, dateOnly = false) => {
    const date = new Date(
      dateOnly ? `${value}T00:00:00Z` : value
    );

    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(dateOnly ? { timeZone: 'UTC' } : {}),
    }).format(date);
  };

  // Open create form

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
    setShowForm(true);
  };

  // Open edit form

  const openEdit = (goal: LearningGoal) => {
    setEditingId(goal.id);

    setForm({
      skill: goal.skill,
      milestone: goal.milestone,
      deadline: goal.deadline,
      progress: goal.progress,
    });

    setFormError(null);
    setShowForm(true);
  };

  const closeForm = () => {
    if (!saving) setShowForm(false);
  };

  // Create or update goal

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (busyRef.current) return;

    const payload: GoalInput = {
      skill: form.skill.trim(),
      milestone: form.milestone.trim(),
      deadline: form.deadline,
      progress: form.progress,
    };

    if (
      !payload.skill ||
      !payload.milestone ||
      !payload.deadline ||
      payload.skill.length > 100 ||
      payload.milestone.length > 500 ||
      !Number.isInteger(payload.progress) ||
      payload.progress < 0 ||
      payload.progress > 100
    ) {
      setFormError('validation');
      return;
    }

    busyRef.current = true;
    setSaving(true);
    setFormError(null);

    try {
      if (editingId) {
        const updated = await updateLearningGoal(
          editingId,
          payload
        );

        setGoals((prev) =>
          prev.map((goal) =>
            goal.id === updated.id ? updated : goal
          )
        );
      } else {
        const created = await createLearningGoal(payload);

        setGoals((prev) => [created, ...prev]);
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
    } catch (error) {
      console.error('Unable to save goal:', error);
      setFormError('saveError');
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  };

  // Delete goal

  const handleDelete = async (id: string) => {
    if (busyRef.current) return;

    if (!window.confirm(copy.confirmDelete)) return;

    busyRef.current = true;
    setSaving(true);
    setPageError(null);

    try {
      await deleteLearningGoal(id);

      setGoals((prev) =>
        prev.filter((goal) => goal.id !== id)
      );
    } catch (error) {
      console.error('Unable to delete goal:', error);
      setPageError('deleteError');
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        icon={TrendingUp}
        title={t('progress.title')}
        subtitle={t('progress.subtitle')}
        action={
          <Button onClick={openCreate} disabled={loading || saving}>
            <Plus className="h-4 w-4" />
            {t('progress.addGoal')}
          </Button>
        }
      />

      {/* Loading */}

      {loading ? (
        <div className="card flex items-center justify-center gap-3 p-12 text-ink-muted">
          <Loader2 className="h-5 w-5 animate-spin text-primary-600" />
          {copy.loading}
        </div>
      ) : (
        <>
          {/* Error message */}

          {pageError && (
            <div role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">
              <p>{copy[pageError]}</p>

              {pageError === 'loadError' && (
                <button
                  type="button"
                  onClick={() => setReloadKey((prev) => prev + 1)}
                  className="mt-2 font-semibold underline"
                >
                  {copy.retry}
                </button>
              )}
            </div>
          )}

          {/* Statistics */}

          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            {[
              {
                label: copy.total,
                value: goals.length,
                icon: Target,
              },
              {
                label: copy.active,
                value: activeGoals.length,
                icon: TrendingUp,
              },
              {
                label: copy.completed,
                value: completedGoals.length,
                icon: CheckCircle2,
              },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="card flex items-center gap-4 p-5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary-50 text-primary-600">
                  <Icon className="h-6 w-6" />
                </span>

                <div>
                  <p className="text-sm text-ink-muted">{label}</p>
                  <p className="text-2xl font-extrabold text-ink">
                    {value}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Learning goals */}

          <section className="mb-8">
            <h2 className="mb-3 font-bold text-ink">
              {t('progress.goals')}
            </h2>

            {goals.length === 0 ? (
              <EmptyState
                icon={<Target className="h-7 w-7" />}
                title={t('progress.noGoals')}
                action={
                  <Button onClick={openCreate} disabled={saving}>
                    <Plus className="h-4 w-4" />
                    {t('progress.addGoal')}
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {goals.map((goal) => (
                  <div key={goal.id} className="card p-5">

                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="break-words font-bold text-ink">
                          {goal.skill}
                        </h3>

                        <p className="mt-1 break-words text-sm text-ink-muted">
                          {goal.milestone}
                        </p>
                      </div>

                      <span
                        className={`chip shrink-0 ${
                          goal.progress === 100
                            ? 'bg-success-light text-success'
                            : 'bg-primary-50 text-primary-700'
                        }`}
                      >
                        {goal.progress}%
                      </span>
                    </div>

                    {/* Progress bar */}

                    <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          goal.progress === 100
                            ? 'bg-green-500'
                            : 'bg-primary-500'
                        }`}
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>

                    <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
                      <CalendarDays className="h-3.5 w-3.5" />

                      {copy.target}: {formatDate(goal.deadline, true)}
                    </p>

                    {goal.progress === 100 && (
                      <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-success">
                        <CheckCircle2 className="h-4 w-4" />
                        {copy.completed}
                      </p>
                    )}

                    {/* Goal actions */}

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                      <button
                        type="button"
                        onClick={() => openEdit(goal)}
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary-50 px-3 py-2 text-sm font-semibold text-primary-700 transition hover:bg-primary-100 disabled:opacity-50"
                      >
                        <Pencil className="h-4 w-4" />
                        {copy.edit}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(goal.id)}
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        {copy.delete}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Completed goals */}

          <section>
            <h2 className="mb-3 font-bold text-ink">
              {copy.completedGoals}
            </h2>

            {completedGoals.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-7 w-7" />}
                title={copy.noCompleted}
              />
            ) : (
              <div className="card divide-y divide-gray-100 p-2">
                {completedGoals.map((goal) => (
                  <div
                    key={goal.id}
                    className="flex items-center gap-4 px-3 py-3.5"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-success-light text-success">
                      <CheckCircle2 className="h-5 w-5" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-ink">
                        {goal.skill}
                      </p>

                      {goal.completed_at && (
                        <p className="text-xs text-ink-muted">
                          {copy.completedAt}: {formatDate(goal.completed_at)}
                        </p>
                      )}
                    </div>

                    <span className="chip bg-success-light text-success">
                      100%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* Create / Edit modal */}

      <Modal
        open={showForm}
        onClose={closeForm}
        title={editingId ? copy.editGoal : t('progress.newGoal')}
      >
        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label className="label" htmlFor="goal-skill">
              {t('progress.skill')}
            </label>

            <input
              id="goal-skill"
              className="input"
              value={form.skill}
              required
              maxLength={100}
              disabled={saving}
              placeholder={copy.skillPlaceholder}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  skill: e.target.value,
                }))
              }
            />
          </div>

          <div>
            <label className="label" htmlFor="goal-milestone">
              {t('progress.milestone')}
            </label>

            <textarea
              id="goal-milestone"
              className="input min-h-20"
              value={form.milestone}
              required
              maxLength={500}
              disabled={saving}
              placeholder={copy.milestonePlaceholder}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  milestone: e.target.value,
                }))
              }
            />
          </div>

          <div>
            <label className="label" htmlFor="goal-deadline">
              {t('progress.deadline')}
            </label>

            <input
              id="goal-deadline"
              type="date"
              className="input"
              value={form.deadline}
              required
              disabled={saving}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  deadline: e.target.value,
                }))
              }
            />
          </div>

          {/* Progress slider */}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="label" htmlFor="goal-progress">
                {copy.progress}
              </label>

              <span className="font-bold text-primary-600">
                {form.progress}%
              </span>
            </div>

            <input
              id="goal-progress"
              type="range"
              min={0}
              max={100}
              step={1}
              value={form.progress}
              disabled={saving}
              className="w-full accent-primary-600"
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  progress: Number(e.target.value),
                }))
              }
            />

            <div className="mt-1 flex justify-between text-xs text-ink-muted">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>

          {formError && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {copy[formError]}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <Button
              type="submit"
              className="flex-1"
              disabled={saving}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                editingId ? copy.save : t('common.create')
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