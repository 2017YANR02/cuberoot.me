"""Share content-addressed images across Space GLBs without changing their meshes."""
import hashlib
import json
import os
import struct
import tempfile
from contextlib import contextmanager
from pathlib import Path

CHUNK_SIZE = 1024 * 1024


@contextmanager
def _atomic_output(path):
    """Stage on the destination volume; a failed write never truncates the last export."""
    path.parent.mkdir(parents=True, exist_ok=True)
    staging = path.parent / '.tmp'
    staging.mkdir(exist_ok=True)
    pending = None
    try:
        with tempfile.NamedTemporaryFile(dir=staging, delete=False) as stream:
            pending = Path(stream.name)
            yield stream
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(pending, path)
    finally:
        if pending is not None and pending.exists():
            pending.unlink()


def atomic_write(path, data):
    with _atomic_output(path) as stream:
        stream.write(data)


def blend_receipt(path, expected=None):
    """Hash a stable on-disk observation. Only a clean full export supplies a pre-load stamp."""
    def stamp(s):
        return f'{s.st_dev}:{s.st_ino}:{s.st_size}:{s.st_mtime_ns}:{s.st_ctime_ns}'

    fields = {'blendBinding': 'observed'}
    with path.open('rb') as stream:
        start = stamp(os.fstat(stream.fileno()))
        digest = hashlib.file_digest(stream, 'sha256').hexdigest()
        current = path.stat()
        if start != stamp(os.fstat(stream.fileno())) or start != stamp(current):
            return fields
    fields['blendSha256'] = digest
    if expected == start and current.st_nlink == 1 and path.resolve() == path:
        fields['blendBinding'] = 'recorded'
    return fields


def _read_document(stream):
    size = os.fstat(stream.fileno()).st_size
    header = stream.read(20)
    if size < 28 or len(header) != 20:
        raise ValueError('Truncated GLB')
    magic, version, length, json_length, kind = struct.unpack('<IIIII', header)
    if magic != 0x46546C67 or version != 2 or length != size:
        raise ValueError('Invalid GLB header')
    binary_start = 28 + json_length
    if kind != 0x4E4F534A or binary_start > size:
        raise ValueError('Expected GLB JSON chunk')
    document = json.loads(stream.read(json_length))
    header = stream.read(8)
    if len(header) != 8:
        raise ValueError('Truncated GLB binary header')
    binary_length, binary_kind = struct.unpack('<II', header)
    if binary_kind != 0x004E4942 or binary_length != size - binary_start:
        raise ValueError('Invalid GLB binary chunk')
    for view in document.get('bufferViews', []):
        offset, length = view.get('byteOffset', 0), view.get('byteLength')
        if (view.get('buffer', 0) != 0 or type(offset) is not int or type(length) is not int
                or offset < 0 or length < 0 or offset + length > binary_length):
            raise ValueError('GLB buffer view exceeds its binary chunk')
    return document, binary_start


def _chunks(stream, start, length):
    stream.seek(start)
    while length:
        data = stream.read(min(length, CHUNK_SIZE))
        if not data:
            raise ValueError('Truncated GLB binary data')
        yield data
        length -= len(data)


def _digest(chunks, output=None):
    digest = hashlib.sha256()
    for data in chunks:
        if output is not None:
            output.write(data)
        digest.update(data)
    return digest.hexdigest()


def _references(value):
    if isinstance(value, dict):
        for key, item in value.items():
            if key == 'bufferView':
                yield value
            else:
                yield from _references(item)
    elif isinstance(value, list):
        for item in value:
            yield from _references(item)


def _plan(stream, document, binary_start):
    views = document.get('bufferViews', [])
    refs = list(_references(document))
    for ref in refs:
        index = ref['bufferView']
        if type(index) is not int or not 0 <= index < len(views):
            raise ValueError('Invalid GLB buffer view index')

    image_hashes = {}
    textures = {}
    for image in document.get('images', []):
        if 'bufferView' not in image:
            continue
        index = image.pop('bufferView')
        view = views[index]
        start, size = binary_start + view.get('byteOffset', 0), view['byteLength']
        if index not in image_hashes:
            image_hashes[index] = _digest(_chunks(stream, start, size))
        suffix = {'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp'}[image.pop('mimeType')]
        name = 'textures/' + image_hashes[index][:24] + suffix
        textures[name] = (start, size, image_hashes[index])
        image['uri'] = name

    # Images now have URIs. Keep any views still referenced by geometry.
    refs = [ref for ref in refs if 'bufferView' in ref]
    referenced = {ref['bufferView'] for ref in refs}
    remap = {}
    new_views = []
    spans = []
    length = 0
    # Keep document order even for overlapping or out-of-order source ranges.
    for index, view in enumerate(views):
        if index in image_hashes and index not in referenced:
            continue
        padding = -length % 4
        spans.append((padding, binary_start + view.get('byteOffset', 0), view['byteLength']))
        view['byteOffset'] = length + padding
        length = view['byteOffset'] + view['byteLength']
        remap[index] = len(new_views)
        new_views.append(view)
    for ref in refs:
        ref['bufferView'] = remap[ref['bufferView']]
    document['bufferViews'] = new_views
    document['buffers'] = [{'byteLength': length}]
    return spans, textures, length


def _packed_chunks(stream, encoded, spans, length, total):
    yield struct.pack('<IIIII', 0x46546C67, 2, total, len(encoded), 0x4E4F534A)
    yield encoded
    yield struct.pack('<II', length + (-length % 4), 0x004E4942)
    for padding, start, size in spans:
        if padding:
            yield b'\0' * padding
        yield from _chunks(stream, start, size)
    yield b'\0' * (-length % 4)


def _write_texture(stream, path, start, size, expected):
    if path.exists() and path.stat().st_size == size:
        with path.open('rb') as existing:
            if hashlib.file_digest(existing, 'sha256').hexdigest() == expected:
                return
    with _atomic_output(path) as output:
        if _digest(_chunks(stream, start, size), output) != expected:
            raise ValueError('GLB image changed during packing')


def pack(source, target):
    # Close the source before replacing the destination for in-place packing.
    with _atomic_output(target) as output, source.open('rb') as stream:
        document, binary_start = _read_document(stream)
        spans, textures, length = _plan(stream, document, binary_start)
        images = sorted({image['uri'] for image in document.get('images', [])})
        encoded = json.dumps(document, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
        del document
        encoded += b' ' * (-len(encoded) % 4)
        total = 28 + len(encoded) + length + (-length % 4)
        if total > 0xFFFFFFFF:
            raise ValueError('Packed GLB exceeds the 32-bit length limit')
        for name, spec in textures.items():
            _write_texture(stream, target.parent / name, *spec)
        digest = _digest(_packed_chunks(stream, encoded, spans, length, total), output)
        if output.tell() != total:
            raise ValueError('Packed GLB size mismatch')
    return {'sha256': digest, 'bytes': total, 'textures': images, 'schemaVersion': 2}


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--directory', type=Path, required=True)
    args = parser.parse_args()
    for path in args.directory.glob('*.glb'):
        entry = json.loads(path.with_suffix('.json').read_text(encoding='utf-8'))
        entry.update(pack(path, path))
        atomic_write(path.with_suffix('.json'), (json.dumps(entry, indent=2) + '\n').encode('utf-8'))
        print(path.stem, entry['bytes'])
