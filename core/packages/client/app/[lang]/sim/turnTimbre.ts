import { weiLongVersion, type workshop, type FactoryHardware, type MaglevSettings, type HardwareModel } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { stockTones } from './stockTones';

// Centre frequency and bandwidth are in Hz, tails in ms. The optional
// fifth column is for a lone stop heard outside a sequence of turns.
// Resonances fitted by ear and spectral comparison. Recordings stay offline.
// See docs/design/sim-realistic-puzzle-sources.md for the listening excerpts.
export type Timbre = {
  modes: readonly (readonly [hz: number, width: number, hit: number, slide: number, stop?: number])[];
  /** Relative softening of the contact crest in the recording. */
  flex?: number;
  /** Duration of the final loaded glide, in milliseconds. */
  contact: number;
  /** Fraction of the rail noise carried by continuous sliding. */
  glide?: number;
  /** Longer contact interval heard in an isolated stop, where available. */
  stop?: number;
  slide: number;
  impact: number;
  tail: number;
  aftershock: number;
  body: number;
  cutoff: number;
  /** Fraction of staggered, overlapping rail contacts. */
  roll?: number;
  /** Strength of the distinct inner foot knock under the sliding sound. */
  knock?: number;
  /** Geared wheel with a pinion instead of sliding cubie feet. */
  wheel?: boolean;
  /** Relative level of the lighter secondary contacts as the pieces seat. */
  settle?: number;
  /** Variation in striking force between turns at a similar speed. */
  variation?: number;
  /** Local changes in pressure along the sliding tracks, from 0 to 1. */
  texture?: number;
};

// EAQOSw3D0-E. A short scrape under a sharp double impact.
const max: Timbre = {
  settle: 1.11, variation: .28, texture: .976, flex: .51,
  contact: 11, stop: 17, slide: 1.62, impact: .93, tail: 14.5, aftershock: .69, body: .54, cutoff: 1410, roll: .34,
  modes: [
    [1430,225,.138,.116], [1860,288,.16,.19], [2280,265,.197,.22],
    [2780,305,.143,.153], [3240,365,.221,.272], [3970,450,.202,.228,.237], [4720,510,.177,.15],
    [5350,378,.371,.312], [5810,400,.652,.645], [6160,422,.573,.564], [6760,482,.301,.274],
    [7920,1440,.25,.211], [9430,1570,.2,.172], [12200,1300,.144,.136],
  ],
};

// B6waUw1_98Q at 618.4 s. Short, bright attacks with two distinct rail bands.
const magDrive: Timbre = {
  settle: .89, variation: .59, texture: .916, flex: .31,
  contact: 12, stop: 15, slide: 1.17, impact: .97, tail: 11.1, aftershock: .28, body: 1.14, cutoff: 1180, roll: .2,
  modes: [
    [1480,376,.263,.305], [1780,290,.303,.315], [2120,372,.231,.265],
    [2690,426,.168,.196], [3310,510,.237,.304], [4010,550,.24,.31,.342],
    [4630,580,.43,.47], [5440,611,.457,.495], [6180,590,.632,.532],
    [6950,598,.436,.428], [7670,620,.55,.49], [8750,888,.477,.488,.51], [9860,870,.079,.097],
  ],
};

const ui: Timbre = {
  settle: 0.52, variation: 0.51,
  contact: 12, slide: 1.55, impact: .81, tail: 11.3, aftershock: .27, body: 2.28, cutoff: 803,
  modes: [
    [978,222,.74,.51], [1570,236,.731,.548], [2120,390,.306,.278], [2630,380,.134,.151],
    [3240,480,.159,.186], [3850,410,.199,.199], [4660,530,.616,.501],
    [5500,550,.793,.771], [6110,433,.517,.56], [7020,650,.45,.39],
    [7850,820,.301,.242], [9170,1040,.159,.159], [10750,1210,.054,.069],
  ],
};

