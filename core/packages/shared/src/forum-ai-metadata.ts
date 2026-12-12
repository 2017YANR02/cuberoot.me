// Only call on container metadata, never on arbitrary media payloads. GB 45438
// labels 1, 2 and 3 all call for a prompt, not a decision on behalf of the author.
function marked(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const label = (value as { Label?: unknown }).Label;
  return typeof label === 'string' ? /^[123]$/.test(label) : label === 1 || label === 2 || label === 3;
}

function jsonRecord(text: string, keyed: boolean): boolean {
  if (!text.startsWith('{')) return false;
  try {
    const obj = JSON.parse(text);
    const value = typeof obj.AIGC === 'string' ? JSON.parse(obj.AIGC) : obj.AIGC;
    return marked(value) || (keyed && marked(obj));
  } catch {
    return false;
  }
}

export function hasAiMetadata(input: string | Uint8Array, keyed = false): boolean {
  if (!input.length || input.length > 1024 * 1024) return false;
  const raw = typeof input === 'string' ? input : new TextDecoder().decode(input);
  const text = raw.replaceAll('\0', '').trim();
  if (jsonRecord(text, keyed)) return true;
  if (!text.includes('AIGC')) return false;
  // XMP uses XML elements or attributes. Decode once, without loading an XML
  // document, resolving external entities or interpreting executable content.
  // Bound JSON parse attempts even when a single tag contains many invalid records.
  let remaining = 256;
  const xml = text.replace(/&(?:quot|#34|#x22);/gi, '"').replaceAll('&amp;', '&');
  for (const match of xml.matchAll(/<([\w.-]+:)?AIGC\s*>([^<]*)</g)) {
    if (--remaining < 0) throw new RangeError('Too many AIGC records');
    if (jsonRecord(match[2].trim(), true)) return true;
  }
  for (const match of xml.matchAll(/\{\s*"AIGC"\s*:\s*\{[^{}]*\}\s*\}/g)) {
    if (--remaining < 0) throw new RangeError('Too many AIGC records');
    if (jsonRecord(match[0], false)) return true;
  }
  for (const match of xml.matchAll(/(?:^|[\s:<])AIGC\s*(?:>|[:=])\s*(?:["']\s*)?(\{[^{}]*\})/g)) {
    if (--remaining < 0) throw new RangeError('Too many AIGC records');
    if (jsonRecord(match[1], true)) return true;
  }
  return false;
}
