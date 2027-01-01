// Activate Emscripten 4.0.20, then node build.mjs --build <scratch-directory>.
// Normal worker builds only verify checked-in assets.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const here = import.meta.dirname;
const dest = resolve(here, '../../../../public/vendor/video-recon/nxn');
const version = '5.1.0'; // Match opencv-python-headless in ../../run.mts.
const tree = 'opencv-' + version;
const sdk = '4.0.20';
const url = 'https://codeload.github.com/opencv/opencv/tar.gz/refs/tags/' + version;
const upstream = '638c1dae7e37e45afea21aa217dc667ad7cf57acc66cdf652c074f1e0e5ad6d2';
const notice = 'licenses/OpenCV-DIS.txt';
const modules = ['video', 'imgproc', 'geometry', 'flann', 'core'];
export const disFiles = ['dis.mjs', 'dis.wasm'];
const hashes = {
  'whitelist.json': 'e8336b175fb638cd144ae89db55150de28d9633bf3d1d77485611408e08e016f',
  'dis.mjs': 'b53bac781cb64e305704fb80cddc2524068b0a8d5aa8cf5d33febd4677bb3327',
  'dis.wasm': 'c98d4dfed3279fe700d1e3fdbcc7ef26d78aa80755f838fb19744916417b1062',
  [notice]: 'c8f40acbf045fe31b8cd03ced7e89939783ed595d8365d2fdd34f63900a02652',
};

function verify(file, expected) {
  const sha = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (sha !== expected) throw Error('Unexpected SHA-256 for ' + file + ': ' + sha);
}
export function checkDis(dir = dest) {
  verify(resolve(here, 'whitelist.json'), hashes['whitelist.json']);
  for (const file of [...disFiles, notice]) verify(resolve(dir, file), hashes[file]);
}

function license(dir, emsdk) {
  const text = file => readFileSync(file, 'utf8').trim().replace(/[ \t]+$/gm, '');
  // Some OpenCV translation units still have individual BSD notices.
  const notices = new Set();
  for (const name of modules) for (const sub of ['src', 'include']) {
    const root = resolve(dir, 'modules', name, sub);
    for (const file of readdirSync(root, { recursive: true }).sort()) {
      if (!/\.(cpp|h|hpp|ipp|c)$/.test(file)) continue;
      const head = text(resolve(root, file)).match(/^(?:(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)\s*)+/)?.[0];
      if (head && /redistribution|permission|copyright/i.test(head)) notices.add(head.trim());
    }
  }
  return [
    'CubeRoot video reconstruction | OpenCV ' + version,
    'DIS and remap use unmodified upstream code and the official OpenCV.js bindings generator.',
    'Source archive and SHA-256', url, upstream, '',
    ...['COPYRIGHT', 'LICENSE', '3rdparty/zlib/LICENSE'].map(file => text(resolve(dir, file))),
    ...notices,
    text(resolve(dir, 'modules/js/src/core_bindings.cpp')).split('#include')[0].trim(),
    text(resolve(dir, 'modules/js/generator/embindgen.py')).split('from __future__')[0].trim(),
    'Emscripten ' + sdk,
    ...['LICENSE', 'system/lib/libc/musl/COPYRIGHT', 'system/lib/libcxx/LICENSE.TXT', 'system/lib/libcxxabi/LICENSE.TXT']
      .map(file => text(resolve(emsdk, 'upstream/emscripten', file))), '',
  ].join('\n\n');
}

