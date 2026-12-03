import { describe, expect, it } from 'vitest';
import { markdownToHtml } from './markdown';
import {
  checkValue,
  messageToWidget,
  parseWidgetMessage,
  previewValue,
  PROTOCOL,
} from './protocol';
import { checkEmbedUrl } from './urlPolicy';

const envelope = { protocol: PROTOCOL, version: 1 };

describe('parseWidgetMessage', () => {
  it('accepts ready and output messages with sendable values', () => {
    expect(parseWidgetMessage({ ...envelope, type: 'ready' })).toEqual({ type: 'ready' });
    expect(parseWidgetMessage({ ...envelope, type: 'output', value: { total: 42 } })).toEqual({
      type: 'output',
      value: { total: 42 },
    });
  });

  it('ignores messages that are not FlowSketch protocol messages', () => {
    for (const data of [
      null,
      'hello',
      { type: 'output', value: 1 },
      { ...envelope, version: 9, type: 'ready' },
      { ...envelope, type: 'hack' },
    ]) {
      expect(parseWidgetMessage(data)).toBeNull();
    }
  });

  it('drops outputs that cannot travel along a wire', () => {
    expect(parseWidgetMessage({ ...envelope, type: 'output', value: undefined })).toBeNull();
    expect(
      parseWidgetMessage({ ...envelope, type: 'output', value: 'x'.repeat(300_000) }),
    ).toBeNull();
  });

  it('wraps outgoing messages in the protocol envelope', () => {
    expect(messageToWidget({ type: 'theme', theme: 'dark' })).toEqual({
      ...envelope,
      type: 'theme',
      theme: 'dark',
    });
  });
});

describe('checkValue', () => {
  it('accepts JSON values', () => {
    for (const value of [0, -1.5, 'text', true, null, [1, 2], { a: { b: [1] } }]) {
      expect(checkValue(value).ok).toBe(true);
    }
  });

  it('rejects undefined, NaN, Infinity, functions and cycles', () => {
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    for (const value of [undefined, Number.NaN, Infinity, { n: -Infinity }, () => 1, cycle]) {
      expect(checkValue(value).ok).toBe(false);
    }
  });
});

describe('previewValue', () => {
  it('summarises values for badges', () => {
    expect(previewValue(42)).toBe('42');
    expect(previewValue(1 / 3)).toBe('0.333333');
    expect(previewValue('  multi\nline  ')).toBe('multi line');
    expect(previewValue([1, 2, 3])).toBe('[3 items]');
    expect(previewValue({ a: 1, b: 2 })).toBe('{a, b}');
    expect(previewValue('x'.repeat(50), 10)).toBe(`${'x'.repeat(9)}…`);
  });
});

describe('checkEmbedUrl', () => {
  const app = 'https://flowsketch.example';

  it('accepts https pages on other origins', () => {
    const result = checkEmbedUrl(' https://en.wikipedia.org/wiki/Flowchart ', app);
    expect(result.ok && result.url.hostname).toBe('en.wikipedia.org');
  });

  it.each([
    ['javascript:alert(1)', /Only https/],
    ['http://example.com', /Only https/],
    ['data:text/html,<b>x</b>', /Only https/],
    ['not a url', /valid URL/],
    ['', /Enter a URL/],
  ])('rejects %s', (url, message) => {
    const result = checkEmbedUrl(url, app);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(message);
  });

  it('refuses to embed FlowSketch itself, which would escape the sandbox', () => {
    const result = checkEmbedUrl('https://flowsketch.example/editor', app);
    expect(!result.ok && result.error).toMatch(/escape the sandbox/);
  });
});

describe('markdownToHtml', () => {
  it('renders headings, emphasis, code, lists and links', () => {
    const html = markdownToHtml(
      '# Summary\nRevenue is **up** and *steady*, see `q3.csv`.\n\n- North\n- South\n\n1. Plan\n2. Ship\n\n[Report](https://example.com/r)',
    );
    expect(html).toContain('<h1>Summary</h1>');
    expect(html).toContain('<strong>up</strong>');
    expect(html).toContain('<em>steady</em>');
    expect(html).toContain('<code>q3.csv</code>');
    expect(html).toContain('<ul><li>North</li><li>South</li></ul>');
    expect(html).toContain('<ol><li>Plan</li><li>Ship</li></ol>');
    expect(html).toContain(
      '<a href="https://example.com/r" target="_blank" rel="noopener noreferrer">Report</a>',
    );
  });

  it('escapes HTML so text can never inject markup', () => {
    const html = markdownToHtml('<img src=x onerror=alert(1)> **<script>bad()</script>**');
    expect(html).not.toMatch(/<img|<script/);
    expect(html).toContain('&lt;script&gt;');
  });

  it('only links http(s) URLs', () => {
    expect(markdownToHtml('[click](javascript:alert(1))')).not.toContain('<a ');
  });

  it('renders fenced code blocks verbatim and escaped', () => {
    expect(markdownToHtml('```\nconst a = 1 < 2;\n```')).toBe(
      '<pre><code>const a = 1 &lt; 2;</code></pre>',
    );
  });

  it('is self-contained, so it still works after toString() and re-evaluation', () => {
    // Re-evaluating the source is the point of this test: it's how the Display iframe gets the function.
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const revive = new Function(
      `return (${markdownToHtml.toString()})`,
    ) as () => typeof markdownToHtml;
    const revived = revive();
    expect(revived('**ok**')).toBe('<p><strong>ok</strong></p>');
  });
});

describe('checkValue messages', () => {
  it('explains NaN and Infinity in plain terms', () => {
    const result = checkValue(Number.NaN);
    expect(!result.ok && result.error).toMatch(/NaN or Infinity.*Is an input missing/);
  });
});
