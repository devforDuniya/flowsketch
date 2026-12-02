import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { resetStores } from '../../test/resetStores';
import EditorPage from '../EditorPage';

beforeEach(resetStores);

function setup() {
  const { addNode, connect } = documentStore.getState();
  const a = addNode({ center: { x: 80, y: 32 }, label: 'Alpha' });
  const b = addNode({ center: { x: 480, y: 32 }, label: 'Beta', fill: 'blue' });
  const edge = connect({ source: a, sourcePort: 'right', target: b, targetPort: 'left' });
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
  return { a, b, edge: edge ?? '' };
}

const select = (nodes: string[], edges: string[] = []) => {
  act(() => {
    uiStore.getState().setSelection(nodes, edges);
  });
};
const node = (id: string) => documentStore.getState().doc.nodes[id];
const panel = () => screen.getByRole('complementary', { name: 'Properties' });

describe('properties panel', () => {
  it('is hidden when nothing is selected', () => {
    setup();
    expect(screen.queryByRole('complementary', { name: 'Properties' })).not.toBeInTheDocument();
  });

  it('changes the shape of every selected node in one undo step', async () => {
    const user = userEvent.setup();
    const { a, b } = setup();
    select([a, b]);
    const before = documentStore.getState().past.length;
    await user.click(within(panel()).getByRole('radio', { name: 'Diamond' }));
    expect(node(a)?.shape).toBe('diamond');
    expect(node(b)?.shape).toBe('diamond');
    expect(documentStore.getState().past).toHaveLength(before + 1);
  });

  it('shows "mixed" when the selected nodes differ, with no option checked', () => {
    const { a, b } = setup();
    select([a, b]);
    expect(within(panel()).getByRole('group', { name: 'Fill (mixed)' })).toBeInTheDocument();
    expect(within(panel()).queryByRole('radio', { name: 'Blue', checked: true })).toBeNull();
  });

  it('sets the fill colour from the accessible palette', async () => {
    const user = userEvent.setup();
    const { a } = setup();
    select([a]);
    await user.click(within(panel()).getByRole('radio', { name: 'Green' }));
    expect(node(a)?.fill).toBe('green');
    expect(within(panel()).getByRole('radio', { name: 'Green' })).toBeChecked();
  });

  it('arrow keys move through a radio group without nudging the selected nodes', async () => {
    const user = userEvent.setup();
    const { a } = setup();
    select([a]);
    await user.click(within(panel()).getByRole('radio', { name: 'Rectangle' }));
    expect(node(a)?.shape).toBe('rect');
    // Order is Rectangle → Rounded rectangle → Ellipse → Diamond.
    await user.keyboard('{ArrowRight}');
    expect(node(a)).toMatchObject({ shape: 'rounded', x: 0, y: 0 });
  });

  it('edits the label of a single node, committing on Enter as one step', async () => {
    const user = userEvent.setup();
    const { a } = setup();
    select([a]);
    const input = within(panel()).getByRole('textbox', { name: 'Label' });
    await user.clear(input);
    await user.type(input, 'Checkout{Enter}');
    expect(node(a)?.label).toBe('Checkout');
  });

  it('resizes nodes, clamped to the allowed range', async () => {
    const user = userEvent.setup();
    const { a } = setup();
    select([a]);
    const width = within(panel()).getByRole('spinbutton', { name: 'Width' });
    await user.clear(width);
    await user.type(width, '9999{Enter}');
    expect(node(a)?.width).toBe(4096);
  });

  it('reverses a selected edge', async () => {
    const user = userEvent.setup();
    const { a, b, edge } = setup();
    select([], [edge]);
    expect(within(panel()).getByRole('heading', { name: '1 edge' })).toBeInTheDocument();
    await user.click(within(panel()).getByRole('button', { name: 'Reverse direction' }));
    expect(documentStore.getState().doc.edges[edge]).toMatchObject({ source: b, target: a });
  });

  it('deletes the selection', async () => {
    const user = userEvent.setup();
    const { a, b } = setup();
    select([a]);
    await user.click(within(panel()).getByRole('button', { name: 'Delete' }));
    expect(documentStore.getState().doc.nodeOrder).toEqual([b]);
    expect(screen.queryByRole('complementary', { name: 'Properties' })).not.toBeInTheDocument();
  });
});