// AthFMd02_Gw. A broad scrape extending above the main plastic click.
const aolong: Timbre = {
  contact: 24, slide: 1.64, impact: .92, tail: 10.7, aftershock: .64, body: 1.74, cutoff: 1370,
  modes: [
    [1470,360,.23,.2], [1850,330,.249,.221], [2520,425,.446,.37],
    [3410,525,.43,.463], [3890,505,.3,.338], [4390,520,.333,.324],
    [4820,455,.442,.405], [5630,590,.38,.41], [6400,780,.484,.436],
    [7670,980,.36,.404], [8970,1140,.58,.545], [10500,1400,.283,.304],
  ],
};

// wArFMNWi41w. Damp the high bands and keep the follower's second knock.
const superAi: Timbre = {
  settle: 1.19, variation: 0.56,
  contact: 12, slide: 1.6, impact: 1.02, tail: 15, aftershock: .79, body: 1.85, cutoff: 1010,
  modes: [
    [1450,380,.234,.234], [1970,445,.554,.485], [2520,465,.257,.267],
    [2850,401,.332,.407], [3510,423,.375,.485], [3920,510,.44,.47],
    [4500,590,.36,.34], [5110,525,.529,.508], [5850,550,.506,.462],
    [6350,620,.32,.26], [7200,840,.12,.13], [8890,1080,.064,.068],
  ],
};

// KgjnZkQr6tA. Compact has a stronger low mode. Both cores have the
// same short, high-frequency edge chatter and a wide secondary peak.
const large: Timbre = {
  settle: .54, variation: .52, texture: .94, knock: .06, flex: .45,
  contact: 16, slide: 1.38, impact: .94, tail: 10.1, aftershock: .39, body: .94, cutoff: 1010,
  modes: [
    [1450,320,.343,.435,.44], [1890,407,.258,.281,.329], [2490,450,.399,.382,.452],
    [2950,360,.41,.36,.31], [3410,530,.216,.269], [3980,535,.31,.34],
    [4490,490,.365,.44], [4890,501,.373,.399], [5280,470,.329,.292,.51],
    [6320,723,.297,.238], [7700,1010,.141,.197], [8280,700,.257,.23], [9510,1500,.47,.515], [11800,1850,.771,.793],
  ],
};
const compact: Timbre = {
  settle: 0.53, variation: 0.43,
  contact: 16, slide: 1.36, impact: .98, tail: 11.5, aftershock: .38, body: 1.26, cutoff: 950,
  modes: [
    [1430,284,.519,.491], [1830,392,.366,.411], [2470,480,.34,.35], [2960,455,.261,.288],
    [3910,492,.31,.3], [4710,525,.477,.449], [5330,465,.433,.391,.681],
    [6370,740,.22,.238], [7710,1070,.222,.222], [9360,1300,.465,.49], [11600,1620,.464,.433],
  ],
};

const tornado: Timbre = {
  settle: 0.64, variation: 0.56,
  contact: 15, slide: 1.12, impact: .92, tail: 9.4, aftershock: .31, body: 1.13, cutoff: 1080,
  modes: [
    [1510,300,.114,.139], [2120,310,.475,.441], [2540,420,.377,.325],
    [3180,503,.267,.267], [3870,406,.281,.301], [4480,492,.324,.344], [4820,510,.224,.234],
    [5580,550,.267,.286], [6130,540,.289,.289], [6850,586,.438,.404],
    [8170,894,.442,.384], [9590,1110,.313,.269], [11740,1400,.681,.632],
  ],
};

