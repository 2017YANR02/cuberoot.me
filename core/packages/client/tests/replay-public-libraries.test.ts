import { afterEach, expect, it, vi } from 'vitest';
import { loadAlg } from '@cuberoot/shared/alg';
import { createReconstructionLibraryCache } from '@cuberoot/timer-ui/reconstruct/library-cache';
import { readPublishedLibraries, verifyPublishedReplaySets } from '../scripts/sync-replay-libraries.mts';

const entry = { id: 1, name: 'Pair', setup: "R U' R'", algs: [[{ alg: "R U R'" }]] };
const file = { puzzle: '3x3', set: 'adv-f2l', cases: [entry] };
const row = { puzzle: file.puzzle, setSlug: file.set, count: 1, updatedAt: '2026-12-27T10:00:00Z' };
afterEach(() => vi.unstubAllGlobals());

it('reads the entire publication and verifies the catalog again before accepting a snapshot', async () => {
  const read = vi.fn(async (url: string) => url.endsWith('/sets') ? [row] : file);
  await expect(readPublishedLibraries(async () => [row])).rejects.toThrow('Missing published set');
  const result = await readPublishedLibraries(read,['3x3/adv-f2l']);
  expect(result.files['3x3/adv-f2l']).toEqual(file);
  expect(result.manifest).toEqual([{ ...row, algorithms: 1, sha256: expect.stringMatching(/^[0-9a-f]{64}$/) }]);
  expect(read).toHaveBeenCalledTimes(3);
  read.mockResolvedValueOnce([row]).mockResolvedValueOnce(file).mockResolvedValueOnce([{ ...row, count: 2 }]);
  await expect(readPublishedLibraries(read,['3x3/adv-f2l'])).rejects.toThrow('Catalog changed');
});

it('rejects production snapshot drift even when the case counts agree', async () => {
  const live={...file,set:'f2l'} as unknown as import('@cuberoot/shared/alg').AlgFile;
  const snapshot={...live,cases:[{...entry,name:'Changed'}]};
  await expect(verifyPublishedReplaySets({'3x3/f2l':live},async()=>snapshot)).rejects.toThrow('Site and API differ');
  await expect(verifyPublishedReplaySets({'3x3/f2l':live},async()=>file)).rejects.toThrow('Invalid public snapshot');
});

it('rejects missing, duplicated or empty training data without changing approved labels', async () => {
  for (const cases of [[], [entry,entry], [{ ...entry, algs: [[{ alg: '' }]] }]]) {
    const read = async (url:string) => url.endsWith('/sets') ? [{ ...row, count: cases.length || 1 }] : { ...file,cases };
    await expect(readPublishedLibraries(read,['3x3/adv-f2l'])).rejects.toThrow();
  }
  await expect(readPublishedLibraries(async () => [row,row])).rejects.toThrow('duplicate');
  await expect(readPublishedLibraries(async () => [{...row,setSlug:'../private'}])).rejects.toThrow();
});

it('recovers a public reconstruction after 403 through the site snapshot, without forwarding credentials', async () => {
  const network = vi.fn().mockResolvedValueOnce(new Response('', {status:403})).mockResolvedValueOnce(Response.json(file));
  vi.stubGlobal('fetch',network);
  const cache = createReconstructionLibraryCache();
  expect((await cache.load(file.set)).cases[0].id).toBe(1);
  await cache.load(file.set);
  expect(network).toHaveBeenCalledTimes(2);
  expect(network).toHaveBeenLastCalledWith('/api/alg/snapshot/3x3/adv-f2l',expect.objectContaining({credentials:'omit'}));
});

it.each([401,404,429,503])('preserves public HTTP %i and never falls back for admin refreshes', async status => {
  const network = vi.fn().mockResolvedValueOnce(new Response('',{status})).mockResolvedValueOnce(new Response('',{status:403}));
  vi.stubGlobal('fetch',network);
  await expect(createReconstructionLibraryCache().load('oll')).rejects.toThrow('HTTP '+status);
  await expect(loadAlg('3x3','oll',{fresh:true,publicSnapshotOnForbidden:true})).rejects.toThrow('403');
  expect(network).toHaveBeenCalledTimes(2);
});

it('never caches an invalid fallback and retries the source after recovery', async () => {
  const network = vi.fn().mockResolvedValueOnce(new Response('',{status:403}))
    .mockResolvedValueOnce(Response.json({...file,set:'f2l'})).mockResolvedValueOnce(Response.json(file));
  vi.stubGlobal('fetch',network);
  const cache = createReconstructionLibraryCache();
  await expect(cache.load(file.set)).rejects.toThrow('Invalid alg snapshot');
  expect(await cache.load(file.set)).toMatchObject(file);
  expect(network).toHaveBeenCalledTimes(3);
});