function build(base) {
  if (!base || !process.env.EMSDK) throw Error('Expected emsdk_env.sh and --build <scratch-directory>');
  const cwd = mkdtempSync(resolve(base, 'dis-'));
  const env = { ...process.env, TMPDIR: cwd, EMCC_CORES: '1', BINARYEN_CORES: '1' };
  const run = (name, args) => execFileSync(name, args, { cwd, env, stdio: 'inherit' });
  console.log('Building in ' + cwd);
  if (!execFileSync('emcc', ['--version'], { env, encoding: 'utf8' }).includes(' ' + sdk + ' ')) {
    throw Error('Expected Emscripten ' + sdk);
  }
  const archive = resolve(cwd, 'opencv.tar.gz');
  if (env.OPENCV_ARCHIVE) copyFileSync(env.OPENCV_ARCHIVE, archive);
  else run('curl', ['-fsSL', '--retry', '3', '-o', archive, url]);
  verify(archive, upstream);
  run('tar', ['-xzf', archive]);
  const release = '-O3 -DNDEBUG -ffile-prefix-map=' + cwd + '=.';
  const disable = [
    'OPENCL', 'IPP', 'TBB', 'OPENMP', 'UNIFONT', 'HARFBUZZ', 'JASPER', 'EIGEN', 'LAPACK',
    'PROTOBUF', 'ITT', 'ADE', 'QUIRC', 'JPEG', 'PNG', 'TIFF', 'WEBP', 'OPENJPEG', 'OPENEXR',
    'FFMPEG', 'GSTREAMER', 'V4L', 'AVIF', 'CAROTENE', 'KLEIDICV',
  ];
  run('emcmake', [
    'cmake', '-S', tree, '-B', 'build', '-G', 'Unix Makefiles', '-DCMAKE_BUILD_TYPE=Release',
    '-DCMAKE_CXX_FLAGS=-msimd128 -ffp-contract=off', '-DCMAKE_C_FLAGS=-msimd128 -ffp-contract=off',
    '-DCMAKE_EXPORT_COMPILE_COMMANDS=ON', '-DCMAKE_CXX_FLAGS_RELEASE=' + release, '-DCMAKE_C_FLAGS_RELEASE=' + release,
    '-DOPENCV_TIMESTAMP=', '-DBUILD_INFO_SKIP_TIMESTAMP=ON', '-DBUILD_INFO_SKIP_SYSTEM_VERSION=ON',
    '-DBUILD_LIST=core,geometry,imgproc,video', '-DBUILD_SHARED_LIBS=OFF', '-DBUILD_APPS=OFF',
    '-DBUILD_opencv_apps=OFF', '-DBUILD_TESTS=OFF', '-DBUILD_PERF_TESTS=OFF', '-DBUILD_EXAMPLES=OFF',
    '-DBUILD_DOCS=OFF', '-DBUILD_JAVA=OFF', '-DBUILD_opencv_js=OFF', '-DBUILD_opencv_python3=OFF',
    ...disable.map(name => '-DWITH_' + name + '=OFF'),
    '-DBUILD_ZLIB=ON', '-DCPU_BASELINE=', '-DCPU_DISPATCH=', '-DENABLE_PRECOMPILED_HEADERS=OFF',
    '-DOPENCV_DISABLE_FILESYSTEM_SUPPORT=ON', '-DOPENCV_DISABLE_THREAD_SUPPORT=ON', '-DENABLE_PIC=OFF', '-DCV_TRACE=OFF',
  ]);
  // OpenCV otherwise bakes the local checkout, machine paths and compiler flags into the binary.
  writeFileSync(resolve(cwd, 'build/modules/core/version_string.inc'),
    JSON.stringify('OpenCV ' + version + ' | Emscripten ' + sdk + ' | DIS optical flow') + '\n');
  run('cmake', ['--build', 'build', '--parallel', '1', '--target', 'opencv_video']);
  // Generate the official OpenCV.js bindings. Its Mat helpers reference the
  // segmentation namespace, so include that header even without the photo library.
  const [major, minor, patch] = version.split('.').map(Number);
  const headers = [
    'core/include/opencv2/core.hpp', 'imgproc/include/opencv2/imgproc.hpp',
    'video/include/opencv2/video/tracking.hpp', 'geometry/include/opencv2/geometry/2d.hpp',
    'photo/include/opencv2/photo/segmentation.hpp',
  ];
  writeFileSync(resolve(cwd, 'gen_js_config.json'), JSON.stringify({
    headers: headers.map(path => tree + '/modules/' + path),
    core_bindings_file_path: tree + '/modules/js/src/core_bindings.cpp',
    preprocessor_definitions: {
      CV_VERSION_MAJOR: major, CV_VERSION_MINOR: minor, CV_VERSION_PATCH: patch,
      OPENCV_ABI_COMPATIBILITY: major * 100, OPENCV_BINDINGS_PARSER: 1, OPENCV_HAVE_FILESYSTEM_SUPPORT: 0,
      ...Object.fromEntries(modules.map(name => ['HAVE_OPENCV_' + name.toUpperCase(), 1])),
    },
  }));
  run('python3', [
    '-B', tree + '/modules/js/generator/embindgen.py', '--parser', tree + '/modules/python/src2/hdr_parser.py',
    '--output_file', 'bindings.cpp', '--config', 'gen_js_config.json', '--whitelist', resolve(here, 'whitelist.json'),
  ]);
  run('em++', [
    'bindings.cpp', '--bind', '-Ibuild', '-I' + tree + '/include',
    ...['photo', ...modules].map(name => '-I' + tree + '/modules/' + name + '/include'),
    ...modules.map(name => 'build/lib/libopencv_' + name + '.a'), 'build/3rdparty/lib/libzlib.a',
    '-std=c++17', '-msimd128', '-ffp-contract=off', '-DNDEBUG', '-O3', '-sSTACK_SIZE=524288',
    '-sALLOW_MEMORY_GROWTH=1', '-sFILESYSTEM=0', '-sENVIRONMENT=web,worker', '-sMODULARIZE=1', '-sEXPORT_ES6=1',
    '-sDYNAMIC_EXECUTION=0', '-Wl,--threads=1', '-o', 'dis.mjs',
  ]);
  mkdirSync(resolve(cwd, 'licenses'), { recursive: true });
  writeFileSync(resolve(cwd, notice), license(resolve(cwd, tree), env.EMSDK));
  checkDis(cwd);
  mkdirSync(resolve(dest, 'licenses'), { recursive: true });
  for (const file of [...disFiles, notice]) {
    copyFileSync(resolve(cwd, file), resolve(dest, file));
    chmodSync(resolve(dest, file), 0o644);
  }
}

if (process.argv[1] === import.meta.filename) {
  if (process.argv[2] === '--build') build(process.argv[3]);
  else checkDis();
}
