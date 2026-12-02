import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as DownloadModule from '../export/download';
import { exportJson } from '../export/jsonExport';
import type { DiagramDoc } from '../model/types';
import { documentStore } from '../store/documentStore';
import { uiStore } from '../store/uiStore';
import { resetStores } from '../test/resetStores';
import EditorPage from './EditorPage';

const downloads = vi.hoisted(() => [] as { blob: Blob; filename: string }[]);
vi.mock('../export/download', async (importOriginal) => {
  const actual = await importOriginal<typeof DownloadModule>();
  return {
    ...actual,
    downloadBlob: (blob: Blob, filename: string) => {
      downloads.push({ blob, filename });
    },
  };
});

beforeEach(() => {
  resetStores();
  downloads.length = 0;
});

const imported: DiagramDoc = {
  version: 1,
  nodes: {
    x: {
      id: 'x',
      x: 0,
      y: 0,
      width: 160,
      height: 64,
      label: 'Imported',
      shape: 'ellipse',
      fill: 'green',
    },
  },
  nodeOrder: ['x'],
  edges: {},
};

function renderEditor() {
  render(
    <MemoryRouter>
      <EditorPage />
    </MemoryRouter>,
  );
}

async function chooseFile(contents: string, name = 'diagram.json') {
  const user = userEvent.setup();
  await user.upload(
    screen.getByTestId('import-input'),
    new File([contents], name, { type: 'application/json' }),
  );
}

describe('importing JSON', () => {
  it('replaces the diagram with a valid file, as one undoable step, and confirms it', async () => {
    documentStore.getState().addNode({ center: { x: 0, y: 0 }, label: 'Old' });
    renderEditor();
    const before = documentStore.getState().doc;
    await chooseFile(exportJson(imported));
    // (The toolbar's zoom <output> is also an implicit status region, so find by text.)
    const message = await screen.findByText('Imported "diagram.json".');
    expect(message.closest('[role="status"]')).not.toBeNull();
    expect(documentStore.getState().doc).toEqual(imported);
    act(() => {
      documentStore.getState().undo();
    });
    expect(documentStore.getState().doc).toEqual(before);
  });

  it('shows a clear error and keeps the current diagram when the file is not JSON', async () => {
    documentStore.getState().addNode({ center: { x: 0, y: 0 }, label: 'Keep me' });
    renderEditor();
    const before = documentStore.getState().doc;
    await chooseFile('this is not json', 'notes.json');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Couldn\'t import "notes.json". The file is not valid JSON.',
    );
    expect(documentStore.getState().doc).toBe(before);
  });

  it('names the problem when the JSON is not a valid diagram', async () => {
    renderEditor();
    await chooseFile(JSON.stringify({ ...imported, nodeOrder: [] }));
    expect(await screen.findByRole('alert')).toHaveTextContent('nodeOrder: is missing node "x"');
  });

  it('rejects files larger than 5 MB without reading them', async () => {
    renderEditor();
    await chooseFile('x'.repeat(5 * 1024 * 1024 + 1), 'huge.json');
    expect(await screen.findByRole('alert')).toHaveTextContent('larger than 5 MB');
  });

  it('keeps an error visible until it is dismissed', async () => {
    const user = userEvent.setup();
    renderEditor();
    await chooseFile('nope');
    await user.click(await screen.findByRole('button', { name: 'Dismiss message' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('export menu', () => {
  it('opens a disclosure with SVG, PNG and JSON options', async () => {
    const user = userEvent.setup();
    renderEditor();
    const trigger = screen.getByRole('button', { name: 'Export' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    for (const name of ['SVG image', 'PNG image (2×)', 'JSON file']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
  });

  it('disables image exports for an empty diagram but still allows JSON', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Export' }));
    expect(screen.getByRole('button', { name: 'SVG image' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'JSON file' })).toBeEnabled();
  });

  it('downloads a standalone SVG file', async () => {
    const user = userEvent.setup();
    documentStore.getState().addNode({ center: { x: 0, y: 0 }, label: 'Hello' });
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Export' }));
    await user.click(screen.getByRole('button', { name: 'SVG image' }));
    expect(downloads).toHaveLength(1);
    const [download] = downloads;
    expect(download?.filename).toMatch(/^flowsketch-\d{4}-\d{2}-\d{2}\.svg$/);
    expect(download?.blob.type).toBe('image/svg+xml');
    expect(await download?.blob.text()).toMatch(
      /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[\s\S]*Hello[\s\S]*<\/svg>$/,
    );
    expect(screen.queryByRole('button', { name: 'SVG image' })).not.toBeInTheDocument();
  });

  it('downloads JSON that can be imported again', async () => {
    const user = userEvent.setup();
    documentStore.getState().addNode({ center: { x: 0, y: 0 }, label: 'Round trip' });
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Export' }));
    await user.click(screen.getByRole('button', { name: 'JSON file' }));
    const text = (await downloads[0]?.blob.text()) ?? '';
    expect(text).toBe(exportJson(documentStore.getState().doc));
  });

  it('Escape closes the menu without clearing the selection', async () => {
    const user = userEvent.setup();
    const id = documentStore.getState().addNode({ center: { x: 0, y: 0 } });
    uiStore.getState().selectOnly([id]);
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Export' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'JSON file' }), { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'JSON file' })).not.toBeInTheDocument();
    expect(uiStore.getState().selectedNodeIds.has(id)).toBe(true);
  });

  it('closes when clicking outside', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(screen.getByRole('button', { name: 'Export' }));
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.queryByRole('button', { name: 'JSON file' })).not.toBeInTheDocument();
  });
});
