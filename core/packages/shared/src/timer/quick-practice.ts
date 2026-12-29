import type { Alg3x3Set } from '../alg_catalog';
import type { Timer333ScrambleType } from './event-catalog';

type Title = { en: string; zh: string };
type Preview = { view: 'iso' | 'oll' | 'pll' | 'f2l' | 'pll-iso'; setup: string; mask?: string };

function card(id: Alg3x3Set | Timer333ScrambleType | 'lsll' | 'vhls', name: string | Title, preview: Preview) {
  // Public timer links also work in mini program WebViews without URLSearchParams.
  const query = id === 'f2l' ? 'content=f2l&source=cases&draw=random&train.randomPair=1'
    : id === 'vhls' ? 'content=zbls&source=cases&draw=random&group=vhls'
    : 'content=' + id + '&source=random';
  return { id, title: typeof name === 'string' ? { zh: name, en: name } : name, preview, path: '/timer?' + query };
}

export const TIMER_QUICK_PRACTICE_TITLE = { zh: '快捷训练', en: 'Quick practice' };
export const TIMER_OP_TITLE = { zh: '顶层（OP）', en: 'Last layer (OP)' };
const sune = "R U R' U R U2 R'";
const perm = "R U R' U' R' F R2 U' R' U' R U R' F'";
const orient = "F R U R' U' F'";
const insert = "R U R'";
const edges = "M' U M U2 M' U M";

export const TIMER_QUICK_PRACTICE_GROUPS = [
  { title: { zh: 'CFOP', en: 'CFOP' }, items: [
    card('cross', { zh: '十字', en: 'Cross' }, { view: 'iso', mask: 'cross', setup: 'x2' }),
    card('f2l', { zh: 'F2L（单组）', en: 'F2L pair' }, { view: 'f2l', setup: "R U' R' U F' U F" }),
    card('oll', 'OLL', { view: 'oll', setup: orient }),
    card('pll', 'PLL', { view: 'pll', setup: perm }),
    card('ll', TIMER_OP_TITLE, { view: 'pll-iso', setup: perm + ' ' + orient }),
  ] },
  { title: { zh: 'CFZB', en: 'CFZB' }, items: [
    card('zbls', 'ZBLS', { view: 'iso', mask: 'vh', setup: orient + " R U' R'" }),
    card('zbll', 'ZBLL', { view: 'pll', setup: perm + ' ' + sune }),
    card('lsll', 'LSLL', { view: 'iso', setup: sune + " F' U F" }),
  ] },
  { title: { zh: '顶层进阶', en: 'Advanced last layer' }, items: [
    card('coll', 'COLL', { view: 'pll', mask: 'coll', setup: sune }),
    card('2gll', '2GLL', { view: 'pll', setup: "R U2 R' U' R U' R'" }),
    card('wv', 'WV', { view: 'iso', mask: 'wv', setup: sune + ' ' + insert }),
    card('vls', 'VLS', { view: 'iso', mask: 'oll', setup: orient + ' ' + insert }),
    card('vhls', 'VHLS', { view: 'iso', mask: 'vh', setup: orient + " F' U' F" }),
  ] },
  { title: { zh: '桥式', en: 'Roux' }, items: [
    card('cmll', 'CMLL', { view: 'iso', mask: 'cmll', setup: sune }),
    card('lse', 'LSE', { view: 'iso', mask: 'lse', setup: edges }),
    card('l10p', 'L10P', { view: 'iso', setup: edges + ' ' + sune }),
    card('eo4a', 'EO', { view: 'iso', mask: 'eo_orbit', setup: "M' U M" }),
    card('lse-eolr', 'EOLR', { view: 'iso', mask: 'eolrb_f', setup: "M U2 M' U M'" }),
  ] },
];
