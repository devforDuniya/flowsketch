/**
 * Saves a Blob as a file via a temporary <a download> link. The object URL
 * is revoked a moment later; revoking synchronously can cancel the download
 * in some browsers.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

/** e.g. "flowsketch-2026-12-02.svg", using the local date. */
export function exportFilename(extension: string, date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `flowsketch-${day}.${extension}`;
}
