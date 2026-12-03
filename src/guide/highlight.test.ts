import { describe, expect, it } from 'vitest';
import { highlight } from './highlight';

describe('highlight', () => {
  it('marks comments, strings, keywords and numbers', () => {
    const html = highlight("// note\nconst x = 'a' + 42;");
    expect(html).toContain('<span class="tok-comment">// note</span>');
    expect(html).toContain('<span class="tok-keyword">const</span>');
    expect(html).toContain('<span class="tok-string">&#39;a&#39;</span>'.replace(/&#39;/g, "'"));
    expect(html).toContain('<span class="tok-number">42</span>');
  });

  it('escapes markup everywhere, inside and outside tokens', () => {
    const html = highlight('const tag = "<script>"; a < b && c > d');
    expect(html).not.toMatch(/<script>/);
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('a &lt; b &amp;&amp; c &gt; d');
  });

  it('keeps keywords inside strings and comments as part of them', () => {
    expect(highlight('"return const"')).toBe('<span class="tok-string">"return const"</span>');
    expect(highlight('// return 1')).toBe('<span class="tok-comment">// return 1</span>');
  });

  it('does not highlight keywords inside identifiers', () => {
    expect(highlight('constant returned')).toBe('constant returned');
  });
});
