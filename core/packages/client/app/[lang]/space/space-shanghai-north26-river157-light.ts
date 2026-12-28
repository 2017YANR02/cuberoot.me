import { front, length, offsetPoint, type block, type Face, type Plan } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// Original lighting from authored/hongkou/river-157 and /ruifeng. Run only
// on the bootstrap shell, never on top of the same lights in shanghai.glb.
// design/space/scripts/hongkou_facade.py, LIGHTS, offices and mullions.
type Site = ReturnType<typeof block>;
export type WindowRun = [firstBay: number, panes: string, sill: number, head: number];

// One floor per row. Index from the first surveyed bay, counting clockwise
// in XZ as in Blender. Sill and head are thousandths of the floor pitch.
// Upper case indicates an illuminated 128 mm transom in the source mesh.
// The source describes an estimated night pattern, not actual occupancy.
const terraces: WindowRun[][] = [
  [
    [6,'rrrr',544,909], [21,'rr',289,875], [26,'bb',335,873], [33,'W',400,891], [56,'bb',570,952],
    [63,'aA',561,955], [79,'aa',520,861], [81,'a',457,865], [82,'b',350,862], [84,'b',350,862],
    [89,'L',520,918], [90,'aAA',302,887], [94,'r',443,851], [95,'bb',302,863], [100,'AA',286,874],
    [107,'r',451,886], [108,'aa',398,881], [138,'r',386,867], [140,'r',386,867], [141,'aAAAA',287,909],
    [146,'b',294,890], [147,'Aa',308,911], [154,'A',552,896],
  ],
  [
    [0,'rr',408,903], [2,'l',476,899], [12,'Aa',460,888], [16,'Ww',335,892], [19,'w',335,892],
    [20,'Www',384,856], [23,'AAa',341,874], [29,'A',367,898], [30,'b',530,900], [31,'ww',391,941],
    [33,'W',561,850], [55,'rrrr',359,929], [59,'bb',391,939], [66,'W',517,939], [67,'A',401,929],
    [79,'rr',405,904], [81,'A',384,868], [82,'AAaa',374,846], [90,'LL',409,914], [92,'W',495,887],
    [94,'w',495,887], [95,'rr',491,916], [99,'A',307,922], [115,'l',481,884], [119,'Llll',304,933],
    [128,'lLl',322,879],
  ],
  [
    [0,'A',410,959], [1,'W',567,944], [4,'rr',298,946], [11,'r',315,920], [13,'r',315,920],
    [16,'AAAa',285,956], [20,'WW',377,922], [22,'aAAAA',464,921], [31,'L',377,957], [36,'W',569,942],
    [37,'Lll',329,936], [45,'wWw',552,938], [52,'w',305,846], [64,'W',456,930], [65,'r',491,845],
    [66,'b',496,920], [70,'L',366,849], [71,'w',489,877], [73,'W',489,877], [82,'rr',516,936],
    [96,'W',376,858], [97,'Aa',288,958], [99,'w',372,864], [100,'W',300,889], [101,'W',564,872],
    [105,'r',458,871], [108,'W',339,930], [109,'r',467,880], [110,'Aa',527,939], [112,'b',404,904],
    [117,'WWw',365,929], [130,'LL',518,898], [132,'AA',437,946], [144,'Ww',510,886], [150,'b',453,905],
  ],
  [
    [0,'Aa',515,953], [4,'AA',380,880], [8,'lLL',444,909], [40,'r',521,901], [42,'W',408,901],
    [43,'bbb',387,868], [47,'AA',379,921], [49,'WwW',367,896], [55,'A',560,919], [56,'W',391,951],
    [58,'rrr',358,913], [68,'w',449,852], [70,'WW',449,852], [73,'W',346,958], [82,'W',459,927],
    [83,'bbb',538,916], [95,'bbb',302,935], [99,'b',302,935], [100,'A',408,909], [101,'wwww',331,938],
    [107,'WW',505,948], [134,'w',328,903], [135,'r',505,859], [141,'lL',375,914], [145,'LL',302,851],
    [147,'bb',551,948],
  ],
  [
    [10,'b',287,918], [11,'a',355,846], [18,'LLLl',309,879], [22,'WW',498,880], [31,'wW',439,855],
    [33,'w',511,926], [34,'w',485,844], [39,'lLl',535,853], [42,'rrrr',437,877], [46,'Ww',464,874],
    [48,'A',337,890], [50,'AA',337,890], [59,'lL',507,939], [63,'rr',529,870], [66,'r',413,950],
    [77,'rrrr',507,878], [89,'W',421,845], [95,'bb',395,907], [109,'A',309,947], [118,'AAA',285,928],
    [124,'wW',465,888], [127,'W',403,916], [131,'r',306,876], [133,'r',306,876], [135,'wWwW',394,936],
    [139,'LlL',345,878], [144,'LLL',383,862], [152,'rrrr',355,935],
  ],
  [
    [2,'W',569,898], [3,'aAA',406,937], [13,'A',417,943], [17,'AAaA',421,885], [21,'l',509,880],
    [22,'LlLL',402,890], [27,'A',550,881], [34,'W',528,891], [46,'bbbbb',449,849], [51,'W',547,943],
    [52,'aaa',378,898], [56,'rrr',441,933], [59,'aa',365,890], [61,'rrr',290,874], [65,'aA',366,940],
    [85,'A',560,868], [91,'lL',391,907], [93,'Aa',417,882], [116,'bb',450,884], [118,'r',331,933],
    [124,'r',491,868], [125,'a',422,932], [127,'Ww',449,932], [134,'L',311,951], [145,'W',288,876],
    [147,'ww',288,876], [150,'ww',566,937], [152,'rr',371,886],
  ],
  [
    [3,'rrr',567,912], [8,'ww',377,912], [13,'b',420,955], [18,'W',421,859], [25,'rrrrr',364,860],
    [32,'W',355,864], [37,'A',459,875], [45,'b',501,868], [48,'aAAA',332,941], [53,'LL',527,881],
    [61,'bb',524,933], [67,'bbbb',381,931], [73,'W',565,846], [80,'bb',454,914], [95,'b',520,906],
    [98,'rr',435,882], [129,'W',384,860], [131,'WW',384,860], [133,'rr',297,880], [147,'aAA',463,876],
    [152,'WW',425,942],
  ],
  [
    [2,'bbb',307,877], [21,'WWwWw',397,930], [29,'LL',503,854], [34,'www',451,916], [42,'wW',506,878],
    [44,'aA',458,883], [54,'l',537,950], [66,'r',433,887], [71,'a',469,861], [73,'A',333,930],
    [77,'Aa',340,932], [80,'Ww',486,925], [82,'wW',495,863], [85,'ww',495,863], [87,'AaAa',458,861],
    [91,'lL',459,935], [95,'W',413,902], [97,'ww',413,902], [113,'wWW',514,888], [116,'aa',525,899],
    [122,'rrr',296,913], [135,'rrrr',494,957], [153,'r',555,849], [155,'r',555,849],
  ],
  [
    [1,'W',393,867], [6,'aA',332,959], [16,'aAaA',328,934], [37,'AA',411,891], [40,'A',411,891],
    [42,'r',438,864], [44,'rr',438,864], [47,'AA',322,875], [49,'l',446,897], [50,'b',481,948],
    [52,'rr',320,915], [73,'W',408,908], [74,'bbb',450,937], [77,'b',504,935], [79,'bb',504,935],
    [83,'rrrr',525,894], [89,'WWw',395,930], [95,'lLl',340,893], [110,'AA',307,942], [132,'wW',508,932],
    [135,'W',325,920], [149,'r',442,866],
  ],
  [
    [0,'Ww',367,938], [2,'WW',281,902], [6,'WWW',446,956], [15,'w',339,927], [16,'aa',541,908],
    [18,'Ll',554,893], [20,'wW',445,900], [54,'L',512,947], [75,'ww',311,844], [85,'WW',461,915],
    [90,'WW',514,939], [92,'bbb',355,874], [106,'WWwW',291,920], [114,'bb',392,856], [116,'WwW',468,884],
    [129,'bb',397,954], [131,'WWWw',321,961], [139,'w',422,949], [141,'wW',422,949], [143,'Lll',518,883],
    [146,'a',285,867], [147,'AAA',446,949], [153,'AAA',502,868],
  ],
];

