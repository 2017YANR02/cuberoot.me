import ts from 'typescript';

export const storageRoots = ['app', 'components', 'lib', 'hooks', 'i18n'];

export function checksStorageWrites(path: string): boolean {
  const file = path.replaceAll('\\', '/').replace(/^(?:.*\/)?core\/packages\/client\//, '');
  return storageRoots.includes(file.split('/')[0]) && /\.tsx?$/.test(file)
    && file !== 'lib/safe-storage.ts'
    && !/\/(?:node_modules|\.next|dist|tests?|fixtures|__tests__|__fixtures__|roux|_roux|roux-smoke)\/|\.(?:test|spec)\./.test(file);
}

function member(node: ts.Expression) {
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression)) {
    return node.argumentExpression.text;
  }
}

const exception = /(?:\/\/|\/\*)\s*allow-raw-localstorage:\s*[^\s*]/;

/** Scan direct calls in both proposed patches and complete source files. */
export function rawStorageWrites(path: string, source: string): number[] {
  if (!checksStorageWrites(path) || !source.includes('localStorage') || !source.includes('setItem')) return [];
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest);
  const lines = source.split(/\r?\n/);
  const hits: number[] = [];
  function visit(node: ts.Node) {
    if (ts.isCallExpression(node)) {
      const method = node.expression;
      if ((ts.isPropertyAccessExpression(method) || ts.isElementAccessExpression(method)) && member(method) === 'setItem') {
        const owner = method.expression;
        if ((ts.isIdentifier(owner) ? owner.text : member(owner)) === 'localStorage') {
          const { line } = file.getLineAndCharacterOfPosition(method.getStart(file));
          const previous = (lines[line - 1] ?? '').trimStart();
          if (!exception.test(lines[line]) && !(previous.startsWith('/') && exception.test(previous))) hits.push(line + 1);
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return hits;
}
