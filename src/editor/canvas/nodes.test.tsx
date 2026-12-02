import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { documentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { viewportStore } from '../../store/viewportStore';
import { resetStores } from '../../test/resetStores';
import { MemoryRouter } from 'react-router-dom';
import EditorPageComponent from '../EditorPage';

function EditorPage() {
  return (
    <MemoryRouter>
      <EditorPageComponent />
    </MemoryRouter>
  );
}

beforeEach(resetStores);

function onlyNode() {
  const nodes = Object.values(documentStore.getState().doc.nodes);
  expect(nodes).toHaveLength(1);
  const [node] = nodes;
  if (!node) throw new Error('unreachable');
  return node;
}

describe('creating nodes', () => {
  it('shows a hint while the diagram is empty, and hides it once a node exists', () => {
    render(<EditorPage />);
    expect(screen.getByText('Double-click anywhere to add a node')).toBeInTheDocument();
    fireEvent.doubleClick(screen.getByTestId('canvas'), { clientX: 200, clientY: 100 });
    expect(screen.queryByText('Double-click anywhere to add a node')).not.toBeInTheDocument();
  });

  it('double-clicking empty space creates a node centred at that point and selects it', () => {
    render(<EditorPage />);
    fireEvent.doubleClick(screen.getByTestId('canvas'), { clientX: 200, clientY: 100 });
    const node = onlyNode();
    expect(node.x + node.width / 2).toBe(200);
    expect(node.y + node.height / 2).toBe(100);
    expect(uiStore.getState().selectedNodeIds.has(node.id)).toBe(true);
    expect(document.querySelector(`[data-node-id="${node.id}"]`)).toHaveAttribute('data-selected');
  });

  it('places the node in world coordinates when the view is panned and zoomed', () => {
    viewportStore.setState({ viewport: { x: 100, y: 50, zoom: 2 } });
    render(<EditorPage />);
    fireEvent.doubleClick(screen.getByTestId('canvas'), { clientX: 300, clientY: 250 });
    const node = onlyNode();
    // world = (screen - offset) / zoom = (100, 100)
    expect(node.x + node.width / 2).toBe(100);
    expect(node.y + node.height / 2).toBe(100);
  });

  it('snaps the new node centre to the 16px grid when snapping is on', () => {
    uiStore.setState({ snapToGrid: true });
    render(<EditorPage />);
    fireEvent.doubleClick(screen.getByTestId('canvas'), { clientX: 203, clientY: 90 });
    const node = onlyNode();
    expect(node.x + node.width / 2).toBe(208);
    expect(node.y + node.height / 2).toBe(96);
  });

  it('double-clicking an existing node does not create another one', () => {
    render(<EditorPage />);
    fireEvent.doubleClick(screen.getByTestId('canvas'), { clientX: 200, clientY: 100 });
    const node = onlyNode();
    const element = document.querySelector(`[data-node-id="${node.id}"]`);
    if (!element) throw new Error('node not rendered');
    fireEvent.doubleClick(element, { clientX: 200, clientY: 100 });
    expect(Object.keys(documentStore.getState().doc.nodes)).toHaveLength(1);
  });

  it('renders each shape with the right SVG element', () => {
    const { addNode } = documentStore.getState();
    addNode({ center: { x: 0, y: 0 }, shape: 'rect', label: 'R' });
    addNode({ center: { x: 0, y: 0 }, shape: 'rounded', label: 'RR' });
    addNode({ center: { x: 0, y: 0 }, shape: 'ellipse', label: 'E' });
    addNode({ center: { x: 0, y: 0 }, shape: 'diamond', label: 'D' });
    render(<EditorPage />);
    expect(screen.getByLabelText('Node: R').querySelector('rect:not([rx])')).not.toBeNull();
    expect(screen.getByLabelText('Node: RR').querySelector('rect[rx="12"]')).not.toBeNull();
    expect(screen.getByLabelText('Node: E').querySelector('ellipse')).not.toBeNull();
    expect(screen.getByLabelText('Node: D').querySelector('polygon')).not.toBeNull();
  });

  it('clicking empty space clears the selection', () => {
    render(<EditorPage />);
    const canvas = screen.getByTestId('canvas');
    fireEvent.doubleClick(canvas, { clientX: 200, clientY: 100 });
    fireEvent.pointerDown(canvas, { button: 0, pointerId: 1, clientX: 600, clientY: 500 });
    // Cleared on release: until then the press might still become a marquee drag.
    expect(uiStore.getState().selectedNodeIds.size).toBe(1);
    fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 600, clientY: 500 });
    expect(uiStore.getState().selectedNodeIds.size).toBe(0);
  });
});
