type Read = (file: Blob, offset: number, length: number) => Promise<DataView>;

function invalid(): never {
  throw new RangeError('Invalid or unsupported photo metadata');
}

// Blob.slice silently clamps out-of-bounds offsets. Keep each directory and
// its pointers inside the declared metadata item, even in a truncated file.
function part(file: Blob, offset: number, length: number): Blob {
  if (offset < 0 || length < 0 || offset + length > file.size) invalid();
  return file.slice(offset, offset + length);
}

function text(view: DataView, at: number, length = 4) {
  if (at + length > view.byteLength) invalid();
  return String.fromCharCode(...new Uint8Array(view.buffer, view.byteOffset + at, length));
}

async function tiffPosition(file: Blob, read: Read) {
  const header = await read(file, 0, 8);
  const little = text(header, 0, 2) === 'II';
  if ((!little && text(header, 0, 2) !== 'MM') || header.getUint16(2, little) !== 42) invalid();

  function fieldData(offset: number, size: number) {
    if (offset < 8) invalid();
    return read(file, offset, size);
  }

  async function directory(offset: number) {
    const count = (await fieldData(offset, 2)).getUint16(0, little);
    if (count > 4096) invalid();
    const table = await read(file, offset + 2, count * 12 + 4);
    const entries = new Map<number, DataView>();
    for (let i = 0; i < count; i++) {
      const entry = new DataView(table.buffer, table.byteOffset + i * 12, 12);
      const tag = entry.getUint16(0, little);
      if (entries.has(tag)) invalid();
      entries.set(tag, entry);
    }
    return entries;
  }

  // Only IFD0's GPSInfoIFDPointer describes the selected photo. Do not search
  // thumbnails, embedded previews or unrelated strings for location data.
  const root = await directory(header.getUint32(4, little));
  const pointer = root.get(0x8825);
  if (!pointer || pointer.getUint16(2, little) !== 4 || pointer.getUint32(4, little) !== 1) return null;
  const gps = await directory(pointer.getUint32(8, little));

  async function ascii(tag: number) {
    const entry = gps.get(tag);
    if (!entry || entry.getUint16(2, little) !== 2) invalid();
    const count = entry.getUint32(4, little);
    if (count < 2 || count > 32) invalid();
    const value = count <= 4 ? text(entry, 8, count)
      : text(await fieldData(entry.getUint32(8, little), count), 0, count);
    if (!value.endsWith('\0')) invalid();
    return value.slice(0, -1);
  }

  if (gps.has(9) && await ascii(9) !== 'A') return null; // GPSStatus
  if (gps.has(0x12) && !/^WGS[ -]?84$/i.test(await ascii(0x12))) return null; // GPSMapDatum

  async function coordinate(tag: 2 | 4) {
    const ref = await ascii(tag - 1);
    const [positive, negative] = tag === 2 ? ['N', 'S'] : ['E', 'W'];
    if (ref !== positive && ref !== negative) invalid();
    const entry = gps.get(tag);
    if (!entry || entry.getUint16(2, little) !== 5 || entry.getUint32(4, little) !== 3) invalid();
    const values = await fieldData(entry.getUint32(8, little), 24);
    const rational = (at: number) => values.getUint32(at, little) / values.getUint32(at + 4, little);
    const minutes = rational(8);
    const seconds = rational(16);
    const angle = rational(0) + minutes / 60 + seconds / 3600;
    if (!Number.isFinite(angle) || minutes >= 60 || seconds >= 60 || angle > (tag === 2 ? 90 : 180)) invalid();
    return ref === negative && angle !== 0 ? -angle : angle;
  }

  return { lat: await coordinate(2), lon: await coordinate(4) };
}

async function jpegExif(file: Blob, read: Read) {
  for (let at = 2; at < file.size;) {
    const header = await read(file, at, 4);
    if (header.getUint8(0) !== 0xff) invalid();
    const marker = header.getUint8(1);
    if (marker === 0xff) { at++; continue; }
    if (!marker || marker === 0xda || marker === 0xd9) break;
    const length = header.getUint16(2);
    if (length < 2) invalid();
    if (marker === 0xe1 && length >= 8 && text(await read(file, at + 4, 6), 0, 6) === 'Exif\0\0') {
      return part(file, at + 10, length - 8);
    }
    at += 2 + length;
  }
  return null;
}

async function pngExif(file: Blob, read: Read) {
  for (let at = 8; at < file.size;) {
    const chunk = await read(file, at, 8);
    const length = chunk.getUint32(0);
    const type = text(chunk, 4);
    if (type === 'IEND') break;
    if (type === 'eXIf') {
      const data = await read(file, at + 4, length + 8);
      let crc = -1;
      for (let i = 0; i < length + 4; i++) {
        crc ^= data.getUint8(i);
        for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
      }
      if ((~crc >>> 0) !== data.getUint32(length + 4)) invalid();
      return part(file, at + 8, length);
    }
    at += length + 12;
  }
  return null;
}

