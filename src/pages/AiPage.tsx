import { useEffect, useRef, useState } from 'react';
import { Sparkles, Info, Send, Loader2 } from 'lucide-react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { useLanguage } from '@/context/LanguageContext';
import { supabase } from '@/lib/supabase';

interface ChatEntry {
  id: number;
  role: 'user' | 'ai';
  text: string;
}

type ErrorKey = 'signIn' | 'rateLimit' | 'failed' | 'tooLong';

const messages = {
  en: {
    subtitle: 'Your personal assistant for university life',
    thinking: 'Skillo AI is thinking...',
    signIn: 'Please sign in to use Skillo AI.',
    rateLimit: 'AI usage limit reached. Please try again later.',
    failed: 'Unable to get a response. Please try again.',
    tooLong: 'Your message must not exceed 2000 characters.',
    disclaimer:
      'Powered by Google Gemini. AI may make mistakes. Do not share sensitive personal information. AI cannot access live Skillo profiles or meetups yet.',
    suggestions: [
      'How does skill matching work on Skillo?',
      'Suggest a meetup for this weekend',
      'How can I find a language partner?',
      'Tips to grow my network on campus',
    ],
  },

  ru: {
    subtitle: 'Твой персональный помощник в студенческой жизни',
    thinking: 'Skillo AI думает...',
    signIn: 'Войдите в аккаунт, чтобы использовать Skillo AI.',
    rateLimit: 'Лимит запросов исчерпан. Попробуйте позже.',
    failed: 'Не удалось получить ответ. Попробуйте ещё раз.',
    tooLong: 'Сообщение не должно превышать 2000 символов.',
    disclaimer:
      'Работает на базе Google Gemini. ИИ может ошибаться. Не отправляйте конфиденциальную информацию. ИИ пока не имеет доступа к актуальным профилям и встречам Skillo.',
    suggestions: [
      'Как работает подбор пользователей в Skillo?',
      'Предложи идею встречи на выходные',
      'Как найти партнёра для изучения языка?',
      'Как расширить круг знакомств в университете?',
    ],
  },

  kk: {
    subtitle: 'Студенттік өмірдегі жеке көмекшің',
    thinking: 'Skillo AI ойланып жатыр...',
    signIn: 'Skillo AI пайдалану үшін аккаунтыңызға кіріңіз.',
    rateLimit: 'Сұраныс шегі аяқталды. Кейінірек қайталап көріңіз.',
    failed: 'Жауап алу мүмкін болмады. Қайталап көріңіз.',
    tooLong: 'Хабарлама 2000 таңбадан аспауы керек.',
    disclaimer:
      'Google Gemini негізінде жұмыс істейді. Жасанды интеллект қателесуі мүмкін. Құпия жеке ақпаратты жібермеңіз. AI әзірге Skillo профильдері мен кездесулерінің нақты деректеріне қол жеткізе алмайды.',
    suggestions: [
      'Skillo платформасында сәйкестендіру қалай жұмыс істейді?',
      'Демалыс күндеріне кездесу идеясын ұсын',
      'Тіл үйренуге серіктесті қалай табуға болады?',
      'Университетте жаңа достарды қалай табуға болады?',
    ],
  },
};

export function AiPage() {
  const { t, language } = useLanguage();

  const copy = messages[language] ?? messages.en;

  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<ErrorKey | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);
  const nextId = useRef(1);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries.length, isSending]);

  const send = async (text: string) => {
    const value = text.trim();

    if (!value || sendingRef.current) return;

    if (value.length > 2000) {
      setError('tooLong');
      return;
    }

    sendingRef.current = true;
    setIsSending(true);
    setError(null);
    setDraft('');

    const userId = nextId.current++;

    setEntries((prev) => [
      ...prev,
      {
        id: userId,
        role: 'user',
        text: value,
      },
    ]);

    let succeeded = false;

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        setError('signIn');
        return;
      }

      const { data, error: invokeError } =
        await supabase.functions.invoke<{ reply: string }>(
          'skillo-ai',
          {
            body: {
              message: value,
              language,
            },
          }
        );

      if (invokeError) {
        if (invokeError instanceof FunctionsHttpError) {
          const status = invokeError.context.status;

          console.error('Skillo AI HTTP status:', status);

          if (status === 401 || status === 403) {
            setError('signIn');
          } else if (status === 429) {
            setError('rateLimit');
          } else {
            setError('failed');
          }
        } else {
          setError('failed');
        }

        return;
      }

      if (
        typeof data?.reply !== 'string' ||
        !data.reply.trim()
      ) {
        throw new Error('Invalid AI response');
      }

      const aiId = nextId.current++;

      setEntries((prev) => [
        ...prev,
        {
          id: aiId,
          role: 'ai',
          text: data.reply.trim(),
        },
      ]);

      succeeded = true;
    } catch {
      setError('failed');
    } finally {
      if (!succeeded) {
        setEntries((prev) =>
          prev.filter((entry) => entry.id !== userId)
        );

        setDraft(value);
      }

      sendingRef.current = false;
      setIsSending(false);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-3xl flex-col lg:h-[calc(100vh-7rem)]">

      {/* Header */}

      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-soft">
          <Sparkles className="h-5 w-5" />
        </span>

        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
            {t('ai.title')}
          </h1>

          <p className="text-sm text-ink-muted">
            {copy.subtitle}
          </p>
        </div>
      </div>

      {/* Chat */}

      <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">

          {entries.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-5 py-10 text-center">

              <span className="grid h-16 w-16 place-items-center rounded-3xl bg-primary-50 text-primary-500">
                <Sparkles className="h-8 w-8" />
              </span>

              <div>
                <p className="font-bold text-ink">
                  {t('ai.suggested')}
                </p>

                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {copy.suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => send(suggestion)}
                      disabled={isSending}
                      className="cursor-pointer rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-ink-muted transition hover:border-primary-300 hover:text-primary-700 disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className={`flex ${
                  entry.role === 'user'
                    ? 'justify-end'
                    : 'justify-start'
                }`}
              >
                <div
                  className={`flex max-w-[85%] items-start gap-2.5 rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-soft ${
                    entry.role === 'user'
                      ? 'rounded-br-md bg-primary-600 text-white'
                      : 'rounded-bl-md bg-surface text-ink'
                  }`}
                >
                  {entry.role === 'ai' && (
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-primary-600 text-white">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                  )}

                  <span className="min-w-0 whitespace-pre-wrap break-words">
                    {entry.text}
                  </span>
                </div>
              </div>
            ))
          )}

          {/* Loading indicator */}

          {isSending && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-xl p-3 text-sm text-ink-muted"
            >
              <Loader2 className="h-5 w-5 animate-spin text-primary-600" />
              {copy.thinking}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Message input */}

        <div className="border-t border-gray-100 p-4">

          {error && (
            <div
              role="alert"
              className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-600"
            >
              {copy[error]}
            </div>
          )}

          <div className="mb-3 flex items-start gap-2 rounded-xl bg-primary-50 p-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />

            <p className="text-xs leading-relaxed text-primary-800">
              {copy.disclaimer}
            </p>
          </div>

          <div className="flex gap-2">
            <input
              className="input flex-1"
              placeholder={t('ai.placeholder')}
              value={draft}
              maxLength={2000}
              disabled={isSending}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  !e.nativeEvent.isComposing
                ) {
                  send(draft);
                }
              }}
            />

            <button
              onClick={() => send(draft)}
              disabled={!draft.trim() || isSending}
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl bg-primary-600 text-white transition hover:bg-primary-700 disabled:opacity-50"
              aria-label={t('common.send')}
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}