// V11. X6DyBF-WGjQ for the 20M, kCYyEAn6RyA for the 8M spring,
// n94YFemAWi4 for the magnetic pair.
const weilong: Timbre = {
  settle: 0.7, variation: 0.39,
  contact: 14, stop: 25, slide: 1.43, impact: .98, tail: 9.1, aftershock: .49, body: .77, cutoff: 1370,
  modes: [
    [1700,277,.488,.502], [2450,264,.451,.52,.65], [3150,320,.136,.173],
    [3830,405,.16,.188], [4480,515,.36,.33], [4970,371,.618,.574], [5700,491,.571,.667],
    [6440,322,.72,.62], [6840,374,.391,.399], [7490,492,.58,.435],
    [8390,425,.264,.238], [9040,583,.267,.245], [10420,1170,.184,.161], [11930,1440,.105,.124],
  ],
};
const eight: Timbre = {
  settle: .89, variation: .55, roll: .53, glide: .61, texture: .72, knock: .228,
  contact: 18, slide: 1.58, impact: .92, tail: 13.8, aftershock: .52, body: 2.83, cutoff: 966,
  modes: [
    [1130,235,.279,.245], [1680,350,.294,.336], [2370,314,.652,.557], [3140,409,.276,.267],
    [3620,384,.216,.193], [4630,450,.461,.386], [5430,520,.374,.352], [6330,470,.421,.458],
    [7240,495,.585,.523], [8080,571,.279,.234], [10220,1100,.697,.607], [12100,1300,.65,.58],
  ],
};
const magnetic: Timbre = {
  contact: 7, slide: 1.36, impact: .95, tail: 10.8, aftershock: .31, body: 2, cutoff: 1230,
  modes: [
    [1760,261,.532,.544], [2360,345,.273,.338], [2980,410,.22,.24], [3880,452,.24,.258],
    [4830,483,.342,.352], [5570,529,.418,.375], [6280,487,.362,.33], [6890,565,.229,.261],
    [7940,713,.455,.49], [9270,843,.524,.614], [10700,1240,.53,.54], [12330,1570,.601,.652],
  ],
};
// P11J4nlON0Y, 230.62–237.34 s. The transparent blue sample has a
// low plastic knock under a narrow, much brighter catch on the last rail.
const transparentBlue: Timbre = {
  contact: 6, glide: .42, slide: 1.32, impact: .98, tail: 8.2, aftershock: .28, body: 1.53, cutoff: 1080,
  modes: [
    [1690,285,.89,.87], [2350,355,.311,.357], [2720,349,.333,.339], [3310,369,.26,.27],
    [4020,511,.247,.26], [4560,422,.222,.216], [5520,498,.219,.215], [6410,576,.339,.327],
    [7360,653,.244,.267], [8060,565,.31,.297], [8510,452,.526,.469], [9280,720,.32,.33],
    [10810,1125,.314,.259], [12160,1340,.206,.197],
  ],
};
// Jojp8LkC8UQ and htujcqo1hEE. The two black 20M editions were
// recorded by the same reviewer. The CF recording has less upper hiss.
const se: Timbre = {
  contact: 17, slide: 1.68, impact: .99, tail: 12.8, aftershock: .56, body: 1.09, cutoff: 1120,
  modes: [
    [1240,236,.261,.246], [1770,368,.317,.305], [2440,354,.568,.604], [3080,350,.313,.341],
    [3740,480,.365,.405], [4720,520,.32,.32], [5090,402,.341,.257], [5780,511,.34,.29],
    [6340,452,.443,.461], [6880,450,.426,.442], [7350,450,.409,.439], [8700,675,.144,.189],
    [10300,1050,.558,.447], [12240,1450,.594,.666],
  ],
};
// Xr2yv-xqHQk, SE Magnetic at 92.94 s. The CF magnetic models share
// the spring and magnet layout, with no isolated take for that shaft.
const seMagnetic: Timbre = {
  contact: 17, slide: 2.27, impact: .87, tail: 14.1, aftershock: .58, body: 1.28, cutoff: 1270,
  modes: [
    [1100,244,.321,.308], [1700,282,.692,.605], [2390,363,.357,.399], [3280,412,.371,.334],
    [3900,475,.326,.383], [4710,527,.299,.331], [5230,496,.331,.373], [5680,432,.307,.275],
    [6430,435,.376,.365], [7420,542,.497,.486], [8950,493,.642,.617], [9650,545,.64,.587],
    [10670,970,.351,.376], [11610,1380,.108,.126],
  ],
};
const carbon: Timbre = {
  contact: 15, slide: 1.73, impact: 1, tail: 12.4, aftershock: .63, body: 1.12, cutoff: 1070,
  modes: [
    [1060,247,.308,.192], [1510,343,.254,.287], [2050,264,.561,.538], [2520,302,.44,.48],
    [3120,361,.31,.374], [3860,491,.236,.269], [4790,487,.474,.506], [5470,475,.283,.265],
    [5880,461,.33,.31], [6630,430,.72,.63], [7330,380,.531,.584], [8090,560,.27,.29],
    [9710,1010,.18,.167], [11400,1310,.422,.364],
  ],
};
// M_I_U5XqvjM, normal AI, timed run and close-up.
const weiLongAi: Timbre = {
  contact: 11, slide: 1.85, impact: .9, tail: 15, aftershock: .61, body: 1.63, cutoff: 997,
  modes: [
    [1020,250,.379,.424], [1470,282,.908,.797], [1910,251,.24,.23], [2410,383,.28,.28],
    [3150,407,.23,.24], [3810,448,.171,.19], [4840,588,.25,.27], [5430,605,.221,.202],
    [6790,542,.551,.468], [8160,430,.598,.513], [9190,456,.9,.777], [10150,422,.564,.636],
  ],
};
const aiAnniversary: Timbre = {
  contact: 21, slide: 1.52, impact: .91, tail: 9.4, aftershock: .61, body: 1.28, cutoff: 1120,
  modes: [
    [1540,373,.25,.26], [2080,334,.322,.296], [2440,340,.453,.474], [3350,388,.406,.415],
    [3870,452,.207,.217], [4740,510,.351,.36], [5450,593,.337,.281], [6310,695,.308,.373],
    [7570,750,.439,.412], [8780,710,.495,.431], [9240,572,.564,.49], [10390,746,.306,.312],
  ],
};
// twYfsBROJAQ, MY8336 in the timed solve and short isolated turns.
const guided: Timbre = {
  contact: 21, stop: 33, slide: 1.61, impact: .97, tail: 12.2, aftershock: .43, body: 1.69, cutoff: 1050,
  modes: [
    [1030,266,.501,.401,.69], [1570,222,.395,.347,.852], [1910,247,.468,.432,.808], [2430,319,.431,.388,.632],
    [3180,376,.29,.321], [3880,483,.328,.36], [4310,461,.292,.292], [4930,506,.606,.542,.42],
    [5530,436,.798,.733,.49], [6330,431,.88,.87,.695], [6950,385,.18,.16], [8120,767,.093,.097],
    [9490,971,.094,.107], [11400,1330,.12,.14],
  ],
};

