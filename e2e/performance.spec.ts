import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

// The seed is plain JSON in the saved-diagram format; a structural type keeps
// e2e independent of app sources (which use a different module resolution).
interface SeedDoc {
  version: 1;
  nodes: Record<string, object>;
  nodeOrder: string[];
  edges: Record<string, object>;
}

interface Recording {
  changedNodes: number;
  changedEdges: number;
  changedElements: number;
  p95: number;
  frames: number;
}

function bigDiagram(columns = 20, rows = 15): SeedDoc {
  const doc: SeedDoc = { version: 1, nodes: {}, nodeOrder: [], edges: {} };
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const id = `n${row}-${col}`;
      doc.nodes[id] = {
        id,
        x: col * 200,
        y: row * 120,
        width: 160,
        height: 64,
        label: `Step ${row * columns + col + 1}`,
        shape: 'rounded',
        fill: 'white',
      };
      doc.nodeOrder.push(id);
      if (col > 0) {
        const edgeId = `e${row}-${col}`;
        doc.edges[edgeId] = {
          id: edgeId,
          source: `n${row}-${col - 1}`,
          sourcePort: 'right',
          target: id,
          targetPort: 'left',
        };
      }
    }
  }
  return doc;
}

/** Starts counting changed DOM elements and animation frame durations inside the page. */
async function startRecording(page: Page) {
  await page.evaluate(() => {
    const changed = new Set<Element>();
    const frames: number[] = [];
    let last = performance.now();
    let recording = true;
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.target instanceof Element)
          changed.add(record.target.closest('[data-node-id], [data-edge-id]') ?? record.target);
      }
    });
    const world = document.querySelector('[data-testid="world"]');
    if (world) observer.observe(world, { attributes: true, subtree: true, childList: true });
    const tick = (now: number) => {
      frames.push(now - last);
      last = now;
      if (recording) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    Object.assign(window, {
      __stopRecording: () => {
        recording = false;
        observer.disconnect();
        const sorted = frames.slice(2).sort((a, b) => a - b);
        const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
        return {
          changedNodes: [...changed].filter((el) => el.hasAttribute('data-node-id')).length,
          changedEdges: [...changed].filter((el) => el.hasAttribute('data-edge-id')).length,
          changedElements: changed.size,
          p95,
          frames: sorted.length,
        };
      },
    });
  });
}

async function stopRecording(page: Page): Promise<Recording> {
  return page.evaluate(() =>
    (
      window as unknown as {
        __stopRecording: () => {
          changedNodes: number;
          changedEdges: number;
          changedElements: number;
          p95: number;
          frames: number;
        };
      }
    ).__stopRecording(),
  );
}

test.describe('performance with 300 nodes', () => {
  test.beforeEach(async ({ page }) => {
    const doc = bigDiagram();
    await page.addInitScript((saved) => {
      localStorage.setItem('flowsketch:diagram', saved);
    }, JSON.stringify(doc));
    await page.goto('/editor');
    await expect(page.locator('[data-node-id]')).toHaveCount(300);
  });

  test('dragging a node only touches that node and its edges, and keeps frames smooth', async ({
    page,
  }) => {
    const node = page.locator('[data-node-id="n2-2"]');
    const box = await node.boundingBox();
    if (!box) throw new Error('node not visible');
    await startRecording(page);
    await page.mouse.move(box.x + 40, box.y + 30);
    await page.mouse.down();
    await page.mouse.move(box.x + 240, box.y + 180, { steps: 40 });
    await page.mouse.up();
    const result = await stopRecording(page);
    test
      .info()
      .annotations.push({ type: 'drag p95 frame (ms)', description: result.p95.toFixed(1) });

    expect(result.changedNodes).toBe(1);
    // Its incoming and outgoing edge, nothing else.
    expect(result.changedEdges).toBe(2);
    // Generous bound so slower CI machines don't flake; a typical laptop is ~17ms.
    expect(result.p95).toBeLessThan(100);
  });

  test('panning and zooming change no node or edge elements', async ({ page }) => {
    await page.mouse.move(600, 400);
    await startRecording(page);
    for (let i = 0; i < 15; i++) await page.mouse.wheel(20, 30);
    await page.keyboard.down('Control');
    for (let i = 0; i < 10; i++) await page.mouse.wheel(0, -40);
    await page.keyboard.up('Control');
    const result = await stopRecording(page);
    test
      .info()
      .annotations.push({ type: 'pan/zoom p95 frame (ms)', description: result.p95.toFixed(1) });

    expect(result.changedNodes).toBe(0);
    expect(result.changedEdges).toBe(0);
    expect(result.p95).toBeLessThan(100);
  });
});
