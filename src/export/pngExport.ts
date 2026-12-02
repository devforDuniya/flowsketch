import type { SvgExport } from './svgExport';

export const PNG_SCALE = 2;
/**
 * Browsers refuse canvases past roughly 16k px per side (less on some
 * mobile browsers), and fail silently with a blank image. Staying under 8k
 * keeps large diagrams exportable at a lower resolution instead.
 */
export const MAX_CANVAS_SIDE = 8192;

/** The scale to render at: 2× unless that would exceed the canvas size limit. */
export function pngScale(width: number, height: number, preferred = PNG_SCALE): number {
  const largest = Math.max(width, height, 1);
  return Math.min(preferred, MAX_CANVAS_SIDE / largest);
}

/**
 * Rasterizes an exported SVG to PNG: load it as an image from a Blob URL,
 * draw it onto an offscreen canvas scaled by pngScale, and encode the canvas.
 * Using the standalone export (not the live DOM) means no editor chrome,
 * selection outlines or CSS leak into the image.
 */
export async function svgToPng({ svg, width, height }: SvgExport): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const scale = pngScale(width, height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context is not available');
    context.scale(scale, scale);
    context.drawImage(image, 0, 0, width, height);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('PNG encoding failed'));
      }, 'image/png');
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
