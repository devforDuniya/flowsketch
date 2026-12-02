import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { browserStorage, type KeyValueStorage } from '../persistence/storage';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'flowsketch:theme';

export interface ThemeStore {
  preference: ThemePreference;
  /** What's actually shown: the preference, or the OS setting when it's "system". */
  resolved: ResolvedTheme;
  /** Explicitly choose the opposite of what's showing now. */
  toggle: () => void;
  setPreference: (preference: ThemePreference) => void;
}

function readPreference(storage: KeyValueStorage | null): ThemePreference {
  try {
    const value = storage?.getItem(THEME_STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

/** The slice of MediaQueryList the store needs; a real MediaQueryList satisfies it. */
export interface DarkModeQuery {
  readonly matches: boolean;
  addEventListener(type: 'change', listener: () => void): void;
}

export interface ThemeEnvironment {
  storage: KeyValueStorage | null;
  /** matchMedia('(prefers-color-scheme: dark)'), or null where unsupported. */
  darkQuery: DarkModeQuery | null;
  root: { classList: Pick<DOMTokenList, 'toggle'>; style: { colorScheme: string } };
}

/**
 * Theme state plus its side effects: the `.dark` class on <html> (which
 * Tailwind's dark: variant keys off), color-scheme for native controls, the
 * saved preference, and live tracking of the OS setting while on "system".
 * index.html applies the same logic inline before first paint, so there is
 * no flash of the wrong theme.
 */
export function createThemeStore({ storage, darkQuery, root }: ThemeEnvironment) {
  const systemTheme = (): ResolvedTheme => (darkQuery?.matches ? 'dark' : 'light');
  const resolve = (preference: ThemePreference): ResolvedTheme =>
    preference === 'system' ? systemTheme() : preference;
  const apply = (theme: ResolvedTheme) => {
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
  };

  const initial = readPreference(storage);
  apply(resolve(initial));

  const store = createStore<ThemeStore>()((set, get) => ({
    preference: initial,
    resolved: resolve(initial),

    setPreference(preference) {
      const resolved = resolve(preference);
      apply(resolved);
      set({ preference, resolved });
      try {
        storage?.setItem(THEME_STORAGE_KEY, preference);
      } catch {
        // Not being able to remember the theme is harmless.
      }
    },

    toggle() {
      get().setPreference(get().resolved === 'dark' ? 'light' : 'dark');
    },
  }));

  darkQuery?.addEventListener('change', () => {
    if (store.getState().preference !== 'system') return;
    const resolved = systemTheme();
    apply(resolved);
    store.setState({ resolved });
  });

  return store;
}

export type ThemeStoreApi = ReturnType<typeof createThemeStore>;

function browserEnvironment(): ThemeEnvironment {
  return {
    storage: browserStorage(),
    darkQuery:
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null,
    root: document.documentElement,
  };
}

export const themeStore = createThemeStore(browserEnvironment());

export function useThemeStore<T>(selector: (state: ThemeStore) => T): T {
  return useStore(themeStore, selector);
}
