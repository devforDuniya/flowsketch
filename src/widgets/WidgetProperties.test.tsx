import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import EditorPage from '../editor/EditorPage';
import { documentStore } from '../store/documentStore';
import { uiStore } from '../store/uiStore';
import { resetStores } from '../test/resetStores';
import { widgetDocument } from './apps';

beforeEach(resetStores);

function addSelected(spec: Record<string, unknown> & { type: 'number' | 'script' }) {
  const id = documentStore.getState().addNode({
    center: { x: 0, y: 0 },
    label: 'W',
    size: { width: 288, height: 200 },
    widget: spec,
  });
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
  act(() => {
    uiStore.getState().selectOnly([id]);
  });
  return id;
}

const widgetOf = (id: string) => documentStore.getState().doc.nodes[id]?.widget;
const nodeOf = (id: string) => documentStore.getState().doc.nodes[id];

describe('Number widget settings', () => {
  it('refuses a range where min is not below max, explaining why', async () => {
    const user = userEvent.setup();
    const id = addSelected({ type: 'number', min: 0, max: 10, step: 1, value: 5 });
    const min = screen.getByRole('spinbutton', { name: 'Min' });
    await user.clear(min);
    await user.type(min, '50{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent('Min must be less than max.');
    expect(widgetOf(id)?.min).toBe(0);
  });

  it('saves a valid change', async () => {
    const user = userEvent.setup();
    const id = addSelected({ type: 'number', min: 0, max: 10, step: 1, value: 5 });
    const max = screen.getByRole('spinbutton', { name: 'Max' });
    await user.clear(max);
    await user.type(max, '20{Enter}');
    expect(widgetOf(id)?.max).toBe(20);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('renders a usable slider even from bad settings in an imported file', () => {
    const html = widgetDocument({ type: 'number', min: 10, max: 0, step: -1, value: 99 });
    expect(html).toContain('{"min":0,"max":10,"step":1,"value":10}');
  });
});

describe('widget size', () => {
  it('cannot be made smaller than 160 × 120', async () => {
    const user = userEvent.setup();
    const id = addSelected({ type: 'script', code: 'return 1;' });
    const width = screen.getByRole('spinbutton', { name: 'Width' });
    const height = screen.getByRole('spinbutton', { name: 'Height' });
    await user.clear(width);
    await user.type(width, '20{Enter}');
    await user.clear(height);
    await user.type(height, '20{Enter}');
    expect(nodeOf(id)).toMatchObject({ width: 160, height: 120 });
  });
});
