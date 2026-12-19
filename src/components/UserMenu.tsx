import { educationLabel, universities } from '@/data/education';
import { supabase } from '@/lib/supabase';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Settings, LogOut, ChevronDown } from 'lucide-react';
import { Avatar } from './Avatar';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';

export function UserMenu() {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const { user } = useApp();
  const { t, l, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const items = [
    { label: t('nav.profile'), icon: User, to: '/profile' },
    { label: t('nav.settings'), icon: Settings, to: '/settings' },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex cursor-pointer items-center gap-2 rounded-xl p-1.5 transition hover:bg-gray-100"
        aria-label={l("Account menu")}
      >
        <Avatar student={user} size="sm" />
        <span className="hidden max-w-28 truncate text-sm font-semibold text-ink lg:block">{user.name}</span>
        <ChevronDown className={`hidden h-4 w-4 text-ink-muted transition lg:block ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-2xl border border-gray-200/70 bg-white py-1.5 shadow-lift">
          <div className="border-b border-gray-100 px-4 pb-2.5 pt-2">
            <p className="truncate text-sm font-bold text-ink">{user.name}</p>
            <p className="truncate text-xs text-ink-muted">{educationLabel(universities, user.university, language)}</p>
          </div>
          {items.map(({ label, icon: Icon, to }) => (
            <button
              key={to}
              onClick={() => {
                setOpen(false);
                navigate(to);
              }}
              className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-ink transition hover:bg-primary-50"
            >
              <Icon className="h-4 w-4 text-ink-muted" />
              {label}
            </button>
          ))}
          <div className="border-t border-gray-100 pt-1">
            {failed && <p role="alert" className="px-4 text-sm text-error">{t('auth.logoutFailed')}</p>}
            <button
              disabled={pending}
              onClick={async () => {
                setPending(true);
                setFailed(false);
                try {
                  const { error } = await supabase.auth.signOut();
                  if (error) throw error;
                } catch {
                  setFailed(true);
                  setPending(false);
                }
              }}
              className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-error transition hover:bg-error-light"
            >
              <LogOut className="h-4 w-4" />
              {t(pending ? 'common.loading' : 'common.signOut')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
