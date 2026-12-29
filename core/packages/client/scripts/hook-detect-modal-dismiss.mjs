import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { prospectiveWritesFromHookPayload } from './hook-detect-nested-links.mjs';

// Wiring check, not proof that an arbitrary event handler really closes a modal.
export function scanModalDismiss(source, filePath = 'source.tsx') {
  const sf = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const backdropBindings = new Set();
  function collect(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)
      && node.initializer && ts.isCallExpression(node.initializer)
      && /^(useModalBackdrop|useModalDismiss|useNativeDialogBackdrop)$/.test(node.initializer.expression.getText(sf))) {
      backdropBindings.add(node.name.text);
    }
    ts.forEachChild(node, collect);
  }
  collect(sf);
  function unwrap(node) {
    while (node && ts.isParenthesizedExpression(node)) node = node.expression;
    return node;
  }
  function booleanGuard(node) {
    let negated = false;
    node = unwrap(node);
    while (node && ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken) {
      negated = !negated; node = unwrap(node.operand);
    }
    return node && ts.isIdentifier(node) ? { name: node.text, negated } : null;
  }
  function emptyClass(node) {
    node = unwrap(node);
    return node && ((ts.isIdentifier(node) && node.text === 'undefined')
      || node.kind === ts.SyntaxKind.NullKeyword || node.kind === ts.SyntaxKind.FalseKeyword
      || (ts.isStringLiteral(node) && node.text === ''));
  }
  function conditionalBackdropWired(expression, initializer) {
    const spread = unwrap(expression);
    const cls = initializer && ts.isJsxExpression(initializer) ? unwrap(initializer.expression) : null;
    if (!spread || !ts.isConditionalExpression(spread) || !cls || !ts.isConditionalExpression(cls)) return false;
    const classGuard = booleanGuard(cls.condition), spreadGuard = booleanGuard(spread.condition);
    if (!classGuard || !spreadGuard || classGuard.name !== spreadGuard.name) return false;
    // Accept conditional props only when the very same condition removes the backdrop class.
    const modalClass = node => ts.isStringLiteral(unwrap(node)) && /backdrop|scrim|overlay|dialog-layer/.test(unwrap(node).text);
    const activeOnTrue = modalClass(cls.whenTrue) && emptyClass(cls.whenFalse);
    const activeOnFalse = modalClass(cls.whenFalse) && emptyClass(cls.whenTrue);
    if (!activeOnTrue && !activeOnFalse) return false;
    const guardValue = activeOnTrue !== classGuard.negated;
    const activeProps = unwrap(guardValue !== spreadGuard.negated ? spread.whenTrue : spread.whenFalse);
    return ts.isIdentifier(activeProps) && backdropBindings.has(activeProps.text);
  }
  const hits = [];
  function visit(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const attrs = node.attributes.properties;
      const classInitializer = attrs.find(a => a.name?.getText(sf) === 'className')?.initializer;
      const className = classInitializer?.getText(sf) ?? '';
      const element = ts.isJsxOpeningElement(node) ? node.parent : node;
      // <dialog open> is non-modal and uses its surrounding backdrop. A
      // showModal() dialog instead owns the native ::backdrop.
      const native = node.tagName.getText(sf) === 'dialog' && !attrs.some(a => a.name?.getText(sf) === 'open');
      const isBackdrop = native || /(?:backdrop|scrim|modal-overlay|dialog-layer)(?:\b|_)/.test(className)
        || (/overlay/.test(className) && /(?:aria-modal|role=["']dialog["'])/.test(element.getText(sf)));
      if (isBackdrop && /^[a-z]/.test(node.tagName.getText(sf))) {
        const active = a => !!a.initializer && !/^(?:\{(?:undefined|null|false)\})$/.test(a.initializer.getText(sf));
        const shared = a => ts.isJsxSpreadAttribute(a) && (backdropBindings.has(a.expression.getText(sf))
          || conditionalBackdropWired(a.expression, classInitializer));
        const wired = attrs.findLastIndex(shared);
        const clicked = attrs.findLastIndex(a => a.name?.getText(sf) === 'onClick' && active(a));
        const press = attrs.some(a => /^(onMouseDown|onPointerDown)$/.test(a.name?.getText(sf) ?? '') && active(a));
        // Some full-screen dialogs place a dedicated scrim immediately inside the top layer.
        const inner = native && element.children?.some(child => ts.isJsxElement(child)
          && child.openingElement.attributes.properties.some(shared));
        const button = node.tagName.getText(sf) === 'button' && clicked !== -1;
        if (!button && !inner && !press && (wired === -1 || clicked > wired)) {
          hits.push({ line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1,
            className, kind: clicked !== -1 ? 'bare-click' : native ? 'native' : 'missing' });
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  return hits;
}

export function violationsFromHookPayload(payload, readSource = path => {
  try { return readFileSync(path, 'utf8'); } catch { return ''; }
}) {
  return prospectiveWritesFromHookPayload(payload, readSource).flatMap(write => {
    const path = write.filePath.replaceAll('\\', '/');
    if (!/\/core\/packages\/client\/(app|components)\/.*\.tsx$/.test(path)
      || /\/(?:tests|node_modules|\.next)\//.test(path)) return [];
    const before = scanModalDismiss(write.before, path);
    const after = scanModalDismiss(write.after, path);
    return after.filter(hit => {
      const previous = before.findIndex(old => old.kind === hit.kind && old.className === hit.className);
      if (previous === -1) return true;
      before.splice(previous, 1);
      return false;
    }).map(hit => ({ ...hit, filePath: path }));
  });
}

if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', chunk => { raw += chunk; });
  process.stdin.on('end', () => {
    try {
      const hits = violationsFromHookPayload(JSON.parse(raw || '{}'));
      if (hits.length) process.stdout.write(JSON.stringify({ hookSpecificOutput: {
        hookEventName: 'PreToolUse', permissionDecision: 'deny',
        permissionDecisionReason: '弹窗遮罩缺少外部点击关闭。将 useModalDismiss / useModalBackdrop 返回的 props 展开到遮罩；内部操作与拖出不能误关，关闭不能隐式提交。',
      } }));
    } catch { /* Invalid payload or unavailable parser: CI remains the fallback. */ }
  });
}
