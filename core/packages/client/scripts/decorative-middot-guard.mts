import ts from 'typescript';

// Only first-party presentation code. Imported WCA posts, user data, vendored
// assets and test inputs may contain literal punctuation that must be preserved.
export const displayRoots = [
  'core/packages/client/app', 'core/packages/client/components', 'core/packages/client/hooks',
  'core/packages/client/i18n', 'core/packages/client/lib', 'core/packages/client/public',
  'core/packages/timer-ui/src', 'core/packages/shared/src', 'core/apps/api/src',
  'core/packages/puzzle-render-core/src', 'core/packages/puzzle-solvers/src',
  'core/packages/app-ui/src',
];
const markers = /[·•‧∙⋅・]|&(?:middot|bull|bullet|sdot|#0*(?:183|8226|8231|8729|8901|12539)|#x0*(?:b7|2022|2027|2219|22c5|30fb));|\\(?:xB7|u(?:00B7|2022|2027|2219|22c5|30fb)|u\{0*(?:b7|2022|2027|2219|22c5|30fb)\}|0{0,4}(?:b7|2022|2027|2219|22c5|30fb)\b)/i;

const allMarkers = new RegExp(markers, 'gi');

export function inDisplayScope(path: string) {
  const f = path.replaceAll('\\', '/');
  if (!displayRoots.some(root => ('/' + f).includes('/' + root + '/'))) return false;
  if (/(?:^|\/)(?:node_modules|dist|\.next|tests?|__tests__|__fixtures__|fixtures?|vendor|generated|regulation\/_data|cubing-lean\/papers|public\/(?:maplibre|data|account-locations|assets\/space))\/|\.(?:spec|test|generated)\./.test(f)) return false;
  if (f.includes('/app-ui/src/') && !/\/(?:account-choice|credential-forms|ChatExpressions|ChatStickerImage)\.tsx?$/.test(f)) return false;
  return /\.(?:[cm]?[tj]sx?|css|scss|html?|json)$/.test(f);
}

// The same sign is an operator in equations, even across JSX nodes (powers,
// coefficients, variable references). Don't exempt headings on math pages.
function product(left: string, right: string, line: string, path: string) {
  const a = left.trimEnd(), b = right.trimStart();
  if (/(?:^|\D)\d{4}$/.test(a) && /^\d{1,2}\b/.test(b)) return false;
  if (/(?:^|[^\p{L}\d])\d+[!⁰¹²³⁴-⁹]*$/u.test(a) && /^\d+(?![\p{L}\d])/u.test(b)) return true;
  const math = /\/(?:math|dev\/algorithms|wca\/prediction)\//.test(path) || /\bexpr:|[≈∑∈√⁻¹²³⁴-⁹]|\bsgn\(/.test(line);
  if (!math) return /(?:^|[=( ])\w$/.test(a) && /^\w\s*=/.test(b);
  if (!a || !b) {
    return /<sup>|<TeX |\bop:|·<\/text>|\}·|·\$?\{|\.join\(|\bfactors\b|monomial|cycleStructure|arr\.length|i > 0 \?|[{}] · 倍数/.test(line);
  }
  return /[a-zA-Z\dα-ωΑ-Ω₀-₉⁰-⁹¹²³ⁿ!)|]$/.test(a) && /^(?:[a-zA-Zα-ωΑ-Ω\d(√Σ|])/.test(b);
}

function gripMark(left: string, right: string, line: string) {
  // A glued turn is right-handed. Spaces and a terminal mark can specify
  // the left hand. Either side of the two-hand separator can specify home.
  if (/^[URFDLBMESxyzurfdlb]w?[2'3]?(?:$|[^a-zA-Z])/.test(right)) return true;
  if (/[↑↓｜|]/.test(left.slice(-1) + right.slice(0, 1)) || /[↑↓][／/]$/.test(left)) return true;
  if (/^ on the finger notation keyboard\b/i.test(right)) return true;
  if (/^ home\b/i.test(right) && /(?:^|,\s*)$/.test(left.trimEnd())) return true;
  const turnBefore = /(?:^|[\s(])[URFDLBMESxyzurfdlb]w?[2'3]?\s*$/.test(left);
  const turnAfter = /^\s+[URFDLBMESxyzurfdlb]w?[2'3]?(?:$|[\s)])/.test(right);
  if (turnBefore && (turnAfter || !right.trim())) return true;
  if (!left.trim() && turnAfter) return true;
  return !left && !right && /\bgrip\b|gripMark|vkbInsert|起手|[↑↓]|\bhome\b/i.test(line);
}

function meaningful(left: string, right: string, line: string, path: string) {
  if (gripMark(left, right, line)) return true;
  if (/^·/.test(right) || /·$/.test(left)) return true; // masks, ellipses
  if (/(?:\/\/|\/\*)\s*allow-middot:\s*[^\s*]/.test(line)) return true;
  if (!left && !right && /\b(?:comment-flag|stsv-angle-dot)\b/.test(line)) return true;
  if (/^ stm\(/.test(right) || product(left, right, line, path)) return true;
  if (/\d{4}$/.test(left) && /^\d{1,2}\b/.test(right)) return false;
  // Unspaced names in articles and quotations are source text.
  if (/\p{Script=Han}$/u.test(left) && /^\p{Script=Han}/u.test(right)) {
    return /(?:\/math\/|\/courses\/_data\/|\/why-cube\/|\/dev\/cubingchina\/|_tnoodle-i18n)/.test(path);
  }
  if (/CPU$/.test(left) && right.startsWith('年')) return true;
  if (/[A-Za-z]{2,}$/.test(left) && /^[A-Za-z]{2,}/.test(right)) return false;
  return /[^\s>}\p{Script=Han}]$/u.test(left) && /^[^\s<{\p{Script=Han}]/u.test(right);
}

export function decorativeDots(path: string, source: string, fragment = false): string[] {
  path = path.replaceAll('\\', '/');
  if (!inDisplayScope(path) || !markers.test(source)) return [];
  const lines = source.split(/\r?\n/);
  const violations = new Set<number>();
  function check(text: string, start: number) {
    for (let [i, raw] of text.split(/\r?\n/).entries()) {
      if (!markers.test(raw)) continue;
      // Bullets introducing actual list items are not field separators.
      if (/^\s*•\s/.test(raw)) raw = raw.replace('•', ' ');
      const value = raw.replace(allMarkers, '·').replace(/&(?:nbsp|ensp|emsp|thinsp);|\\u(?:00a0|200[0-9a-b])/gi, ' ');
      for (const match of value.matchAll(/·/g)) {
        const line = start + i;
        if (!meaningful(value.slice(0, match.index), value.slice(match.index + 1), lines[line] ?? '', path)) violations.add(line);
      }
    }
  }
  if (/\.(?:s?css|html?)$/.test(path)) {
    check(source.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/["']/g, ' '), 0);
  } else {
    const sf = ts.createSourceFile(path, source, ts.ScriptTarget.Latest);
    function visit(node: ts.Node) {
      if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node) || ts.isJsxText(node)) {
        const offset = ts.isJsxText(node) ? node.pos : node.getStart(sf);
        const raw = source.slice(offset, node.end);
        check(ts.isJsxText(node) ? raw : raw.slice(1, ts.isTemplateHead(node) || ts.isTemplateMiddle(node) ? -2 : -1), sf.getLineAndCharacterOfPosition(offset).line);
      } else ts.forEachChild(node, visit);
    }
    visit(sf);
    // An added JSX line can be plain text without either surrounding tag.
    if (fragment && /\.[jt]sx$/.test(path)) lines.forEach((line, i) => {
      if (markers.test(line) && !/^\s*(?:\/\/|\/\*|\*|\{\/\*)/.test(line) && !/['"`<>]/.test(line)) check(line, i);
    });
  }
  return [...violations].map(i => path + ':' + (i + 1) + ' ' + lines[i].trim().slice(0, 105));
}