// HEIF stores Exif as a numbered item, potentially after a large image.
// Resolve iinf -> iloc instead of scanning compressed bytes for a TIFF header.
async function* boxes(file: Blob, read: Read, at = 0) {
  while (at < file.size) {
    const header = await read(file, at, 8);
    let length = header.getUint32(0) || file.size - at;
    const prefix = length === 1 ? 16 : 8;
    if (prefix === 16) length = Number((await read(file, at + 8, 8)).getBigUint64(0));
    yield { type: text(header, 4), body: part(file, at + prefix, length - prefix) };
    at += length;
  }
}

function exifId(info: DataView) {
  const version = info.getUint8(0);
  if (version > 1) invalid();
  const count = version ? info.getUint32(4) : info.getUint16(4);
  if (count > 4096) invalid();
  let at = version ? 8 : 6;
  let id: number | undefined;
  for (let i = 0; i < count; i++) {
    const size = info.getUint32(at);
    const v = info.getUint8(at + 8);
    if (size < 12 || at + size > info.byteLength || text(info, at + 4) !== 'infe') invalid();
    if (v === 2 || v === 3) {
      const type = at + (v === 2 ? 16 : 18);
      if (type + 4 > at + size) invalid();
      if (text(info, type) === 'Exif') {
        if (id !== undefined || info.getUint16(type - 2) !== 0) invalid();
        id = v === 2 ? info.getUint16(at + 12) : info.getUint32(at + 12);
      }
    }
    at += size;
  }
  if (at !== info.byteLength) invalid();
  return id;
}

function locate(file: Blob, idat: Blob | undefined, locations: DataView, id: number) {
  const version = locations.getUint8(0);
  if (version > 2) invalid();
  const offsetSize = locations.getUint8(4) >> 4;
  const lengthSize = locations.getUint8(4) & 15;
  const baseSize = locations.getUint8(5) >> 4;
  const indexSize = version ? locations.getUint8(5) & 15 : 0;
  let at = 6;
  function take(size: number) {
    if (size > 8) invalid();
    let value = 0;
    for (let i = 0; i < size; i++) value = value * 256 + locations.getUint8(at++);
    if (!Number.isSafeInteger(value)) invalid();
    return value;
  }
  const idSize = version === 2 ? 4 : 2;
  const count = take(idSize);
  if (count > 4096) invalid();
  let result: Blob | null = null;
  for (let i = 0; i < count; i++) {
    const item = take(idSize);
    const method = version ? take(2) : 0;
    const reference = take(2);
    const base = take(baseSize);
    const extents = take(2);
    if (item !== id) {
      at += extents * (indexSize + offsetSize + lengthSize);
      continue;
    }
    const source = method === 0 ? file : method === 1 ? idat : undefined;
    if (result || !source || reference !== 0 || extents !== 1) invalid();
    take(indexSize);
    result = part(source, base + take(offsetSize), take(lengthSize));
  }
  if (at !== locations.byteLength) invalid();
  return result;
}

async function heifExif(file: Blob, read: Read) {
  for await (const box of boxes(file, read)) {
    if (box.type !== 'meta') continue;
    const items = new Map<string, Blob>();
    for await (const { type, body } of boxes(box.body, read, 4)) {
      if (type !== 'iinf' && type !== 'iloc' && type !== 'idat') continue;
      if (items.has(type)) invalid();
      items.set(type, body);
    }
    const info = items.get('iinf');
    const locations = items.get('iloc');
    if (!info || !locations) return null;
    const id = exifId(await read(info, 0, info.size));
    if (id === undefined) return null;
    const item = locate(file, items.get('idat'), await read(locations, 0, locations.size), id);
    if (!item) return null;
    // Offset is relative to the end of this field. ImageIO typically writes
    // six bytes of Exif preamble, while other encoders omit it entirely.
    const start = 4 + (await read(item, 0, 4)).getUint32(0);
    return part(item, start, item.size - start);
  }
  return null;
}

/** Read WGS84 GPS metadata locally without decoding, storing or uploading the image. */
export async function photoPosition(file: File): Promise<{ lat: number; lon: number } | null> {
  let remaining = 1024 * 1024;
  let seeks = 256;
  const read: Read = async (source, offset, length) => {
    if (--seeks < 0 || (remaining -= length) < 0) invalid();
    return new DataView(await part(source, offset, length).arrayBuffer());
  };
  try {
    const header = await read(file, 0, 8);
    let tiff: Blob | null = file;
    if (header.getUint16(0) === 0xffd8) tiff = await jpegExif(file, read);
    else if (text(header, 0, 8) === '\x89PNG\r\n\x1a\n') tiff = await pngExif(file, read);
    else if (text(header, 4) === 'ftyp') tiff = await heifExif(file, read);
    return tiff ? await tiffPosition(tiff, read) : null;
  } catch {
    return null;
  }
}
