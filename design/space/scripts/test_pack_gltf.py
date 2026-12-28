"""Small real GLB fixtures exercise binary remapping, image sharing and corruption."""
import base64
import hashlib
import json
import struct
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from pack_gltf import pack


def glb(document, binary):
    encoded = json.dumps(document, separators=(',', ':'), ensure_ascii=False).encode()
    encoded += b' ' * (-len(encoded) % 4)
    binary += b'\0' * (-len(binary) % 4)
    header = struct.pack('<IIIII', 0x46546C67, 2, 28 + len(encoded) + len(binary), len(encoded), 0x4E4F534A)
    return header + encoded + struct.pack('<II', len(binary), 0x004E4942) + binary


class PackTests(unittest.TestCase):
    root = Path(__file__).resolve().parents[3] / '.tmp/png/space-blender'

    def setUp(self):
        self.root.mkdir(parents=True, exist_ok=True)
        self.folder = tempfile.TemporaryDirectory(dir=self.root)
        self.addCleanup(self.folder.cleanup)
        self.directory = Path(self.folder.name)

    def test_image_removal_keeps_geometry_and_shared_attribute_offsets(self):
        pixels = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=')
        image_data = pixels + b'\0' * (-len(pixels) % 4)
        vertices = struct.pack('<9f', 0, 0, 0, 1, 0, 0, 0, 1, 0)
        binary = image_data + vertices
        document = {
            'asset': {'version': '2.0'},
            'buffers': [{'byteLength': len(binary)}],
            'bufferViews': [{'buffer': 0, 'byteLength': len(pixels)}, {'buffer': 0, 'byteOffset': len(image_data), 'byteLength': len(vertices)}],
            'images': [{'bufferView': 0, 'mimeType': 'image/png'}],
            'accessors': [{'bufferView': 1, 'componentType': 5126, 'count': 3, 'type': 'VEC3'}],
            'meshes': [{'primitives': [{'attributes': {'POSITION': 0, '_BUILDINGDATA': 0}}]}],
        }
        source = self.directory / 'input.glb'
        source.write_bytes(glb(document, binary))
        target = self.directory / 'output.glb'
        summary = pack(source, target)
        raw = target.read_bytes()
        size = struct.unpack_from('<I', raw, 12)[0]
        result = json.loads(raw[20:20 + size])
        self.assertEqual(raw[28 + size:], vertices)
        self.assertEqual(result['accessors'][0]['bufferView'], 0)
        self.assertEqual(result['meshes'], document['meshes'])
        texture = self.directory / summary['textures'][0]
        self.assertEqual(texture.read_bytes(), pixels)
        texture.write_bytes(b'!' * len(pixels))
        self.assertEqual(pack(source, target), summary)
        self.assertEqual(texture.read_bytes(), pixels)
        self.assertEqual(pack(target, target), summary)
        self.assertEqual(len(list((self.directory / 'textures').glob('*.png'))), 1)

    def test_shared_views_and_padding_match_exact_bytes_in_place(self):
        path = self.directory / 'shared.glb'
        path.write_bytes(glb({
            'asset': {'version': '2.0', 'generator': '上海'},
            'bufferViews': [{'byteOffset': 4, 'byteLength': 5}, {'byteLength': 3}],
            'images': [{'bufferView': 0, 'mimeType': 'image/png'}] * 2 + [{'uri': 'sky.jpg'}],
            'accessors': [{'bufferView': 0}, {'bufferView': 1}],
            'buffers': [{'byteLength': 9}],
        }, b'abc.defgh'))
        name = 'textures/' + hashlib.sha256(b'defgh').hexdigest()[:24] + '.png'
        expected = glb({
            'asset': {'version': '2.0', 'generator': '上海'},
            'bufferViews': [{'byteOffset': 0, 'byteLength': 5}, {'byteLength': 3, 'byteOffset': 8}],
            'images': [{'uri': name}, {'uri': name}, {'uri': 'sky.jpg'}],
            'accessors': [{'bufferView': 0}, {'bufferView': 1}],
            'buffers': [{'byteLength': 11}],
        }, b'defgh\0\0\0abc')
        with patch('pack_gltf.CHUNK_SIZE', 2), patch.object(Path, 'read_bytes', side_effect=AssertionError):
            summary = pack(path, path)
        self.assertEqual(path.read_bytes(), expected)
        self.assertEqual((self.directory / name).read_bytes(), b'defgh')
        self.assertEqual(summary, {'bytes': len(expected), 'sha256': hashlib.sha256(expected).hexdigest(),
                                   'textures': ['sky.jpg', name], 'schemaVersion': 2})

    def test_failure_during_flush_keeps_original_and_cleans_staging(self):
        path = self.directory / 'original.glb'
        original = glb({'bufferViews': [{'byteLength': 3}]}, b'abc')
        path.write_bytes(original)
        with patch('pack_gltf.os.fsync', side_effect=OSError('flush failed')), self.assertRaises(OSError):
            pack(path, path)
        self.assertEqual(path.read_bytes(), original)
        self.assertEqual(list((self.directory / '.tmp').iterdir()), [])

    def test_invalid_input_does_not_replace_export(self):
        source, target = self.directory / 'bad.glb', self.directory / 'output.glb'
        target.write_bytes(b'existing export')
        for invalid in (
            b'not a glb',
            struct.pack('<IIIII', 0x46546C67, 2, 28, 0xFFFFFFFF, 0x4E4F534A) + b'\0' * 8,
            glb({'bufferViews': [{'byteLength': 5}]}, b'1234'),
            glb({'bufferViews': [{'byteLength': 4}], 'images': [{'bufferView': -1, 'mimeType': 'image/png'}]}, b'1234'),
        ):
            source.write_bytes(invalid)
            with self.assertRaises(ValueError):
                pack(source, target)
            self.assertEqual(target.read_bytes(), b'existing export')


if __name__ == '__main__':
    unittest.main()
