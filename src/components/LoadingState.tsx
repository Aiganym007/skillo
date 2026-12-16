import { useLanguage } from '@/context/LanguageContext';
import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label }: LoadingStateProps) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-ink-muted">
      <Loader2 className="h-7 w-7 animate-spin text-primary-500" />
      <p className="text-sm font-medium">{label ?? t("common.loading")}</p>
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ title, message, onRetry }: ErrorStateProps) {
  const { t } = useLanguage();
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-error-light text-error">
        <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
        </svg>
      </span>
      <div>
        <p className="font-bold text-ink">{title ?? t("common.error")}</p>
        {message && <p className="mt-1 text-sm text-ink-muted">{message}</p>}
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="cursor-pointer rounded-xl bg-primary-50 px-4 py-2 text-sm font-semibold text-primary-700 transition hover:bg-primary-100"
        >
          {t("common.retry")}
        </button>
      )}
    </div>
  );
}
