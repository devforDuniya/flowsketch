import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import EditorPage from '../editor/EditorPage';
import { docContentBounds } from '../model/doc';
import { documentStore } from '../store/documentStore';
import { uiStore } from '../store/uiStore';
import { resetStores } from '../test/resetStores';
import { INSERT_GAP, insertTemplate } from './insertTemplate';
import { TEMPLATES } from './templates';

beforeEach(resetStores);

function renderEditor() {
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
}

const funnel = TEMPLATES[0];

describe('insertTemplate', () => {
  it('inserts every node and edge as one undo step and selects the new nodes', () => {
    if (!funnel) throw new Error('missing template');
    const before = documentStore.getState().past.length;
    const { nodeIds, edgeIds } = insertTemplate(funnel);
    expect(nodeIds).toHaveLength(funnel.nodes.length);
    expect(edgeIds).toHaveLength(funnel.edges.length);
    expect([...uiStore.getState().selectedNodeIds].sort()).toEqual([...nodeIds].sort());
    expect(documentStore.getState().past).toHaveLength(before + 1);
    documentStore.getState().undo();
    expect(documentStore.getState().doc.nodeOrder).toHaveLength(0);
  });

  it('places the template to the right of existing content, top-aligned', () => {
    if (!funnel) throw new Error('missing template');
    documentStore.getState().addNode({ center: { x: 100, y: 100 } });
    const existing = docContentBounds(documentStore.getState().doc);
    const { nodeIds } = insertTemplate(funnel);
    const { doc } = documentStore.getState();
    const xs = nodeIds.map((id) => doc.nodes[id]?.x ?? 0);
    const ys = nodeIds.map((id) => doc.nodes[id]?.y ?? 0);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(
      (existing?.x ?? 0) + (existing?.width ?? 0) + INSERT_GAP - 1,
    );
    expect(Math.min(...ys)).toBeCloseTo(existing?.y ?? 0, 0);
  });

  it('staggers entrance animations along the flow, edges after their nodes', () => {
    if (!funnel) throw new Error('missing template');
    const { nodeIds, edgeIds } = insertTemplate(funnel);
    const { entering } = uiStore.getState();
    const delays = nodeIds.map((id) => entering.get(id) ?? -1);
    expect(new Set(delays).size).toBe(nodeIds.length);
    const edge = documentStore.getState().doc.edges[edgeIds[0] ?? ''];
    expect(entering.get(edgeIds[0] ?? '') ?? 0).toBeGreaterThan(
      entering.get(edge?.source ?? '') ?? 0,
    );
  });
});

describe('templates dialog', () => {
  it('opens from the empty-state button and inserts the chosen template', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Start from a template' }));
    const dialog = screen.getByRole('dialog', { name: 'Start from a template' });
    const cards = within(dialog).getAllByRole('button', { name: /steps/ });
    expect(cards).toHaveLength(TEMPLATES.length);
    await user.click(within(dialog).getByRole('button', { name: /CI\/CD pipeline/ }));
    expect(documentStore.getState().doc.nodeOrder).toHaveLength(9);
    expect(uiStore.getState().templatesOpen).toBe(false);
  });

  it('opens with T and from the studio rail', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.keyboard('t');
    expect(uiStore.getState().templatesOpen).toBe(true);
    act(() => {
      uiStore.getState().setTemplatesOpen(false);
    });
    await user.click(screen.getByRole('button', { name: 'Templates' }));
    expect(uiStore.getState().templatesOpen).toBe(true);
  });

  it('marks inserted nodes with the entrance animation', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Start from a template' }));
    await user.click(screen.getByRole('button', { name: /Support triage/ }));
    expect(document.querySelectorAll('.fs-node-enter')).toHaveLength(7);
    expect(document.querySelectorAll('.fs-edge-enter')).toHaveLength(8);
  });
});
