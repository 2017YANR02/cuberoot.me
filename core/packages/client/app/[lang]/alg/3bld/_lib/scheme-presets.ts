// Lettering-scheme presets + 24 orientation labels — pure data ported from
// spooncuber setcode.js (the scheme STRINGS only) and language.js (code1..code24).
//
// These are the 48-char 3x3 sticker-letter strings laid out over setcode.js
// `idOrder` (48 input-cell ids a11..a69, the 6-face net minus the 6 centers).
// They are the upstream module-level scheme defaults; copy byte-for-byte. The
// DOM/cookie scaffolding in setcode.js (setColor/setAll/init/getCookie) is NOT
// ported — only the load-bearing scheme strings.

/**
 * Default Chichu (彳亍) scheme, 48 chars over setcode.js idOrder.
 * Source: setcode.js setChichu() / init() codecookie.
 */
export const CHICHU_SCHEME = 'DEGCGAAJWIXKOOMREDCXTQLMKHIRZZPSBBLSQNJYHFFYWTNP';

/**
 * Standard Speffz scheme, 48 chars over the same idOrder.
 * Source: setcode.js setSpeffz().
 */
export const SPEFFZ_SCHEME = 'AABDBDCCUUVXVXWWEEFHFHGGMMNPNPOOIIJLJLKKQQRTRTSS';

export type SchemeId = 'chichu' | 'speffz';

/**
 * The two built-in lettering presets, keyed by scheme id.
 * 'chichu' is the upstream default.
 */
export const SCHEME_PRESETS: Record<SchemeId, string> = {
  chichu: CHICHU_SCHEME,
  speffz: SPEFFZ_SCHEME,
};

/**
 * The 24 cube-orientation labels (顶/前 color pairs), index 0..23 maps to
 * upstream code1..code24. Chinese (zh) strings verbatim from language.js arrLang.
 * code1 = 黄顶红前 (Yellow-top/Red-front) is the Chichu canonical orientation that
 * CubeModel.initialize() binds to. These feed the visual player / scheme-display
 * chooser only; they do NOT pre-rotate the lettering trace.
 */
export const ORIENTATION_LABELS = [
  { zh: '黄顶红前', en: 'Yellow up, red front' }, // code1
  { zh: '黄顶橙前', en: 'Yellow up, orange front' }, // code2
  { zh: '黄顶蓝前', en: 'Yellow up, blue front' }, // code3
  { zh: '黄顶绿前', en: 'Yellow up, green front' }, // code4
  { zh: '白顶红前', en: 'White up, red front' }, // code5
  { zh: '白顶橙前', en: 'White up, orange front' }, // code6
  { zh: '白顶蓝前', en: 'White up, blue front' }, // code7
  { zh: '白顶绿前', en: 'White up, green front' }, // code8
  { zh: '蓝顶红前', en: 'Blue up, red front' }, // code9
  { zh: '蓝顶橙前', en: 'Blue up, orange front' }, // code10
  { zh: '蓝顶黄前', en: 'Blue up, yellow front' }, // code11
  { zh: '蓝顶白前', en: 'Blue up, white front' }, // code12
  { zh: '绿顶红前', en: 'Green up, red front' }, // code13
  { zh: '绿顶橙前', en: 'Green up, orange front' }, // code14
  { zh: '绿顶黄前', en: 'Green up, yellow front' }, // code15
  { zh: '绿顶白前', en: 'Green up, white front' }, // code16
  { zh: '红顶蓝前', en: 'Red up, blue front' }, // code17
  { zh: '红顶绿前', en: 'Red up, green front' }, // code18
  { zh: '红顶黄前', en: 'Red up, yellow front' }, // code19
  { zh: '红顶白前', en: 'Red up, white front' }, // code20
  { zh: '橙顶蓝前', en: 'Orange up, blue front' }, // code21
  { zh: '橙顶绿前', en: 'Orange up, green front' }, // code22
  { zh: '橙顶黄前', en: 'Orange up, yellow front' }, // code23
  { zh: '橙顶白前', en: 'Orange up, white front' }, // code24
];
