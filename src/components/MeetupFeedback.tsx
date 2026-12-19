import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { Button } from './Button';

export function MeetupFeedback({ messages = false }: { messages?: boolean }) {
  const { meetupState } = useApp();
  const { t } = useLanguage();
  return <>
    {meetupState.status === 'loading' && <p role="status" className="mb-3 text-sm text-ink-muted">{t('meetups.loading')}</p>}
    {meetupState.status === 'error' && <div role="alert" className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-error-light p-3 text-sm text-error">
      {t('meetups.loadFailed')}
      <Button size="sm" variant="outline" disabled={!!meetupState.busyId} onClick={() => void meetupState.refresh()}>{t('common.retry')}</Button>
    </div>}
    {messages && meetupState.error && <p role="alert" className="mb-3 rounded-xl bg-error-light p-3 text-sm text-error">{t(meetupState.error)}</p>}
    {messages && meetupState.success && <p role="status" className="mb-3 rounded-xl bg-success-light p-3 text-sm text-success">{t(meetupState.success)}</p>}
  </>;
}
