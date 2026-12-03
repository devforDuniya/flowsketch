import { describe, expect, it } from 'vitest';
import { CUSTOM_CSP, jsonForScript, STRICT_CSP, widgetDocument } from './apps';
import { WIDGET_TYPES, type WidgetSpec } from './types';

function documentOf(spec: WidgetSpec): string {
  const html = widgetDocument(spec);
  if (html === null) throw new Error(`${spec.type} has no document`);
  return html;
}

describe('widgetDocument', () => {
  it('builds a document for every iframe app, and none for scripts and web pages', () => {
    for (const type of WIDGET_TYPES) {
      const html = widgetDocument({ type });
      if (type === 'script' || type === 'url') expect(html).toBeNull();
      else expect(html).toMatch(/^<!doctype html>/);
    }
  });

  it('gives built-in apps a strict CSP (no network, no eval) and custom apps https access', () => {
    expect(documentOf({ type: 'calculator' })).toContain(`content="${STRICT_CSP}"`);
    expect(STRICT_CSP).not.toMatch(/unsafe-eval|connect-src/);
    expect(documentOf({ type: 'html', html: '<p>hi</p>' })).toContain(`content="${CUSTOM_CSP}"`);
    expect(CUSTOM_CSP).toContain('connect-src https:');
  });

  it('injects the FlowSketch SDK into every app', () => {
    for (const type of ['calculator', 'number', 'text', 'display', 'chart', 'html'] as const) {
      expect(documentOf({ type })).toContain('window.flowsketch = {');
    }
  });

  it('embeds configuration so that it cannot break out of the script', () => {
    const attack = '</script><script>alert(1)</script>';
    const html = documentOf({ type: 'text', text: attack });
    expect(html).not.toContain(attack);
    expect(html).toContain('\\u003c/script>');
  });

  it('puts the user’s custom app markup in the body', () => {
    expect(documentOf({ type: 'html', html: '<button id="go">Go</button>' })).toContain(
      '<button id="go">Go</button>',
    );
  });

  it('uses the configured number range and starting value', () => {
    const html = documentOf({ type: 'number', min: 5, max: 9, step: 2, value: 7 });
    expect(html).toContain('{"min":5,"max":9,"step":2,"value":7}');
  });
});

describe('jsonForScript', () => {
  it('escapes characters that could end an inline script or a JS string', () => {
    expect(jsonForScript('</script>\u2028')).toBe('"\\u003c/script>\\u2028"');
  });
});
