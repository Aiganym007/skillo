
import {
  Sun,
  Moon,
  Monitor,
  Palette,
  Check,
} from 'lucide-react';

import { useTheme, type Theme } from '@/services/theme';
import { useLanguage } from '@/context/LanguageContext';

const messages = {
  en: {
    title: 'Appearance',
    subtitle: 'Choose your preferred theme',
    light: 'Light',
    dark: 'Dark',
    system: 'System',
    systemDescription: 'Follow your device appearance settings.',
    saved: 'Your theme preference is saved on this device.',
  },

  ru: {
    title: 'Внешний вид',
    subtitle: 'Выберите оформление сайта',
    light: 'Светлая',
    dark: 'Тёмная',
    system: 'Системная',
    systemDescription: 'Используются настройки оформления устройства.',
    saved: 'Выбранная тема сохраняется на этом устройстве.',
  },

  kk: {
    title: 'Сыртқы көрініс',
    subtitle: 'Сайттың тақырыбын таңдаңыз',
    light: 'Жарық',
    dark: 'Қараңғы',
    system: 'Жүйелік',
    systemDescription: 'Құрылғының сыртқы көрініс параметрлері қолданылады.',
    saved: 'Таңдалған тақырып осы құрылғыда сақталады.',
  },
};

const options = [
  { value: 'light', icon: Sun },
  { value: 'dark', icon: Moon },
  { value: 'system', icon: Monitor },
] as const;

export function ThemeSetting() {
  const { theme, setTheme } = useTheme();
  const { language } = useLanguage();

  const copy = messages[language] ?? messages.en;

  return (
    <div>
      <div className="flex items-center gap-2">
        <Palette className="h-4 w-4 text-primary-600" />

        <h2 className="text-sm font-bold text-ink">
          {copy.title}
        </h2>
      </div>

      <p className="mt-1 text-xs text-ink-muted">
        {copy.subtitle}
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
        {options.map(({ value, icon: Icon }) => {
          const selected = theme === value;

          return (
            <button
              key={value}
              type="button"
              aria-pressed={selected}
              onClick={() => setTheme(value as Theme)}
              className={`relative flex min-w-0 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 p-3 transition sm:p-5 ${
                selected
                  ? 'border-primary-400 bg-primary-50 text-primary-700'
                  : 'border-gray-200 bg-white text-ink-muted hover:border-primary-300 hover:bg-primary-50'
              }`}
            >
              {selected && (
                <span className="absolute right-2 top-2 grid h-4 w-4 place-items-center rounded-full bg-primary-600 text-white">
                  <Check className="h-3 w-3" />
                </span>
              )}

              <Icon className="h-7 w-7" />

              <span className="text-xs font-semibold sm:text-sm">
                {copy[value]}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-xs leading-relaxed text-ink-muted">
        {theme === 'system'
          ? copy.systemDescription
          : copy.saved}
      </p>
    </div>
  );
}
