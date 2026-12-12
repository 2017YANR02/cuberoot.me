// Only call on container metadata, never on arbitrary media payloads. GB 45438
// labels 1, 2 and 3 all call for a prompt, not a decision on behalf of the author.
export interface AiProduction {
  Label: '1' | '2' | '3';
  ContentProducer: string;
  ProduceID: string;
  ReservedCode1: string;
}

function production(value: unknown): AiProduction | null {
  if (!value || typeof value !== 'object') return null;
  const { Label, ContentProducer, ProduceID, ReservedCode1 } = value as Record<string, unknown>;
  const label = typeof Label === 'number' ? String(Label) : Label;
  if (label !== '1' && label !== '2' && label !== '3') return null;
  // Copy only the original production fields. The distributor writes its own fields.
  return {
    Label: label,
    ContentProducer: typeof ContentProducer === 'string' ? ContentProducer : '',
    ProduceID: typeof ProduceID === 'string' ? ProduceID : '',
    ReservedCode1: typeof ReservedCode1 === 'string' ? ReservedCode1 : '',
  };
}

function jsonRecord(text: string, keyed: boolean): AiProduction | null {
  if (!text.startsWith('{')) return null;
  try {
    const obj = JSON.parse(text);
    const value = typeof obj.AIGC === 'string' ? JSON.parse(obj.AIGC) : obj.AIGC;
    return production(value) ?? (keyed ? production(obj) : null);
  } catch {
    return null;
  }
}

export function readAiMetadata(input: string | Uint8Array, keyed = false): AiProduction | null {
  if (!input.length || input.length > 1024 * 1024) return null;
  const raw = typeof input === 'string' ? input : new TextDecoder().decode(input);
  const text = raw.replaceAll('\0', '').trim();
  const direct = jsonRecord(text, keyed);
  if (direct) return direct;
  if (!text.includes('AIGC')) return null;
  // XMP uses XML elements or attributes. Decode once, without loading an XML
  // document, resolving external entities or interpreting executable content.
  // Bound JSON parse attempts even when a single tag contains many invalid records.
  let remaining = 256;
  const entities: Record<string, string> = { quot: '"', apos: "'", lt: '<', gt: '>', amp: '&' };
  const xml = text.replace(/&(quot|apos|lt|gt|amp|#x[\da-fA-F]+|#\d+);/g, (raw, key: string) => {
    if (key[0] !== '#') return entities[key];
    const cp = key[1] === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1));
    return cp > 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff) ? String.fromCodePoint(cp) : raw;
  });
  for (const match of xml.matchAll(/<([\w.-]+:)?AIGC\s*>([^<]*)</g)) {
    if (--remaining < 0) throw new RangeError('Too many AIGC records');
    const record = jsonRecord(match[2].trim(), true);
    if (record) return record;
  }
  for (const match of xml.matchAll(/\{\s*"AIGC"\s*:\s*\{[^{}]*\}\s*\}/g)) {
    if (--remaining < 0) throw new RangeError('Too many AIGC records');
    const record = jsonRecord(match[0], false);
    if (record) return record;
  }
  for (const match of xml.matchAll(/(?:^|[\s:<])AIGC\s*(?:>|[:=])\s*(?:["']\s*)?(\{[^{}]*\})/g)) {
    if (--remaining < 0) throw new RangeError('Too many AIGC records');
    const record = jsonRecord(match[1], true);
    if (record) return record;
  }
  return null;
}

export function hasAiMetadata(input: string | Uint8Array, keyed = false): boolean {
  return readAiMetadata(input, keyed) !== null;
}
