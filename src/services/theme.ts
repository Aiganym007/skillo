
import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'skillo-theme';

const media = window.matchMedia(
  '(prefers-color-scheme: dark)'
);

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (
      saved === 'light' ||
      saved === 'dark' ||
      saved === 'system'
    ) {
      return saved;
    }
  } catch {
    // Use the system preference if storage is unavailable.
  }

  return 'system';
}

let currentTheme: Theme = readTheme();

const listeners = new Set<() => void>();

function applyTheme() {
  const isDark =
    currentTheme === 'dark' ||
    (currentTheme === 'system' && media.matches);

  document.documentElement.classList.toggle(
    'dark',
    isDark
  );

  document.documentElement.style.colorScheme =
    isDark ? 'dark' : 'light';
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function setTheme(theme: Theme) {
  currentTheme = theme;

  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Theme selection still works for the current session.
  }

  applyTheme();
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getTheme(): Theme {
  return currentTheme;
}

function onSystemChange() {
  if (currentTheme === 'system') {
    applyTheme();
  }
}

function onStorageChange(event: StorageEvent) {
  if (
    event.key === STORAGE_KEY ||
    event.key === null
  ) {
    currentTheme = readTheme();
    applyTheme();
    notify();
  }
}

applyTheme();

media.addEventListener('change', onSystemChange);

window.addEventListener(
  'storage',
  onStorageChange
);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    media.removeEventListener(
      'change',
      onSystemChange
    );

    window.removeEventListener(
      'storage',
      onStorageChange
    );
  });
}

export function useTheme() {
  const theme = useSyncExternalStore(
    subscribe,
    getTheme,
    (): Theme => 'system'
  );

  return { theme, setTheme };
}