type Wall = {
  at: Face;
  band: Face;
  width: number;
  count: number;
  first: number;
};

// The path runs clockwise, so the positive miter distance points outward.
export function hongkouWalls(path: Plan, pitch: number) {
  const loop = [path[path.length - 1], ...path, path[0]];
  let first = 0;
  return path.map((a, i): Wall => {
    const b = loop[i + 2], width = length(a, b), f = front(b, a);
    const at: Face = (u, y, d) => f(u - width / 2, y, d);
    const band: Face = (u, y, d = 0) => {
      const [x, z] = offsetPoint(loop, i + (u ? 2 : 1), d);
      return [x, y, z];
    };
    const count = Math.max(1, Math.round(width / pitch));
    const wall = { at, band, width, count, first };
    first += count;
    return wall;
  });
}

export function strip(m: Members, f: Face, l: number, r: number, y: number, top: number, d: number) {
  m.quad(f(l, y, d), f(r, y, d), f(r, top, d), f(l, top, d));
}

// Sweep a channel between mitered ends. The metal stops at each lens
// instead of putting a second full-width face 35 mm behind the light.
export function course({ band }: Wall, m: Members, y: number, d: number, h: number, out: number) {
  m.quad(band(0, y, d), band(1, y, d), band(1, h, out), band(0, h, out));
}

