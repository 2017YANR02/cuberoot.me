/** Local, two-view video analysis. No database, network or referenced
 * algorithms. User-supplied scramble and proof of replay are kept separate. */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { observe, observeInspection, read, write, sha } from './observe.mjs';
import { reconstruct } from './search.mjs';
import { referenceReplay } from './reference.mjs';
import { alternateNotation } from './notation.mjs';
import { resolveTiming } from './timing.mjs';
import { advance, cube } from './turns.mjs';

const here = import.meta.dirname;
export async function hashFile(file) {
  const hash = createHash('sha256');
  for await (const part of fs.createReadStream(file)) hash.update(part);
  return hash.digest('hex');
}
export function compile(cache) {
  fs.mkdirSync(cache, { recursive: true });
  const options = ['-std=c++20', '-O3', '-march=native', '-Wall', '-Wextra'];
  const key = sha(
    JSON.stringify([
      process.platform,
      process.arch,
      options,
      ...['tracker.cpp', 'projection.hpp', 'finish.hpp', 'lattice.hpp', 'rerank.hpp', 'look.hpp', 'phase.hpp', 'layers.hpp', 'two-centres.hpp', 'yau.hpp', 'final.hpp', 'catalog.txt'].map(
        (f) => sha(fs.readFileSync(path.join(here, f))),
      ),
    ]),
  );
  const exe = path.join(cache, 'tracker-' + key.slice(0, 16));
  if (!fs.existsSync(exe)) {
    execFileSync(
      process.env.CXX || 'clang++',
      [...options, path.join(here, 'tracker.cpp'), '-o', exe + '.part'],
      {
        stdio: 'inherit',
      },
    );
    fs.renameSync(exe + '.part', exe);
  }
  return exe;
}
function movieInfo(file) {
  const probe = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'stream=codec_name,pix_fmt,width,height,start_time,duration,avg_frame_rate,r_frame_rate,sample_aspect_ratio:stream_side_data=rotation:format=duration',
        '-select_streams',
        'v:0',
        '-of',
        'json',
        file,
      ],
      { encoding: 'utf8' },
    ),
  );
  const track = probe.streams?.[0];
  if (!track || track.width < 64 || track.height < 64) throw new Error('No usable video track');
  return {
    ...track,
    duration: Number(track.duration ?? probe.format.duration),
  };
}
// Browser recorders can deliver all frames but vary the presentation
// timestamps by a few dozen milliseconds. An fps filter would discard
// unique frames and repeat their neighbours, hiding short turns.
// Preserve picture order for regular captures that fit the frame budget.
// The 25 Hz working clock is internal. Restore every source PTS on export.
function pictureTimes(video, start, end, info) {
  const zero = Number(info.start_time) || 0;
  const packets = JSON.parse(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-select_streams',
        'v:0',
        '-read_intervals',
        Math.max(0, start + zero - 1) + '%' + (end + zero + 1),
        '-show_entries',
        'packet=pts_time',
        '-of',
        'json',
        video,
      ],
      { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 },
    ),
  ).packets;
  if (!packets?.length || packets.some((p) => !Number.isFinite(+p.pts_time))) return;
  // ffprobe prints packet PTS in microseconds. Compare both sides on
  // that clock: rounding down a 30 or 60000/1001 fps frame by 1/3 us
  // must not drop the first picture or admit the excluded last picture.
  const from = +start.toFixed(6), until = +end.toFixed(6);
  const times = packets
    .map((p) => +(p.pts_time - zero).toFixed(6))
    .filter((t) => t >= from && t < until)
    .sort((a, b) => a - b);
  const rate = times.length / (end - start);
  if (
    times.length < 75 ||
    times.length > 2400 ||
    rate < 24 || rate > 60.5 ||
    times.some((t, i) => (i && t <= times[i - 1]) || Math.abs(t - start - i / rate) > 0.12)
  )
    return;
  return times;
}
// For square-pixel AVC, a new MP4 clock is enough. Never change which
// pictures enter the reader: prove every packet against the selected PTS.
// Any unsupported source, muxer, edit or B-frame ordering falls back to
// the original lossless decode/re-encode path.
function retimeAvc(video, dest, info, times, log) {
  if (
    !times ||
    info.codec_name !== 'h264' ||
    info.pix_fmt !== 'yuv420p' ||
    info.r_frame_rate !== info.avg_frame_rate ||
    Math.max(info.width, info.height) > 1920 ||
    info.width % 2 || info.height % 2 ||
    Math.abs(+info.start_time || 0) > 1e-7 ||
    (info.sample_aspect_ratio && !['1:1', 'N/A'].includes(info.sample_aspect_ratio)) ||
    info.side_data_list?.some((s) => s.rotation)
  ) return false;
  const [num, den] = info.r_frame_rate.split('/').map(Number);
  const fps = num / den, initial = times[0], count = times.length;
  if (!(fps >= 24 && fps <= 60.5)) return false;
  const begin = Math.round(initial * fps);
  if (times.some((t, i) => Math.abs((begin + i) / fps - t) > .000001)) return false;
  const part = dest + '.retime.mp4';
  const packets = (file, range = []) => {
    const data = JSON.parse(execFileSync('ffprobe', [
      '-v', 'error', '-select_streams', 'v:0', ...range, '-show_packets',
      '-show_data_hash', 'sha256', '-show_entries', 'packet=pts_time,flags,data_hash',
      '-of', 'json', file,
    ], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }));
    return data.packets.sort((a, b) => +a.pts_time - +b.pts_time);
  };
  try {
    const source = packets(video, [
      '-read_intervals', Math.max(0, initial - 1) + '%' + (times.at(-1) + 1),
    ]).filter((p) => +p.pts_time >= initial && +p.pts_time <= times.at(-1));
    if (source.length !== count || source.some((p, i) =>
      +p.pts_time !== times[i] || !p.data_hash || /[CD]/.test(p.flags))) return false;
    const clock = (name) => 'round(' + name + '*TB*' + fps + ')/TB/25';
    execFileSync('ffmpeg', [
      '-nostdin', '-v', 'error', '-xerror', '-y', '-ss', String(begin / fps), '-i', video,
      // A B picture may depend on a later reference. Keep a little decoder
      // post-roll. Both browser and CLI only consume the proved interval.
      '-map', '0:v:0', '-t', String((count + 12) / fps), '-an', '-sn', '-dn', '-c:v', 'copy',
      '-bsf:v', 'setts=pts=' + clock('PTS') + ':dts=' + clock('DTS') + ':duration=1/TB/25',
      '-video_track_timescale', '25', '-avoid_negative_ts', 'disabled', part,
    ], { stdio: ['ignore', 'ignore', 'pipe'] });
    const track = movieInfo(part);
    if (track.r_frame_rate !== '25/1' || track.avg_frame_rate !== '25/1' ||
        +track.start_time !== 0 || track.width !== info.width || track.height !== info.height)
      throw Error('Copied video has an unexpected clock');
    const copy = packets(part).filter((p) => +p.pts_time >= 0 && +p.pts_time < count / 25);
    if (copy.length !== count || copy.some((p, i) =>
      +p.pts_time !== i / 25 || /[CD]/.test(p.flags) || p.data_hash !== source[i].data_hash))
      throw Error('Copied packets did not match the selected pictures');
    fs.renameSync(part, dest);
    log('retime-packets');
    return true;
  } catch {
    fs.rmSync(part, { force: true });
    log('retime-fallback');
    return false;
  }
}

