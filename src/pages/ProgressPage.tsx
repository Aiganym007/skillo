import { useState, type FormEvent } from 'react';
import { TrendingUp, Target, Plus, CheckCircle2, CalendarDays } from 'lucide-react';
import { mockCompletedActivities } from '@/data/social';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { PageHeader } from '@/components/PageHeader';
import { EmptyState } from '@/components/EmptyState';
import { Modal } from '@/components/Modal';
import { Button } from '@/components/Button';

export function ProgressPage() {
  const { goals, addGoal } = useApp();
  const completedActivities = mockCompletedActivities.filter(activity => activity.type !== 'meetup');
  const { t, l } = useLanguage();
  const [showAdd, setShowAdd] = useState(false);
  const [skill, setSkill] = useState('');
  const [milestone, setMilestone] = useState('');
  const [deadline, setDeadline] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!skill.trim() || !milestone.trim() || !deadline.trim()) {
      setError('Please fill in the skill, milestone and target date.');
      return;
    }
    addGoal({ skill, progress, target: 100, milestone, deadline });
    setSkill('');
    setMilestone('');
    setDeadline('');
    setProgress(0);
    setError('');
    setShowAdd(false);
  };

  return (
    <div>
      <PageHeader
        icon={TrendingUp}
        title={t('progress.title')}
        subtitle={t('progress.subtitle')}
        action={
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4" />
            {t('progress.addGoal')}
          </Button>
        }
      />

      <section className="mb-8">
        <h2 className="mb-3 font-bold text-ink">{t('progress.goals')}</h2>
        {goals.length === 0 ? (
          <EmptyState
            icon={<Target className="h-7 w-7" />}
            title={t('progress.noGoals')}
            action={
              <Button onClick={() => setShowAdd(true)}>
                <Plus className="h-4 w-4" />
                {t('progress.addGoal')}
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {goals.map((g) => (
              <div key={g.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-ink">{l(g.skill)}</h3>
                    <p className="mt-0.5 truncate text-xs text-ink-muted">{l(g.milestone)}</p>
                  </div>
                  <span className="chip shrink-0 bg-primary-50 text-primary-700">{g.progress}%</span>
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-primary-500 transition-all duration-500"
                    style={{ width: `${Math.min(g.progress, 100)}%` }}
                  />
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-subtle">
                  <CalendarDays className="h-3.5 w-3.5" /> {l("Target")}: {l(g.deadline)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-bold text-ink">{t('progress.completed')}</h2>
        {completedActivities.length === 0 ? (
          <EmptyState icon={<CheckCircle2 className="h-7 w-7" />} title={t('progress.noActivities')} />
        ) : (
          <div className="card divide-y divide-gray-100 p-2">
            {completedActivities.map((a) => (
              <div key={a.id} className="flex items-center gap-4 px-3 py-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-success-light text-success">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{l(a.title)}</p>
                  <p className="truncate text-xs text-ink-muted">
                    {l(a.date)}
                    {a.partnerName ? ` · ${l("with")} ${a.partnerName}` : ''}
                  </p>
                </div>
                <span className="chip shrink-0 bg-surface capitalize text-ink-muted">
                  {l(a.type.replace('-', ' '))}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title={t('progress.newGoal')}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="goal-skill">{t('progress.skill')}</label>
            <input id="goal-skill" className="input" value={skill} onChange={(e) => setSkill(e.target.value)} placeholder={l("IELTS preparation")} />
          </div>
          <div>
            <label className="label" htmlFor="goal-milestone">{t('progress.milestone')}</label>
            <input id="goal-milestone" className="input" value={milestone} onChange={(e) => setMilestone(e.target.value)} placeholder={l("Pass a mock speaking test")} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="goal-deadline">{t('progress.deadline')}</label>
              <input id="goal-deadline" className="input" value={deadline} onChange={(e) => setDeadline(e.target.value)} placeholder={l("Mar 2027")} />
            </div>
            <div>
              <label className="label" htmlFor="goal-progress">{l("Starting progress (%)")}</label>
              <input id="goal-progress" type="number" min={0} max={100} className="input" value={progress} onChange={(e) => setProgress(Number(e.target.value))} />
            </div>
          </div>
          {error && <p className="rounded-xl bg-error-light px-4 py-2.5 text-sm font-medium text-error">{l(error)}</p>}
          <div className="flex gap-2 pt-1">
            <Button type="submit" className="flex-1">{t('common.create')}</Button>
            <Button variant="outline" onClick={() => setShowAdd(false)}>{t('common.cancel')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