// The clear anniversary shell has a pair of short mid-band resonances.
// These and the PiCube spectra were compared at similar turning cadence.
// The latter mixes contain grip, lubrication and microphone differences.
const anniversary: Timbre = {
  contact: 25, slide: 1.86, impact: .96, tail: 12.4, aftershock: .61, body: 1.41, cutoff: 1310,
  modes: [
    [1570,357,.23,.254], [2320,316,.43,.404], [2850,384,.381,.372],
    [3310,465,.338,.357], [4120,481,.279,.259], [4960,481,.382,.372],
    [5500,609,.285,.294], [6290,590,.353,.343], [7560,781,.46,.41],
    [8720,598,.547,.472], [9320,595,.542,.551], [10280,973,.298,.261],
  ],
};
// KAxpKx_IQ-Q has the fast, lubricated 8-magnet MagLev/repulsion
// combination. The same-table kQSElXYLPDQ comparison gives four more
// short stops. Its music makes absolute loudness comparisons unreliable.
const piBlue: Timbre = {
  contact: 13, stop: 7, glide: .56, slide: 1.59, impact: .99, tail: 12.8, aftershock: .45, body: 1.03, cutoff: 1370,
  modes: [
    [1610,398,.224,.202,.14], [2240,343,.918,.802,.209], [2560,385,.511,.357,.193],
    [3090,410,.285,.236,.294], [3660,400,.254,.258,.319], [4130,432,.232,.25,.339],
    [4780,434,.324,.334,.596], [5520,485,.31,.383,.372], [6300,615,.376,.4,.466],
    [6920,462,.318,.306,.532], [7620,724,.301,.318,.42], [8970,887,.42,.46,.51],
    [11100,1380,.43,.44,.52],
  ],
};
const piBlueSpring: Timbre = {
  ...piBlue, contact: 10, stop: 5, glide: .82, slide: .76, tail: 6.8, aftershock: .237,
  modes: [
    [1620,364,.151,.158], [2220,310,.377,.358,.163], [2690,356,.305,.316,.211],
    [3140,371,.236,.253], [3700,326,.298,.286], [4320,430,.357,.332],
    [4670,358,.496,.434,.627], [5250,470,.381,.382], [5910,550,.312,.383],
    [6890,493,.538,.492,.66], [7740,715,.379,.417], [9160,868,.397,.446],
    [11100,1240,.451,.413],
  ],
};
const piPink: Timbre = {
  contact: 14, slide: 1.81, impact: .98, tail: 14.2, aftershock: .54, body: 1.12, cutoff: 1580,
  modes: [
    [1810,340,.18,.16], [2410,482,.496,.452], [3280,392,.147,.204],
    [3970,444,.294,.343], [4950,411,.48,.54], [5460,487,.388,.414],
    [5850,487,.33,.314], [6500,484,.661,.604], [7670,640,.697,.764],
    [8410,626,.363,.339], [9190,814,.173,.198], [11010,1520,.618,.522],
  ],
};

