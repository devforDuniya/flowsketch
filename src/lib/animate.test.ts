import { describe, expect, it } from 'vitest';
import { animate, easeInOutCubic, easeOutCubic, lerp } from './animate';

function fakeClock() {
  let time = 0;
  const callbacks = new Map<number, FrameRequestCallback>();
  let next = 1;
  return {
    now: () => time,
    requestFrame: (callback: FrameRequestCallback) => {
      callbacks.set(next, callback);
      return next++;
    },
    cancelFrame: (handle: number) => {
      callbacks.delete(handle);
    },
    advance(ms: number) {
      time += ms;
      const pending = [...callbacks.values()];
      callbacks.clear();
      for (const callback of pending) callback(time);
    },
  };
}

describe('easings', () => {
  it('start at 0, end at 1 and are monotonic', () => {
    for (const ease of [easeInOutCubic, easeOutCubic]) {
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
      for (let t = 0; t < 1; t += 0.05) expect(ease(t + 0.05)).toBeGreaterThanOrEqual(ease(t));
    }
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5);
  });

  it('lerp interpolates linearly', () => {
    expect(lerp(10, 20, 0.25)).toBe(12.5);
  });
});

describe('animate', () => {
  it('reports eased progress over time and completes on schedule', () => {
    const clock = fakeClock();
    const frames: number[] = [];
    let completed = false;
    animate({
      duration: 100,
      easing: (t) => t,
      onFrame: (p) => frames.push(p),
      onComplete: () => (completed = true),
      ...clock,
    });
    clock.advance(25);
    clock.advance(25);
    expect(frames).toEqual([0.25, 0.5]);
    clock.advance(60);
    expect(frames.at(-1)).toBe(1);
    expect(completed).toBe(true);
  });

  it('finish() jumps to the end once and stops scheduling frames', () => {
    const clock = fakeClock();
    const frames: number[] = [];
    let completions = 0;
    const finish = animate({
      duration: 1000,
      onFrame: (p) => frames.push(p),
      onComplete: () => completions++,
      ...clock,
    });
    clock.advance(10);
    finish();
    finish();
    clock.advance(1000);
    expect(frames.at(-1)).toBe(1);
    expect(frames.filter((p) => p === 1)).toHaveLength(1);
    expect(completions).toBe(1);
  });
});
