import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmptyDoc } from '../model/doc';
import type { DiagramDoc } from '../model/types';
import { loadDiagram, saveDiagram, STORAGE_KEY, type KeyValueStorage } from './storage';

function memoryStorage(
  initial: Record<string, string> = {},
): KeyValueStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

const sample: DiagramDoc = {
  version: 2,
  nodes: {
    a: {
      id: 'a',
      x: 0,
      y: 0,
      width: 160,
      height: 64,
      label: 'Start',
      shape: 'rounded',
      fill: 'blue',
    },
  },
  nodeOrder: ['a'],
  edges: {},
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('loadDiagram', () => {
  it('returns an empty diagram when nothing is saved', () => {
    expect(loadDiagram(memoryStorage())).toEqual(createEmptyDoc());
  });

  it('returns an empty diagram when storage is unavailable', () => {
    expect(loadDiagram(null)).toEqual(createEmptyDoc());
  });

  it('restores a valid saved diagram', () => {
    expect(loadDiagram(memoryStorage({ [STORAGE_KEY]: JSON.stringify(sample) }))).toEqual(sample);
  });

  it('falls back to empty and logs a warning when the saved text is not JSON', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(loadDiagram(memoryStorage({ [STORAGE_KEY]: '{oops' }))).toEqual(createEmptyDoc());
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/invalid.*\n.*not valid JSON/s));
  });

  it('falls back to empty and logs a warning when the saved diagram fails validation', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const broken = { ...sample, nodeOrder: ['a', 'ghost'] };
    expect(loadDiagram(memoryStorage({ [STORAGE_KEY]: JSON.stringify(broken) }))).toEqual(
      createEmptyDoc(),
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('unknown node "ghost"'));
  });

  it('falls back to empty and logs a warning when reading storage throws', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const throwing: KeyValueStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => undefined,
    };
    expect(loadDiagram(throwing)).toEqual(createEmptyDoc());
    expect(warn).toHaveBeenCalledOnce();
  });
});

describe('saveDiagram', () => {
  it('stores the diagram as JSON under the FlowSketch key', () => {
    const storage = memoryStorage();
    expect(saveDiagram(storage, sample)).toBe(true);
    expect(JSON.parse(storage.data[STORAGE_KEY] ?? 'null')).toEqual(sample);
  });

  it('returns false and warns instead of throwing when storage is full', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const full: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      },
    };
    expect(saveDiagram(full, sample)).toBe(false);
    expect(warn).toHaveBeenCalledOnce();
  });

  it('round-trips through loadDiagram', () => {
    const storage = memoryStorage();
    saveDiagram(storage, sample);
    expect(loadDiagram(storage)).toEqual(sample);
  });
});