// TheCubicle 0cABOEhG0zw 772–780 s. The last isolated click has a
// short, dry attack over a much wider rasp than the maglev 20-magnet V11.
// Both finishes share the spring mechanism and this listening reference.
const ferrocore: Timbre = {
  contact: 16, stop: 41, slide: 1.36, impact: 1, tail: 8.3, aftershock: .34, body: 1.44, cutoff: 1590,
  modes: [
    [1470,325,.274,.375], [2000,315,.452,.471], [2510,501,.279,.291], [3220,431,.2,.21],
    [3780,491,.269,.303], [4380,387,.329,.337,.421], [4970,421,.339,.347,.443], [5840,506,.356,.367],
    [6730,379,.521,.472], [7420,425,.433,.39,.382], [8220,753,.329,.329], [9930,924,.432,.443],
    [11700,978,.459,.479], [12840,1380,.536,.505],
  ],
};

// Short stops from the pink spring sample before disassembly in
// 2ghL7O3GHwo. Fast, lubricated comparisons use the same body modes.
const piPinkSpring: Timbre = {
  ...piPink, contact: 15, stop: 9, glide: .55, slide: 1.16, tail: 9.8, aftershock: .41, cutoff: 1310,
  modes: [
    [1810,340,.166,.201], [2240,336,.695,.652,.816], [2760,326,.353,.428,.516],
    [3270,395,.254,.283,.401], [3710,451,.327,.36,.466], [4230,404,.358,.398,.531],
    [4990,425,.36,.389], [5530,494,.374,.379], [6250,535,.406,.396,.311],
    [6710,556,.433,.407,.268], [7490,715,.369,.364,.235], [8220,692,.336,.32,.24],
    [9500,894,.286,.266,.184], [11680,1410,.238,.222,.161],
  ],
};

// Vn0xPTlVs6M and EDjJT7V_Q3k. Match the middles of the faster strings
// without adding the backing track or assigning the difference to the coat.
const ferrocoreUV: Timbre = {
  ...ferrocore, contact: 12, stop: 16, glide: .33, slide: 1.37, tail: 9.2,
  modes: [
    [1480,336,.254,.34], [2100,351,.565,.534], [2450,374,.409,.495], [3190,381,.273,.295],
    [3900,384,.404,.413], [4450,386,.362,.379], [5010,445,.497,.462], [5700,470,.343,.392],
    [6380,488,.38,.38], [7010,425,.172,.153], [8160,720,.166,.189],
    [9790,912,.128,.161], [11400,1075,.102,.126],
  ],
};

const timbres: Record<HardwareModel | 'gan16', Timbre> = {
  gan16: max, gan17: magDrive, 'gan16-ui': ui, 'aolong-v6': aolong, 'weilong-v11': weilong, 'super-aolong-ai': superAi,
  'mfg-large': large, 'mfg-compact': compact, 'tornado-v4-ai': tornado,
};

