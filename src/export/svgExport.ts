import { curveToPath } from '../geometry/bezier';
import { expandRect } from '../geometry/bounds';
import { docContentBounds, edgeGeometry } from '../model/doc';
import { NODE_TEXT_COLOR, PALETTE } from '../model/palette';
import { shapeGeometry, type ShapeGeometry } from '../model/shapeGeometry';
import type { DiagramDoc, DiagramNode } from '../model/types';
import { WIDGET_META } from '../widgets/types';

export const EXPORT_PADDING = 32;
const EDGE_COLOR = '#64748b';
const FONT_FAMILY = "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";

export interface SvgExport {
  svg: string;
  /** Size of the drawing in CSS pixels (= viewBox size). */
  width: number;
  height: number;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Escapes text for use in XML content and attribute values. */
export function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function shapeMarkup(geometry: ShapeGeometry, paint: string): string {
  switch (geometry.kind) {
    case 'rect':
      return `<rect width="${geometry.width}" height="${geometry.height}"${
        geometry.rx ? ` rx="${geometry.rx}"` : ''
      } ${paint}/>`;
    case 'ellipse':
      return `<ellipse cx="${geometry.cx}" cy="${geometry.cy}" rx="${geometry.rx}" ry="${geometry.ry}" ${paint}/>`;
    case 'polygon':
      return `<polygon points="${geometry.points}" stroke-linejoin="round" ${paint}/>`;
  }
}

/** Widgets export as a titled card: the live app can't be part of a standalone file, but its place in the flow is. */
function widgetMarkup(node: DiagramNode, typeName: string): string {
  const w = node.width;
  const h = node.height;
  return (
    `<g transform="translate(${round(node.x)} ${round(node.y)})">` +
    `<rect width="${w}" height="${h}" rx="14" fill="#ffffff" stroke="#c7d2fe" stroke-width="1.5"/>` +
    `<path d="M 0 14 a 14 14 0 0 1 14 -14 H ${w - 14} a 14 14 0 0 1 14 14 V 36 H 0 Z" fill="#eef2ff"/>` +
    `<text x="14" y="18" dominant-baseline="central" font-size="13" font-weight="600" fill="${NODE_TEXT_COLOR}">${escapeXml(node.label)}</text>` +
    `<text x="${w - 14}" y="18" text-anchor="end" dominant-baseline="central" font-size="10" fill="#6366f1">${escapeXml(typeName.toUpperCase())}</text>` +
    `<text x="${w / 2}" y="${(h + 36) / 2}" text-anchor="middle" dominant-baseline="central" font-size="12" fill="#64748b">${escapeXml(`${typeName} widget`)}</text>` +
    `</g>`
  );
}

function nodeMarkup(node: DiagramNode): string {
  if (node.widget) return widgetMarkup(node, WIDGET_META[node.widget.type].name);
  const swatch = PALETTE[node.fill];
  const paint = `fill="${swatch.fill}" stroke="${swatch.stroke}" stroke-width="1.5"`;
  return (
    `<g transform="translate(${round(node.x)} ${round(node.y)})">` +
    shapeMarkup(shapeGeometry(node.shape, node.width, node.height), paint) +
    `<text x="${node.width / 2}" y="${node.height / 2}" text-anchor="middle" dominant-baseline="central" ` +
    `font-size="14" fill="${NODE_TEXT_COLOR}">${escapeXml(node.label)}</text>` +
    `</g>`
  );
}

/**
 * Builds a self-contained SVG document for the diagram: no CSS classes, no
 * external references, every colour and size as a presentation attribute,
 * so it renders the same in browsers, design tools and image converters.
 *
 * The viewBox is the content bounds (nodes plus edge curves) with padding,
 * in world coordinates, so the export is independent of the current pan and
 * zoom. Returns null for an empty diagram.
 */
export function exportSvg(doc: DiagramDoc, padding = EXPORT_PADDING): SvgExport | null {
  const content = docContentBounds(doc);
  if (!content) return null;
  const box = expandRect(content, padding);
  const width = Math.ceil(box.width);
  const height = Math.ceil(box.height);

  const edges = Object.values(doc.edges)
    .map((edge) => edgeGeometry(doc.nodes, edge))
    .filter((curve) => curve !== null)
    .map(
      (curve) =>
        `<path d="${curveToPath(curve)}" fill="none" stroke="${EDGE_COLOR}" stroke-width="1.75" marker-end="url(#arrow)"/>`,
    );

  const nodes = doc.nodeOrder
    .map((id) => doc.nodes[id])
    .filter((node) => node !== undefined)
    .map(nodeMarkup);

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" ` +
      `viewBox="${round(box.x)} ${round(box.y)} ${width} ${height}" font-family="${escapeXml(FONT_FAMILY)}">`,
    `<defs><marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" ` +
      `markerUnits="strokeWidth" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${EDGE_COLOR}"/></marker></defs>`,
    `<rect x="${round(box.x)}" y="${round(box.y)}" width="${width}" height="${height}" fill="#ffffff"/>`,
    `<g>${edges.join('')}</g>`,
    `<g>${nodes.join('')}</g>`,
    `</svg>`,
  ].join('\n');

  return { svg, width, height };
}
