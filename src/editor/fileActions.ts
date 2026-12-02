import { downloadBlob, exportFilename } from '../export/download';
import { exportJson } from '../export/jsonExport';
import { svgToPng } from '../export/pngExport';
import { exportSvg } from '../export/svgExport';
import { docContentBounds } from '../model/doc';
import { parseDiagramJson } from '../persistence/schema';
import { documentStore } from '../store/documentStore';
import { uiStore } from '../store/uiStore';
import { viewportStore } from '../store/viewportStore';

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

export type ExportFormat = 'svg' | 'png' | 'json';

function notifyError(message: string) {
  uiStore.getState().setNotice({ kind: 'error', message });
}

/**
 * Imports a .json diagram. Invalid files never touch the current diagram;
 * the user gets a message naming the file and what's wrong with it. A
 * successful import replaces the diagram as one undo step and frames it.
 */
export async function importDiagramFile(file: File): Promise<boolean> {
  if (file.size > MAX_IMPORT_BYTES) {
    notifyError(`Couldn't import "${file.name}": the file is larger than 5 MB.`);
    return false;
  }
  let text: string;
  try {
    text = await file.text();
  } catch {
    notifyError(`Couldn't import "${file.name}": the file could not be read.`);
    return false;
  }
  const result = parseDiagramJson(text);
  if (!result.ok) {
    notifyError(`Couldn't import "${file.name}". ${result.error}`);
    return false;
  }
  documentStore.getState().replaceDocument(result.doc);
  uiStore.getState().clearSelection();
  viewportStore.getState().fitToContent(docContentBounds(result.doc));
  uiStore.getState().setNotice({ kind: 'success', message: `Imported "${file.name}".` });
  return true;
}

/** Downloads the current diagram. SVG and PNG need at least one node. */
export async function exportDiagram(format: ExportFormat): Promise<boolean> {
  const { doc } = documentStore.getState();
  if (format === 'json') {
    downloadBlob(new Blob([exportJson(doc)], { type: 'application/json' }), exportFilename('json'));
    return true;
  }
  const svg = exportSvg(doc);
  if (!svg) {
    notifyError('Add at least one node before exporting an image.');
    return false;
  }
  if (format === 'svg') {
    downloadBlob(new Blob([svg.svg], { type: 'image/svg+xml' }), exportFilename('svg'));
    return true;
  }
  try {
    downloadBlob(await svgToPng(svg), exportFilename('png'));
    return true;
  } catch {
    notifyError('PNG export failed in this browser. Try SVG export instead.');
    return false;
  }
}
