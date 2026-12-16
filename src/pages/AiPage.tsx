import { useEffect, useRef, useState } from 'react';
import { Sparkles, Info, Send } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

/**
 * MOCK AI PREVIEW: Skillo AI currently shows a demo interface only.
 * It does not generate real answers — real AI responses will be enabled
 * when the backend (Supabase Edge Function + AI provider) is connected.
 */
interface ChatEntry {
  id: number;
  role: 'user' | 'ai';
  text: string;
}

const suggestions = [
  'How does skill matching work on Skillo?',
  'What meetups are happening this week?',
  'How can I find a language partner?',
  'Tips to grow my network on campus',
];

const cannedReply =
  'This is a preview answer. Once the Skillo backend is connected, I will analyze your profile, interests and meetups to give you a real, personalized answer here.';

export function AiPage() {
  const { t, l } = useLanguage();
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries.length]);

  const send = (text: string) => {
    const value = text.trim();
    if (!value) return;
    setEntries((prev) => [
      ...prev,
      { id: Date.now(), role: 'user', text: value },
      { id: Date.now() + 1, role: 'ai', text: cannedReply },
    ]);
    setDraft('');
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-3xl flex-col lg:h-[calc(100vh-7rem)]">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-soft">
          <Sparkles className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">{t('ai.title')}</h1>
          <p className="text-sm text-ink-muted">{t('ai.subtitle')}</p>
        </div>
      </div>

      <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {entries.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-5 py-10 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-3xl bg-primary-50 text-primary-500">
                <Sparkles className="h-8 w-8" />
              </span>
              <div>
                <p className="font-bold text-ink">{t('ai.suggested')}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(l(s))}
                      className="cursor-pointer rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-ink-muted transition hover:border-primary-300 hover:text-primary-700"
                    >
                      {l(s)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            entries.map((e) => (
              <div key={e.id} className={`flex ${e.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`flex max-w-[85%] items-start gap-2.5 rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-soft ${
                    e.role === 'user'
                      ? 'rounded-br-md bg-primary-600 text-white'
                      : 'rounded-bl-md bg-surface text-ink'
                  }`}
                >
                  {e.role === 'ai' && (
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-primary-600 text-white">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                  )}
                  {e.role === "ai" ? l(e.text) : e.text}
                </div>
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-gray-100 p-4">
          <div className="mb-3 flex items-start gap-2 rounded-xl bg-primary-50 p-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
            <p className="text-xs leading-relaxed text-primary-800">{t('ai.disclaimer')}</p>
          </div>
          <div className="flex gap-2">
            <input
              className="input flex-1"
              placeholder={t('ai.placeholder')}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send(draft)}
            />
            <button
              onClick={() => send(draft)}
              disabled={!draft.trim()}
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl bg-primary-600 text-white transition hover:bg-primary-700 disabled:opacity-50"
              aria-label={t('common.send')}
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
