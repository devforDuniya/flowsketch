import { describe, expect, it } from 'vitest';
import { parseDiagram } from '../persistence/schema';
import { buildTemplate, TEMPLATES } from './templates';

describe('templates', () => {
  it.each(TEMPLATES.map((t) => [t.name, t] as const))(
    '%s builds into a valid diagram',
    (_name, spec) => {
      const doc = buildTemplate(spec);
      expect(parseDiagram(doc).ok).toBe(true);
      expect(doc.nodeOrder).toHaveLength(spec.nodes.length);
      expect(Object.keys(doc.edges)).toHaveLength(spec.edges.length);
    },
  );

  it.each(TEMPLATES.map((t) => [t.name, t] as const))(
    '%s lays out without overlapping nodes',
    (_name, spec) => {
      const nodes = Object.values(buildTemplate(spec).nodes);
      for (const a of nodes) {
        for (const b of nodes) {
          if (a === b) continue;
          const overlap =
            a.x < b.x + b.width &&
            b.x < a.x + a.width &&
            a.y < b.y + b.height &&
            b.y < a.y + a.height;
          expect(overlap, `${a.label} overlaps ${b.label}`).toBe(false);
        }
      }
    },
  );

  function template(id: string) {
    const spec = TEMPLATES.find((t) => t.id === id);
    if (!spec) throw new Error(`no template ${id}`);
    return buildTemplate(spec);
  }

  it('flows left to right in LR templates and top to bottom in TB templates', () => {
    const funnel = template('signup-funnel');
    expect(funnel.nodes.landing?.x ?? 0).toBeLessThan(funnel.nodes.dashboard?.x ?? 0);
    const triage = template('support-triage');
    expect(triage.nodes.ticket?.y ?? 0).toBeLessThan(triage.nodes.resolved?.y ?? 0);
  });

  it('has unique ids and real, non-placeholder copy', () => {
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
    for (const t of TEMPLATES) {
      expect(t.description).not.toMatch(/lorem|ipsum|todo/i);
      for (const node of t.nodes) expect(node.label.trim()).not.toBe('');
    }
  });
});
