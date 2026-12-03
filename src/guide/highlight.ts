/**
 * Minimal syntax highlighting for the guide's code snippets: comments,
 * strings, keywords and numbers. Every piece of source text is HTML-escaped
 * before it's wrapped, so a snippet can never inject markup.
 */
const TOKEN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(const|let|var|function|return|if|else|for|of|in|new|await|async|export|import|from|type|interface|while|true|false|null|undefined|typeof|class|extends|throw|try|catch)\b|\b(\d+(?:\.\d+)?)\b/g;

const CLASSES = ['tok-comment', 'tok-string', 'tok-keyword', 'tok-number'] as const;

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function highlight(code: string): string {
  let html = '';
  let last = 0;
  for (const match of code.matchAll(TOKEN)) {
    const index = match.index;
    html += escapeHtml(code.slice(last, index));
    // Which capture group matched: comment, string, keyword or number.
    const group = [match[1], match[2], match[3], match[4]].findIndex((part) => part !== undefined);
    html += `<span class="${CLASSES[group] ?? ''}">${escapeHtml(match[0])}</span>`;
    last = index + match[0].length;
  }
  return html + escapeHtml(code.slice(last));
}