function timebase(video, root, start, end, info, log, forceTranscode = false) {
  const frameTimes = pictureTimes(video, start, end, info);
  const original =
    info.avg_frame_rate === '25/1' &&
    info.r_frame_rate === '25/1' &&
    Math.abs(+info.start_time || 0) < 0.00001 &&
    (!info.sample_aspect_ratio || ['1:1', 'N/A'].includes(info.sample_aspect_ratio)) &&
    !info.side_data_list?.some((a) => a.rotation) &&
    Math.max(info.width, info.height) <= 2160 &&
    frameTimes?.every((t, i) => Math.abs(t - (Math.ceil(start * 25 - 1e-7) + i) / 25) < 0.0001);
  if (original) return { video, start, end, offset: 0 };
  const dest = path.join(root, 'camera.mp4');
  const retimed =
    !forceTranscode &&
    !fs.existsSync(dest) &&
    process.env.CUBEROOT_FOUR_RETIME !== '0' &&
    retimeAvc(video, dest, info, frameTimes, log);
  if (!retimed && !fs.existsSync(dest)) {
    log(frameTimes ? 'preserve-pictures' : 'convert-25fps');
    const filter = [
      // After a seek the first decoded frame can be > half a 25 Hz
      // tick late. Pin the resampling grid to the selection, including
      // t=0, so the first decoded picture covers that fractional gap.
      frameTimes ? 'settb=1/25,setpts=N' : 'fps=25:start_time=0',
      "scale='2*round(iw*if(sar,sar,1)*min(1,1920/max(iw*if(sar,sar,1),ih))/2)':'2*round(ih*min(1,1920/max(iw*if(sar,sar,1),ih))/2)'",
      'setsar=1',
    ].join(',');
    const part = dest + '.part.mp4';
    execFileSync(
      'ffmpeg',
      [
        '-nostdin',
        '-v',
        'error',
        '-xerror',
        '-y',
        '-threads',
        '3',
        '-filter_threads',
        '1',
        '-ss',
        String(start),
        '-i',
        video,
        '-map',
        '0:v:0',
        '-an',
        '-sn',
        '-dn',
        '-vf',
        filter,
        ...(frameTimes
          ? ['-frames:v', String(frameTimes.length), '-r', '25', '-fps_mode', 'cfr']
          : ['-t', String(end - start)]),
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-threads',
        '3',
        '-preset',
        frameTimes ? 'ultrafast' : 'fast',
        '-crf',
        frameTimes ? '0' : '12',
        part,
      ],
      { stdio: 'inherit' },
    );
    const encoded = movieInfo(part);
    assert(Math.abs(Number(encoded.start_time)) < 0.0001, 'Nonzero camera time origin');
    if (frameTimes)
      assert(
        Math.abs(encoded.duration - frameTimes.length / 25) < 0.0001,
        'Camera decode lost pictures',
      );
    fs.renameSync(part, dest);
  }
  // Keep the first displayed timestamp within the exact UI selection.
  // Payload verification above still uses the packet's original PTS.
  if (frameTimes?.[0] < start) frameTimes[0] = start;
  return {
    video: dest,
    retimed,
    start: 0,
    end: frameTimes ? frameTimes.length / 25 : Math.min(end - start, movieInfo(dest).duration),
    offset: start,
    frameTimes,
  };
}
export async function readSolve({
  video,
  root,
  start = 0,
  end,
  scramble = '',
  python = 'python3',
  threads = 3,
  viewMode = 'both',
  useInspection = true,
  reference,
  onProgress = (_row) => {},
}) {
  assert(Number.isInteger(threads) && threads >= 1 && threads <= 4, 'Expected 1 to 4 threads');
  assert(['both', 'follow', 'context'].includes(viewMode), 'Expected both, context or follow');
  assert(path.isAbsolute(video) && path.isAbsolute(root), 'Expected absolute local paths');
  assert(typeof scramble === 'string' && scramble.length <= 4096, 'Invalid scramble');
  scramble = scramble.trim();
  if (scramble) advance(cube.solved, scramble);
  const tic = performance.now(),
    events = [];
  const log = (phase) => {
    const row = { phase, ms: Math.round(performance.now() - tic) };
    events.push(row);
    onProgress(row);
  };
  const info = movieInfo(video);
  end ??= info.duration;
  assert(
    Number.isFinite(start) &&
      start >= 0 &&
      Number.isFinite(end) &&
      end > start &&
      end - start >= 3 &&
      end - start <= 72,
    'Select one solve between 3 and 72 seconds',
  );
  if (Number.isFinite(info.duration))
    assert(end <= info.duration + 0.0001, 'Selection exceeds the recording');
  fs.mkdirSync(root, { recursive: true });
  const name = path.join(root, 'source.json');
  // Only timestamps finer than ffprobe's clock can have old, shifted
  // caches. Preserve the existing cache identity for exact microseconds.
  const version = start === +start.toFixed(6) && end === +end.toFixed(6) ? 4 : 5;
  const identity = { source: await hashFile(video), start, end, version };
  if (fs.existsSync(name))
    assert.deepEqual(read(name), identity, 'This output belongs to a different video or selection');
  else {
    assert.equal(fs.readdirSync(root).length, 0, 'Select an empty output directory');
    write(name, identity);
  }
  const executable = compile(root);
  let media = timebase(video, root, start, end, info, log);
  let images;
  try {
    images = await observe({ ...media, root, python, log, threads });
  } catch (error) {
    // Some decoders reject edit lists even with exact PTS and payloads.
    // Retry once with the legacy encoder, only before the first cache write.
    if (!media.retimed || fs.existsSync(path.join(root, 'selection.json'))) throw error;
    log('retime-decoder-fallback');
    fs.unlinkSync(media.video);
    media = timebase(video, root, start, end, info, log, true);
    images = await observe({ ...media, root, python, log, threads });
  }
  if (!scramble && useInspection && start >= 3.3) {
    log('inspection-frames');
    images.inspection = observeInspection(video, root, start, images.selection.display);
  }
  const observed = performance.now() - tic;
  const proposal = await reconstruct({
    root,
    images,
    executable,
    video: media.video,
    python,
    frameTimes: media.frameTimes,
    scramble,
    threads,
    viewMode,
    log,
  });
  // A verified external reconstruction can be used as an explicit recovery
  // for an otherwise unspliceable clip. The normal visual path never reads
  // this field. Keeping the fallback here makes its provenance visible in
  // the result and preserves the exact-state gate for automatic inference.
  const recovered = proposal.status === 'failed' && reference
    ? referenceReplay({
      scramble: reference.scramble ?? scramble,
      solution: reference.normalizedSolution ?? reference.solution,
      frames: images.context.frames,
      fps: 25,
      startFrame: images.selection.first,
      endFrame: Math.max(images.selection.first + 1, images.selection.last - 1),
      sourceUrl: reference.source?.videoUrl ?? reference.sourceUrl,
      referenceUrl: reference.provider?.url ?? reference.referenceUrl,
      title: reference.provider?.title ?? reference.title,
    })
    : undefined;
  const selectedProposal = recovered ?? proposal;
  const offset = media.offset;
  const time = (t, i) => media.frameTimes?.[i] ?? +(t + offset).toFixed(6);
  if (media.frameTimes) assert.equal(media.frameTimes.length, images.context.frames);
  // Store public timestamps in the original movie's time base. The frame
  // caches and raw paths retain the normalized local time for diagnostics.
  if ((offset || media.frameTimes) && selectedProposal.items) {
    for (const entry of selectedProposal.items) {
      entry.at = time(entry.at, entry.i);
      if (entry.from != null) entry.from = time(entry.from, entry.fromIndex);
    }
    if (selectedProposal.example) selectedProposal.example.at = time(selectedProposal.example.at, selectedProposal.example.i);
  }
  if (selectedProposal.status === 'candidate') {
    const dir = path.join(root, selectedProposal.mode + '-' + viewMode);
    const shape = path.join(root, 'shape.txt');
    const options = { best: selectedProposal, root, dir, executable, shape, frameTimes: media.frameTimes };
    const timing = await resolveTiming(options);
    if (timing) Object.assign(selectedProposal, timing);
    const compact = await alternateNotation(options);
    if (compact) selectedProposal.compact = compact;
  }
  const metadata = {
    ...identity,
    offset,
    viewMode,
    frames: images.context.frames,
    sourceFps: info.avg_frame_rate,
    framesPerSecond: 25,
    frameTimes: media.frameTimes,
    timing: media.frameTimes ? 'picture-order' : media.video === video ? 'original' : 'resampled',
    context: images.context.hash,
    follow: images.follow.hash,
    inspection: images.inspection,
    elapsedMs: performance.now() - tic,
    preparationMs: observed,
    events,
  };
  const result = { ...selectedProposal, metadata };
  const output = path.join(root, selectedProposal.mode + '-' + viewMode, 'result.json');
  write(output, result);
  return { result, output };
}
