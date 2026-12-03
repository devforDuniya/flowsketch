/**
 * Logic used inside widget iframes. Each function is self-contained (no
 * imports, no outer variables) because its source is injected into the
 * iframe with toString(); the unit tests exercise the same code.
 */

/**
 * Evaluates + − × ÷ arithmetic with parentheses, decimals, unary minus and
 * postfix % (divide by 100), by recursive descent. No eval: widget iframes
 * run under a CSP without 'unsafe-eval'. Returns null for invalid input or
 * a non-finite result (e.g. division by zero).
 */
export function evaluateArithmetic(input: string): number | null {
  const source = input.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s+/g, '');
  let position = 0;
  const peek = () => source[position];
  const fail = (): never => {
    throw new Error('invalid');
  };
  const parseNumber = (): number => {
    const match = /^(\d+\.?\d*|\.\d+)/.exec(source.slice(position));
    if (!match?.[0]) return fail();
    position += match[0].length;
    return Number(match[0]);
  };
  const parsePrimary = (): number => {
    let value: number;
    if (peek() === '-') {
      position++;
      return -parsePrimary();
    }
    if (peek() === '(') {
      position++;
      value = parseSum();
      if (peek() !== ')') fail();
      position++;
    } else {
      value = parseNumber();
    }
    while (peek() === '%') {
      position++;
      value /= 100;
    }
    return value;
  };
  const parseProduct = (): number => {
    let value = parsePrimary();
    for (let op = peek(); op === '*' || op === '/'; op = peek()) {
      position++;
      const right = parsePrimary();
      value = op === '*' ? value * right : value / right;
    }
    return value;
  };
  const parseSum = (): number => {
    let value = parseProduct();
    for (let op = peek(); op === '+' || op === '-'; op = peek()) {
      position++;
      const right = parseProduct();
      value = op === '+' ? value + right : value - right;
    }
    return value;
  };
  try {
    if (source === '') return null;
    const result = parseSum();
    if (position !== source.length || !Number.isFinite(result)) return null;
    // Trim floating-point noise such as 0.1 + 0.2 = 0.30000000000000004.
    return Number(result.toPrecision(12));
  } catch {
    return null;
  }
}

/** Pretty-printed, HTML-escaped JSON with token classes for colouring. */
export function highlightJson(value: unknown): string {
  const json = JSON.stringify(value, null, 2);
  const escaped = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return escaped.replace(
    /("(?:\\.|[^"\\])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
    (token) => {
      const kind = token.startsWith('"')
        ? token.endsWith(':')
          ? 'key'
          : 'string'
        : /true|false/.test(token)
          ? 'boolean'
          : token === 'null'
            ? 'null'
            : 'number';
      return `<span class="j-${kind}">${token}</span>`;
    },
  );
}