export function hongkouWindows(site: Site) {
  const lamps = new Map<string, Members>();
  function lamp(name: string, tint: number, power: number) {
    const member = new Members(site.g, site.finish(name, tint, .09, .36, power));
    lamps.set(name, member);
    return member;
  }
  const glass: Record<string, Members> = {
    w: lamp('Warm office', 0xf3d6a6, .37744),
    a: lamp('Amber office', 0xf3b87a, .60928),
    l: lamp('Late office', 0xf3d9ad, .78176),
    b: lamp('Blind', 0xa28e7f, .35),
    r: lamp('Recessed lamps', 0xb9986f, .35),
    c: lamp('Blue office', 0x99b4d7, .35),
    s: lamp('Silver office', 0xc8d3dc, .35),
  };
  const transom = lamp('Clerestory', 0xf3e1c0, 1.1312);
  const balcony = lamp('Balcony', 0xf3d2a2, .5712);
  function offices(walls: Wall[], rows: WindowRun[][], base: number, pitch: number, depth: number) {
    rows.forEach((runs, i) => {
      const y = base + i * pitch;
      let face = 0;
      for (const [k, panes, sill, head] of runs) {
        while (face + 1 < walls.length && k >= walls[face + 1].first) face++;
        const { at, count, width, first } = walls[face], bay = width / count;
        if (k < first || k + panes.length > first + count) throw Error('Recheck Hongkou office bay order');
        const low = y + pitch * sill / 1000, top = y + pitch * head / 1000;
        for (let j = 0; j < panes.length; j++) {
          const x = (k - first + j) * bay, key = panes[j], name = key.toLowerCase();
          const l = x + .11, r = x + bay - .085;
          if (key === name) strip(glass[name], at, l, r, low, top, depth);
          else {
            // Partition the bright head and the shade. At river distances
            // the 12 mm gap between the Blender surfaces can quantise away.
            strip(glass[name], at, l, r, low, top - .18, depth);
            strip(transom, at, x + .16, x + bay - .15, top - .18, top - .052, depth);
            strip(glass[name], at, l, r, top - .052, top, depth);
          }
        }
      }
    });
  }
  return { lamp, offices, balcony, flush: () => lamps.forEach(m => m.flush()) };
}

// Waterfront block in design/space/scripts/hongkou_towers.py. The height
// of 54 m and the ten terraces are estimates from the river panorama.
// https://www.openstreetmap.org/way/656626157
export function riversideShellLight(site: Site, id: string, steel: Members) {
  if (id !== 'way/656626157') return;
  const p = site.outline(656626157);
  const walls = hongkouWalls([p[0], ...p.slice(1).reverse()], 1.62);
  const base = 5.65, top = 54, pitch = (top - 2.3 - base) / terraces.length;
  const { lamp, offices, balcony, flush } = hongkouWindows(site);
  const warm = lamp('Warm fins', 0xf3cb93, 1.3104);
  const wash = lamp('Roof wash', 0xf3bf75, .7168);
  const bronze = new Members(site.g, site.finish('Bronze ribs', 0x7d674d, .44, .33));
  const shadow = new Members(site.g, site.finish('Dark spandrels', 0x262a31, .44, .52));
  offices(walls, terraces, base, pitch, .179);
  for (const wall of walls) {
    const { at, width, count } = wall;
    for (let j = 0; j < count; j++) {
      const u = j * width / count;
      if (j % 5) strip(bronze, at, u, u + .148, base, top, .227);
      else solid(bronze, at, [u + .249, (base + top - 1.81) / 2, .318], [.449, top - 1.81 - base, .672]);
    }
    for (let j = 1; j <= terraces.length; j++) {
      const y = base + j * pitch, floor = y - pitch;
      strip(shadow, at, 0, width, floor, floor + pitch * .232, .138);
      course(wall, steel, y - .518, 0, y - .518, .46);
      course(wall, steel, y - .518, .46, y - .19, .495);
      course(wall, width > 16 && j % 3 ? warm : balcony, y - .19, .495, y + .28, .495);
      course(wall, steel, y + .28, .495, y + .332, .46);
      course(wall, steel, y + .332, .46, y + .332, 0);
    }
    course(wall, steel, top - 1.6865, 0, top - 1.6865, .591);
    course(wall, steel, top - 1.6865, .591, top - .6485, .618);
    course(wall, wash, top - .6485, .618, top - .0275, .618);
    course(wall, steel, top - .0275, .618, top, 0);
    // Retain the existing ground-floor footprint and its unobstructed doors.
    course(wall, shadow, base - .74, 0, base - .565, .47);
    course(wall, warm, base - .565, .47, base - .415, .47);
    course(wall, shadow, base - .415, .47, base - .02, 0);
  }
  bronze.flush();
  shadow.flush();
  flush();
}
