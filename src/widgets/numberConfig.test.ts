import { describe, expect, it } from 'vitest';
import { normalizeNumberConfig, numberConfigProblem } from './numberConfig';

describe('normalizeNumberConfig', () => {
  it('keeps valid settings', () => {
    expect(normalizeNumberConfig({ min: -5, max: 5, step: 0.5, value: 2 })).toEqual({
      min: -5,
      max: 5,
      step: 0.5,
      value: 2,
    });
  });

  it('swaps a reversed range and widens an empty one', () => {
    expect(normalizeNumberConfig({ min: 10, max: 0 })).toMatchObject({ min: 0, max: 10 });
    expect(normalizeNumberConfig({ min: 3, max: 3 })).toMatchObject({ min: 3, max: 4 });
  });

  it('replaces a zero or negative step and clamps the start value', () => {
    expect(normalizeNumberConfig({ step: 0 }).step).toBe(1);
    expect(normalizeNumberConfig({ step: -2 }).step).toBe(1);
    expect(normalizeNumberConfig({ min: 0, max: 10, value: 99 }).value).toBe(10);
    expect(normalizeNumberConfig({ min: 0, max: 10, value: -4 }).value).toBe(0);
  });

  it('uses sensible defaults when nothing is set', () => {
    expect(normalizeNumberConfig({})).toEqual({ min: 0, max: 100, step: 1, value: 0 });
  });
});

describe('numberConfigProblem', () => {
  it('explains invalid settings', () => {
    expect(numberConfigProblem({ min: 5, max: 5, step: 1, value: 5 })).toMatch(
      /Min must be less than max/,
    );
    expect(numberConfigProblem({ min: 0, max: 5, step: 0, value: 1 })).toMatch(
      /Step must be greater than 0/,
    );
    expect(numberConfigProblem({ min: 0, max: 5, step: 1, value: 9 })).toMatch(
      /Start must be between/,
    );
    expect(numberConfigProblem({ min: 0, max: 5, step: 1, value: 2 })).toBeNull();
  });
});
