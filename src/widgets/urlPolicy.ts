import { MAX_URL_LENGTH } from './types';

export type EmbedUrlCheck = { ok: true; url: URL } | { ok: false; error: string };

/**
 * Decides whether a URL may be embedded in a Web page widget.
 *
 * - https only: no javascript:, data:, file: or mixed content.
 * - Never FlowSketch's own origin: a same-origin page inside a sandbox that
 *   allows scripts and same-origin could reach into the app and remove its
 *   own sandbox.
 */
export function checkEmbedUrl(raw: string, appOrigin: string): EmbedUrlCheck {
  const text = raw.trim();
  if (text === '') return { ok: false, error: 'Enter a URL to embed.' };
  if (text.length > MAX_URL_LENGTH) return { ok: false, error: 'That URL is too long.' };
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { ok: false, error: 'That isn’t a valid URL. Include https://' };
  }
  if (url.protocol !== 'https:') {
    return { ok: false, error: 'Only https:// pages can be embedded.' };
  }
  if (url.origin === appOrigin) {
    return {
      ok: false,
      error: 'FlowSketch can’t embed its own pages (it would escape the sandbox).',
    };
  }
  return { ok: true, url };
}