export function turnTimbre(settings?: MaglevSettings) {
  if (settings?.model !== 'weilong-v11') return timbres[settings?.model ?? 'gan16'];
  const v = weiLongVersion(settings.version);
  if (v.ai) return v.guided ? guided : v.anniversary ? aiAnniversary : weiLongAi;
  if (v.ferrocore) return v.finish === 'uv' ? ferrocoreUV : ferrocore;
  if (v.id === 'transparent-blue') return transparentBlue;
  if (v.picube) {
    if (v.core === 8) return v.spring ? piBlueSpring : piBlue;
    return v.spring ? piPinkSpring : piPink;
  }
  if (v.anniversary) return anniversary;
  if (v.se) return v.core === 0 ? seMagnetic : v.carbon ? carbon : se;
  return v.core === 0 ? magnetic : v.core === 8 ? eight : weilong;
}

// An original, synthetic set of body modes for the virtual cube. A wound
// spring adds two narrow ringing modes. Foot geometry changes the number
// and spacing of lighter contacts before each impact.
function workshopTone(d: workshop.Design, alignment: number): Timbre {
  // A strong detent loads the whole shell at once. A weak or reversed
  // field leaves a longer rub with only the stops on the feet audible.
  const catchLoad = Math.min(1, alignment / 48);
  const coil = d.suspension === 'spring';
  const twin = d.foot === 'double';
  const rounded = d.foot === 'round';
  const modes: Timbre['modes'] = [
    [1040, 250, .24 + .39 * catchLoad, .13], [1560, 295, .31 + .37 * catchLoad, .23], [2120, 340, .29, .2],
    [2770, 335, .25, .2], [3680, 430, .29, .21], [4600, 460, .22, .24],
    [5260, 380, .47, .38], [5830, 520, .54, .43], [6520, 560, .52, .37],
    [7320, 735, .27, .25], [8620, 980, .24, .23], [10410, 1470, .16, .15],
  ];
  return {
    modes: coil ? [...modes, [2420, 108, .08, .092], [4920, 152, .142, .076]] : modes,
    contact: (rounded ? 14 : twin ? 12 : 10) - 4 * catchLoad, stop: (twin ? 19 : 17) - 6 * catchLoad,
    slide: coil ? 1.41 : 1.13, impact: d.hub === 'spider' ? .79 : .97,
    tail: coil ? 17 : 12, aftershock: (twin ? .51 : .32) + .22 * catchLoad,
    body: (d.skin === 'tile' ? .82 : .56) + .95 * catchLoad, knock: .13 + .51 * catchLoad ** 2,
    cutoff: d.skin === 'sticker' ? 1130 : 1240, texture: rounded ? .47 : twin ? .78 : .93,
    glide: rounded ? .8 : .42, settle: coil ? .72 : .49, roll: twin ? .36 : .14, flex: .46 - .24 * catchLoad,
  };
}

// Model recordings take priority. Where only the mechanism can be
// recognised, share its resonances and adapt the load to the actual build.
export function factoryTimbre(hw: FactoryHardware, order: number): Timbre {
  if (hw.design) return workshopTone(hw.design, hw.alignment ?? 0);
  const path = hw.id.split('-')[0];
  const indexed: Partial<Record<string, Timbre>> = stockTones;
  const sample = indexed[hw.id] ?? indexed[path];
  if (sample) return sample;
  const base = path === 'sq1' ? stockTones['sq1-mgc']
    : order === 2 && !hw.smart ? stockTones['222-gan251-m']
    : order >= 4 ? stockTones['444-aosu-v7']
    : hw.smart ? hw.brand === 'MoYu' ? superAi : hw.brand === 'GAN' ? ui : tornado
    : hw.brand === 'GAN' ? max : hw.brand === 'MoYu' && hw.mechanism.includes('repelling') ? aolong
      : hw.mechanism.startsWith('maglev') ? large : hw.mechanism.includes('core') ? eight : magnetic;
  const extra = Math.max(0, order - 4);
  const tracks = 1 + .064 * extra;
  const light = order === 2 && !!hw.smart;
  const shell = light ? .87 : 1 + extra * .044;
  const quiet = hw.mechanism === 'plain' || hw.mechanism === 'unknown';
  return {
    ...base, contact: base.contact * tracks, stop: (base.stop ?? base.contact) * tracks,
    slide: base.slide * tracks, impact: base.impact * (quiet ? .67 : light ? .88 : 1),
    tail: base.tail * shell, aftershock: base.aftershock * (quiet ? .5 : tracks),
    body: base.body * shell, cutoff: base.cutoff / shell,
  };
}
