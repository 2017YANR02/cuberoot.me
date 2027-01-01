// Compile the normal Space and Atlas entries without a running Next server.
// No alternative renderer, world catalogue, query parser or UI is maintained here.
import { build } from 'esbuild';
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwind from '@tailwindcss/postcss';
import frost from '../../postcss-glisse-frost.cjs';
import corners from '../../postcss-corner-shapes.cjs';

const dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(dir, '../..');
const outdir = resolve(process.argv[2]);
const postcss = createRequire(import.meta.resolve('@tailwindcss/postcss'))('postcss');
const game = join(root, 'app/[lang]/space');
const adapters = {
  'next/navigation': "export * from './navigation'",
  'next/link': "export {default} from './links'; export const useLinkStatus=()=>({pending:false});",
  'next/dynamic':
    "import { lazy, Suspense } from 'react'; export default function dynamic(load,{loading:Loading}={}) {const C=lazy(async()=>({default:await load()})); return props=><Suspense fallback={Loading?<Loading/>:null}><C {...props}/></Suspense>}",
  'next/image': 'export default function Image({unoptimized,priority,...props}) {return <img {...props}/>}',
  '@/components/AppLink': "export { default } from './links'",
  '@/components/BackHome': "export { Back as default } from './links'",
  '@/components/PageBackLink': "export { Back as default } from './links'",
};
// Code-split chunks are under /chunks, worker entry points at the origin.
// Generate the entry paths and their URL rewrites from a single list.
const workers = {
  glass: join(game, 'space-shanghai-glass.worker.ts'),
  districts: join(game, 'space-shanghai-detail.worker.ts'),
  puzzle: fileURLToPath(import.meta.resolve('@cuberoot/puzzle-render-core/engine/nxn/setup.worker')),
  background: fileURLToPath(import.meta.resolve('@cuberoot/app-ui/home-scene.worker')),
};
const plugins = [
  {
    name: 'space-shell',
    setup(b) {
      b.onResolve({ filter: /^(next\/|@\/components\/)/ }, (args) =>
        Object.hasOwn(adapters, args.path) ? { path: args.path, namespace: 'host' } : undefined,
      );
      b.onLoad({ filter: /.*/, namespace: 'host' }, ({ path }) => ({
        contents: adapters[path],
        resolveDir: dir,
        loader: 'tsx',
      }));
      b.onLoad({ filter: /\/(space-shanghai-reflections|space-shanghai-districts|home-scene|setup_worker_client)\.ts$/ }, async ({ path }) => {
        let contents = await readFile(path, 'utf8');
        for (const [name, file] of Object.entries(workers))
          contents = contents.replaceAll('./' + basename(file), '/' + name + '.js');
        return { contents, loader: 'ts' };
      });
      b.onLoad({ filter: /\.css$/ }, async ({ path }) => {
        const input = await readFile(path, 'utf8');
        const sheet = await postcss([tailwind({ base: root }), frost(), corners()]).process(input, { from: path });
        return { contents: sheet.css, loader: 'css', resolveDir: dirname(path) };
      });
    },
  },
];

await mkdir(outdir, { recursive: true });
const bundle = await build({
  absWorkingDir: root,
  entryPoints: {
    game: join(dir, 'entry.tsx'),
    ...workers,
  },
  outdir,
  bundle: true,
  format: 'esm',
  target: 'safari18',
  splitting: true,
  metafile: true,
  jsx: 'automatic',
  minify: true,
  legalComments: 'linked',
  external: ['node:*', '/assets/*', '/icons/*', '/images/*', '/fonts/*', '/vendor/*'],
  loader: { '.svg': 'file', '.ttf': 'file', '.woff2': 'file', '.png': 'file' },
  assetNames: 'media/[name]-[hash]',
  chunkNames: 'chunks/[name]-[hash]',
  plugins,
  define: {
    'process.env.NODE_ENV': '"production"',
    'process.env.NEXT_PUBLIC_SPACE_BLENDER': '"1"',
    'process.env.NEXT_PUBLIC_SPACE_OFFLINE': '"1"',
    'process.env.NEXT_PUBLIC_SPACE_STREAMING': '"1"',
    'process.env.NEXT_PUBLIC_SPACE_BASIS': '"0"',
    'process.env': '{}',
  },
  logLimit: 7,
});
// A new Worker URL can silently work in Next and still fetch TypeScript
// from a split chunk in the installed app. Do not sign a broken snapshot.
for (const output of Object.keys(bundle.metafile.outputs).filter(f => f.endsWith('.js'))) {
  const content = await readFile(resolve(root, output), 'utf8');
  if (/\.worker\.ts\b/.test(content)) throw Error('Unbundled worker in ' + output);
}
if (process.env.SPACE_BUNDLE_PROFILE)
  await writeFile(process.env.SPACE_BUNDLE_PROFILE, JSON.stringify(bundle.metafile));
const theme = await build({
  entryPoints: [join(root, 'lib/theme-bootstrap.ts')],
  platform: 'browser',
  bundle: true,
  format: 'esm',
  write: false,
  loader: { '.css': 'empty' },
  external: ['node:*'],
});
const { THEME_BOOTSTRAP } = await import(
  'data:text/javascript;base64,' + Buffer.from(theme.outputFiles[0].contents).toString('base64')
);
await writeFile(join(outdir, 'appearance.js'), THEME_BOOTSTRAP);
const twister = createRequire(import.meta.resolve('@cuberoot/puzzle-render-core/engine/nxn/twister'));
await copyFile(twister.resolve('@cuberoot/stack-kernel/wasm'), join(outdir, 'chunks', 'stack_kernel_bg.wasm'));
const css = Object.keys(bundle.metafile.outputs).filter((k) => k.endsWith('/game.css'));
if (css.length !== 1) throw Error('Missing stylesheet');
await writeFile(
  join(outdir, 'index.html'),
  `<!doctype html><html><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="icon" href="/icons/CubeRoot-mark.svg">
<link rel="stylesheet" href="/game.css">
<script src="/appearance.js"></script>
<script type="module" src="/game.js"></script>
</head><body><div id="space-root"></div></body></html>`,
);
if (process.argv.includes('--assets')) {
  const { packageWorld } = await import('./world.mjs');
  await packageWorld(root, outdir);
}
console.log('Bundled', Object.keys(bundle.metafile.inputs).length, 'modules for Cube Space');
