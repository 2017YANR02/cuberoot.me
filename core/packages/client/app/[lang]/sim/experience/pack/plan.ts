import type { BoxSpec } from '@/lib/wca-hardware/kits/types';
import { partsOf, type RetailPart } from '@/lib/wca-hardware/kits/contents';
import type { Pair } from '@/lib/wca-hardware/wca-types';
import type { Cue } from '../unboxAudio';

export type Chapter = [start: number, seek: number, label: Pair];

export function paper(part: RetailPart) {
  return ['card', 'manual', 'guide', 'poster', 'stickers'].includes(part.kind);
}

export function enclosure(parts: RetailPart[]) {
  return parts.find(p => p.kind === 'case') ?? parts.find(p => p.kind === 'charger' && p.hinge);
}

export function canOpen(part: RetailPart, brand: string) {
  if (part.openTop) return false;
  return part.kind === 'driver' && part.print === 'Bell V2'
    || part.kind === 'case' || part.kind === 'box' || (part.kind === 'charger' && !!part.hinge)
    || (part.kind === 'opener' && brand === 'GAN');
}

export function handleSound(part: RetailPart) {
  if (part.kind === 'case' || part.kind === 'charger') {
    return part.hinge === 'lift' || part.hinge === 'slide' ? 'slipCover' : part.hinge === 'zip' ? 'tray' : 'caseBase';
  }
  if (part.kind === 'box') return 'accessoryBox';
  if (part.kind === 'driver' && part.print === 'Bell V2') return 'magneticBit';
  return paper(part) ? 'paper' : 'tool';
}

export function lowerTray(spec: BoxSpec, parts: RetailPart[]) {
  const storage = enclosure(parts);
  return parts.length > 0 && (spec.clearShell || (spec.aperture || spec.box === 'window') && !spec.mm ||
    spec.faceRatio != null && spec.faceRatio >= .81 && spec.faceRatio <= 1.23 &&
      parts.some(p => p !== storage && !paper(p)));
}

// Time segments for each physical action. All motion, sound and the chapter
// controls read the same schedule. A missing case or leaflet takes no time.
export function retailPlan(spec: BoxSpec) {
  // Small window packs show the puzzle through the front. The insert and
  // paperwork are accessible only after it has been taken out.
  const parts = partsOf(spec);
  const storage = enclosure(parts);
  const extras = parts.filter(p => p !== storage);
  const papers = extras.filter(paper);
  const gear = extras.filter(p => !paper(p));
  const box = gear.find(p => p.kind === 'box');
  const slide = spec.box === 'sleeve' || spec.box === 'drawer';
  const hinge = spec.box === 'flap' || spec.box === 'book' || spec.box === 'window';
  const open = 1.1;
  const clear = open + (hinge ? 1.34 : slide ? 1.48 : 1.84);
  const below = lowerTray(spec, parts);
  const handout = papers.length ? 1.62 + papers.length * .18 : 0;
  const sort = gear.length ? 1.95 + Math.min(2.27, gear.length * .31) + (box ? .96 : 0) : 0;
  const take = clear + .28 + (below ? 0 : handout + sort);
  const unlock = take + (storage ? 1.57 : 0);
  const caseEnd = unlock + (storage ? storage.openTop ? .42 : 1.51 : 0);
  // A separate socket needs time to pan back to the puzzle after the case opens.
  const lift = caseEnd + (storage && spec.presentation === 'side-by-side' ? 1.56 : 0);
  const settle = lift + 1.78;
  const literature = below ? settle + .56 : clear + .28;
  const accessories = literature + handout;
  const allOut = below ? accessories + sort : settle;
  const layTime = allOut + 1.57;
  const pickStart = layTime - .08;
  const pickEnd = layTime + 1.24;
  const duration = pickEnd + 2.42;
  const chapters: Chapter[] = [
    [0, 0, ['外包装', 'Box']], [open, clear, ['开盒', 'Open']],
  ];
  const cues: Cue[] = [[open, 'board', .129, .25, .98],
    [open + .09, hinge ? 'paper' : 'slide', hinge ? .49 : .78, .18, slide ? 1.05 : .92],
    [clear - .12, hinge ? 'paper' : 'board', .145, .22, hinge ? 1.19 : 1.04]];
  if (papers.length) {
    chapters.push([literature, accessories - .39, ['纸品', 'Inserts']]);
    papers.forEach((_, i) => cues.push([literature + i * .17, 'paper', .37, .15, 1.06 + i * .07]));
  }
  const unpack = accessories + (box ? 1.47 : 0);
  const loose = gear.filter(p => p !== box);
  const sorted = accessories + sort;
  const stagger = (sorted - unpack - 1.42) / Math.max(1, loose.length);
  if (gear.length) {
    chapters.push([accessories, sorted - .39, ['配件', 'Kit']]);
    if (box) cues.push([accessories + .04, 'slide', .36, .14, 1.16],
      [accessories + .87, 'board', .16, .18, 1.37], [accessories + 1, 'paper', .26, .16, 1.12]);
    loose.forEach((p, i) => cues.push([unpack + i * stagger + .89,
      ['cloth', 'bag', 'tray'].includes(p.kind) ? 'paper' : 'tap', .112, .17, .98 + i % 3 * .17]));
  }
  if (storage) {
    chapters.push([take, caseEnd - .12, storage.kind === 'charger' ? storage.name : ['收纳盒', 'Case']]);
    const sound = handleSound(storage);
    cues.push([take + .04, 'slide', .38, .143, .96], [unlock - .13, 'seat', .16, .21, .86]);
    if (!storage.openTop) {
      cues.push([unlock + .03, sound === 'caseBase' ? 'hinge' : 'slide', .39, .13, .98],
        [caseEnd - .26, 'seat', .115, .18, .93]);
      if (sound === 'caseBase') cues.push([unlock, 'latch', .106, .23, .97]);
    }
  }
  chapters.push([lift, lift + .89, ['取出', 'Lift out']], [allOut, layTime, spec.evidence === 'partial' ? ['已核实物品', 'Known items'] : ['全套', 'Full set']],
    [pickEnd, duration, ['本体', 'Puzzle']]);
  cues.push([lift, 'slide', .27, .11, 1.26], [settle - .13, 'seat', .15, .18, .93],
    [layTime - .19, 'board', .122, .16, 1.39]);
  return { parts, storage, papers, box, loose, open, clear, literature, accessories, unpack, stagger,
    below, take, unlock, caseEnd, lift, settle, sorted, allOut, layTime, pickStart, pickEnd, duration,
    chapters: chapters.sort((a, b) => a[0] - b[0]), cues: cues.sort((a, b) => a[0] - b[0]) };
}
export type RetailPlan = ReturnType<typeof retailPlan>;
