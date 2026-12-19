import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, List, Search } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { searchEducation, type EducationOption } from '@/data/education';

interface Choice {
  value: string;
  label: string;
  detail?: string;
}

interface Field {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}

interface SelectionProps extends Field {
  choices: Choice[];
  search?: { query: string; setQuery: (text: string) => void; empty: boolean };
}

export function SelectionField({ label, value, placeholder, choices, onChange, search }: SelectionProps) {
  const id = useId();
  const { t } = useLanguage();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const current = choices.findIndex(item => item.value === value);
  const selected = choices[current]?.label ?? '';
  const index = Math.min(active, choices.length - 1);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(id + '-' + index)?.scrollIntoView({ block: 'nearest' });
  }, [id, index, open]);

  function show() {
    setActive(Math.max(0, current));
    setOpen(true);
  }

  function choose(choice: Choice) {
    onChange(choice.value);
    setOpen(false);
  }

  function keyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    const key = event.key;
    if (key === 'Escape' && open) {
      setOpen(false);
    } else if (key === 'ArrowUp' || key === 'ArrowDown') {
      if (!open) show();
      else setActive((index + (key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length);
    } else if (open && (key === 'Enter' || (!search && key === ' '))) {
      if (choices[index]) choose(choices[index]);
    } else if (!search && open && (key === 'Home' || key === 'End')) {
      setActive(key === 'Home' ? 0 : choices.length - 1);
    } else return;
    event.preventDefault();
  }

  const control = {
    id,
    role: 'combobox',
    'aria-expanded': open,
    'aria-controls': open ? id + '-options' : undefined,
    'aria-activedescendant': open ? id + '-' + index : undefined,
    'aria-labelledby': id + '-label',
    onKeyDown: keyDown,
    className: 'input block h-[42px] min-w-0 appearance-none truncate pr-10 text-left',
  };

  return (
    <div ref={root} className="relative min-w-0" onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
    }}>
      <label id={id + '-label'} className="label" htmlFor={id}>{label}</label>
      <div className="relative">
        {search ? (
          <input {...control} type="text" autoComplete="off" aria-autocomplete="list"
            placeholder={placeholder} title={selected} value={search.query || selected}
            onFocus={e => { show(); e.currentTarget.select(); }}
            onClick={e => { if (!open) show(); if (selected) e.currentTarget.select(); }}
            onChange={e => { search.setQuery(e.target.value); setActive(0); setOpen(true); }} />
        ) : (
          <button {...control} type="button" onClick={e => {
            e.currentTarget.focus({ preventScroll: true });
            if (open) setOpen(false);
            else show();
          }}>
            {selected || <span className="text-ink-subtle">{placeholder}</span>}
          </button>
        )}
        {search ? <Search aria-hidden className="pointer-events-none absolute right-4 top-3 h-4 w-4 text-ink-muted" />
          : <ChevronDown aria-hidden className="pointer-events-none absolute right-4 top-3 h-4 w-4 text-ink-muted" />}
      </div>
      {open && (
        <div className="absolute z-40 mt-1.5 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lift">
          {search?.empty && <p role="status" className="px-3 py-2 text-sm text-ink-muted">{t('education.empty')}</p>}
          <ul id={id + '-options'} role="listbox" aria-label={label}
            className="max-h-[min(16rem,35dvh)] overflow-y-auto overscroll-contain p-1">
            {choices.map((choice, i) => (
              <li key={choice.value} id={id + '-' + i} role="option" aria-selected={i === current}
                onMouseDown={e => e.preventDefault()} onClick={() => choose(choice)}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm hover:bg-primary-50 ${index === i ? 'bg-primary-50 text-primary-700' : 'text-ink'}`}>
                <span className="min-w-0 break-words">{choice.label}
                  {choice.detail && <span className="block text-xs text-ink-muted">{choice.detail}</span>}
                </span>
                {i === current && <Check aria-hidden className="h-4 w-4 shrink-0 text-primary-600" />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function EducationAutocomplete({ options, other, ...field }: Field & {
  options: EducationOption[];
  other: string;
}) {
  const { language, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [custom, setCustom] = useState(() => !!field.value && !options.some(o => o.en === field.value));
  const id = useId();
  const focusCustom = useRef(false);
  if (custom) {
    return (
      <div className="min-w-0">
        <label className="label" htmlFor={id}>{field.label} · {other}</label>
        <div className="relative">
          <input id={id} autoFocus={focusCustom.current} className="input pr-11" value={field.value} placeholder={other}
            onChange={e => field.onChange(e.target.value)} />
          <button type="button" aria-label={t('education.list')} title={t('education.list')}
            className="absolute inset-y-0 right-0 px-3 text-primary-600"
            onClick={() => { setCustom(false); setQuery(''); field.onChange(''); }}>
            <List className="h-5 w-5" />
          </button>
        </div>
      </div>
    );
  }

  const matches = searchEducation(options, query);
  const choices: Choice[] = matches.map(item => ({
    value: item.en, label: item[language],
    detail: item.aliases.filter(alias => /^[A-ZА-ЯӘІҢҒҮҰҚӨҺ]{2,9}$/.test(alias)).join(' · '),
  }));
  choices.push({ value: '__other', label: other });

  return <SelectionField {...field} choices={choices}
    search={{ query, empty: !matches.length, setQuery: text => { setQuery(text); field.onChange(''); } }}
    onChange={value => {
      if (value === '__other') {
        focusCustom.current = true;
        setCustom(true);
        field.onChange(query.trim());
      } else field.onChange(value);
      setQuery('');
    }} />;
}
