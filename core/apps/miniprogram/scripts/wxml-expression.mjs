import { readFile } from 'node:fs/promises';

const WXML_EXPRESSION_PATTERN = /\{\{[\s\S]*?\}\}/g;
const CONDITION_PATTERN = /<!--[\s\S]*?-->|\s(wx:(?:if|elif))\s*=\s*(["'])([\s\S]*?)\2/g;
const HTML_ENTITY_PATTERN = /&(?:#[0-9]+|#x[0-9a-f]+|[a-z][a-z0-9]+);/i;

export class WxmlExpressionError extends Error {
  constructor(message) {
    super(message);
    this.name = 'WxmlExpressionError';
  }
}

export function validateWxmlExpressionSource(source, options = {}) {
  const label = options.label ?? 'WXML';
  // A bare field name is a constant string, so the control never follows page data.
  for (const match of source.matchAll(CONDITION_PATTERN)) {
    if (!match[1] || /^\{\{[\s\S]+\}\}$/.test(match[3].trim())) continue;
    const line = source.slice(0, match.index + 1).split('\n').length;
    throw new WxmlExpressionError(`${label}:${line} 的 ${match[1]} 条件须使用 {{...}} 绑定表达式。`);
  }
  for (const match of source.matchAll(WXML_EXPRESSION_PATTERN)) {
    const entity = match[0].match(HTML_ENTITY_PATTERN);
    if (!entity) continue;

    const entityOffset = match.index + entity.index;
    const line = source.slice(0, entityOffset).split('\n').length;
    throw new WxmlExpressionError(
      `${label}:${line} 的 WXML 表达式包含 HTML 实体 ${entity[0]}；表达式运算符必须直接书写。`,
    );
  }
}

export async function validateWxmlExpressionFiles(paths, options = {}) {
  const labelForPath = options.labelForPath ?? ((path) => path);
  for (const path of paths) {
    validateWxmlExpressionSource(await readFile(path, 'utf8'), {
      label: labelForPath(path),
    });
  }
}
