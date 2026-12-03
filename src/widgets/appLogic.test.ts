import { describe, expect, it } from 'vitest';
import { evaluateArithmetic, highlightJson } from './appLogic';

describe('evaluateArithmetic', () => {
  it.each([
    ['6×7', 42],
    ['1+2*3', 7],
    ['(1+2)*3', 9],
    ['10÷4', 2.5],
    ['−3+5', 2],
    ['-(2+3)*2', -10],
    ['50%', 0.5],
    ['200*15%', 30],
    ['0.1+0.2', 0.3],
    ['.5*4', 2],
  ])('evaluates %s = %d', (expression, expected) => {
    expect(evaluateArithmetic(expression)).toBe(expected);
  });

  it.each(['', '1+', '(1+2', '2**3', 'alert(1)', '1/0', '1..2'])(
    'returns null for %j',
    (expression) => {
      expect(evaluateArithmetic(expression)).toBeNull();
    },
  );
});

describe('highlightJson', () => {
  it('pretty-prints with token classes and escapes markup', () => {
    const html = highlightJson({ name: '<b>x</b>', n: 3, ok: true, none: null });
    expect(html).toContain('<span class="j-key">"name":</span>');
    expect(html).toContain('<span class="j-string">"&lt;b&gt;x&lt;/b&gt;"</span>');
    expect(html).toContain('<span class="j-number">3</span>');
    expect(html).toContain('<span class="j-boolean">true</span>');
    expect(html).toContain('<span class="j-null">null</span>');
    expect(html).not.toContain('<b>');
  });
});

describe('injection via toString()', () => {
  it('both functions are self-contained and survive re-evaluation', () => {
    // Re-evaluating the source is exactly how the widget iframes receive these functions.
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const reviveEval = new Function(
      `return (${evaluateArithmetic.toString()})`,
    ) as () => typeof evaluateArithmetic;
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const reviveJson = new Function(
      `return (${highlightJson.toString()})`,
    ) as () => typeof highlightJson;
    expect(reviveEval()('6×7')).toBe(42);
    expect(reviveJson()(1)).toBe('<span class="j-number">1</span>');
  });
});
