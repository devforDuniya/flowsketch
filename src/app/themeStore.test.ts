import { describe, expect, it } from 'vitest';
import { createThemeStore, THEME_STORAGE_KEY, type ThemeEnvironment } from './themeStore';

function environment(saved: string | null, osDark: boolean) {
  const data: Record<string, string> = saved === null ? {} : { [THEME_STORAGE_KEY]: saved };
  const listeners: (() => void)[] = [];
  const classes = new Set<string>();
  const env = {
    storage: {
      getItem: (key: string) => data[key] ?? null,
      setItem: (key: string, value: string) => {
        data[key] = value;
      },
    },
    darkQuery: {
      matches: osDark,
      addEventListener: (_type: 'change', listener: () => void) => {
        listeners.push(listener);
      },
    },
    root: {
      classList: {
        toggle: (name: string, force?: boolean) => {
          if (force) classes.add(name);
          else classes.delete(name);
          return Boolean(force);
        },
      },
      style: { colorScheme: '' },
    },
  } satisfies ThemeEnvironment;
  const changeOs = (dark: boolean) => {
    env.darkQuery.matches = dark;
    for (const listener of listeners) listener();
  };
  return { env, data, classes, changeOs };
}

describe('theme store', () => {
  it('follows the OS setting when nothing is saved', () => {
    const { env, classes } = environment(null, true);
    const store = createThemeStore(env);
    expect(store.getState()).toMatchObject({ preference: 'system', resolved: 'dark' });
    expect(classes.has('dark')).toBe(true);
    expect(env.root.style.colorScheme).toBe('dark');
  });

  it('uses a saved explicit preference over the OS setting', () => {
    const { env, classes } = environment('light', true);
    const store = createThemeStore(env);
    expect(store.getState().resolved).toBe('light');
    expect(classes.has('dark')).toBe(false);
  });

  it('ignores garbage in storage', () => {
    const { env } = environment('purple', false);
    expect(createThemeStore(env).getState().preference).toBe('system');
  });

  it('toggle switches to the opposite theme, applies it and remembers it', () => {
    const { env, data, classes } = environment(null, false);
    const store = createThemeStore(env);
    store.getState().toggle();
    expect(store.getState()).toMatchObject({ preference: 'dark', resolved: 'dark' });
    expect(classes.has('dark')).toBe(true);
    expect(data[THEME_STORAGE_KEY]).toBe('dark');
  });

  it('tracks OS changes live while on "system", but not after an explicit choice', () => {
    const { env, changeOs } = environment(null, false);
    const store = createThemeStore(env);
    changeOs(true);
    expect(store.getState().resolved).toBe('dark');
    store.getState().setPreference('light');
    changeOs(true);
    expect(store.getState().resolved).toBe('light');
  });
});
