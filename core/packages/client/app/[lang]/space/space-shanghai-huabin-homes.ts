import type { Material } from 'three';
import { block, front, localFace, planPoint, sides,
  type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import {
  huabinCanopy, huabinCore, huabinHouses, huabinLobbyDepth, huabinLobbyHalfWidth, huabinPlan, huabinRear,
  huabinGardenBalconies, huabinOuterBalcony, huabinReach, huabinRoofThickness, huabinRoomRun, huabinSteps,
  type HuabinHouse, type HuabinSpan,
} from './space-shanghai-huabin-homes-plan';
import { towerCore } from './space-shanghai-huabin-homes-cores';
import { huabinWalls } from './space-shanghai-huabin-homes-walls';
import { huabinRoof } from './space-shanghai-huabin-homes-roof';
import { gardenStairs, gardenUpper, slabRacks, slabShift, slabStair, slabWell } from './space-shanghai-huabin-homes-slabs';
import {
  huabinPaneStart, huabinPier, huabinProjection, huabinReturns, huabinWindowFrame, panesPerStack,
} from './space-shanghai-huabin-homes-windows';
import { huabinYingtaiSouth } from './space-shanghai-huabin-homes-yt';
import { huabinYingtaiCourt } from './space-shanghai-huabin-homes-yt-court';
import { huabinYingtaiRiver } from './space-shanghai-huabin-homes-yt-river';
import { huabinShiyanSchool } from './space-shanghai-huabin-homes-yt-school';
import { huabinShopRoof, huabinStreetLevel as grade } from './space-shanghai-huabin-street-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export { huabinFootprints } from './space-shanghai-huabin-homes-plan';

// Huabin Jiayuan, 1323 Longwu Road. Reference aerials, floor counts, and
// the survey assumptions are in design/space/references/huabin-homes.md.
type Zone = { key: string; name: string; anchor: Point; kinds: HuabinHouse['kind'][] };
const zones: Zone[] = [
  { key: 'huabinTowers', name: 'Huabin central court', anchor: [-5132, 12391], kinds: ['tower', 'twin'] },
  { key: 'huabinNorth', name: 'Huabin north pair', anchor: [-5093, 12244], kinds: ['point'] },
  { key: 'huabinSlabs', name: 'Huabin southern gardens', anchor: [-5105, 12521], kinds: ['lane', 'court', 'garden'] },
];

function lowerBlock({ kind }: HuabinHouse) {
  return kind === 'lane' || kind === 'court' || kind === 'garden';
}

// Each glazed bay gets five consecutive UV cells sharing a curtain
// track in the Shanghai glass shader. Reserve disjoint bands of columns
// so parallel buildings cannot repeat an entire pattern of lit windows.
const homeBands = new Map(huabinHouses.map((h,i) => [h.way,i]));
const stacksPerBand = 64;
const roseCentre = 1.336, roseWidth = 1.317;
const panelBottom = -.141, panelTop = .543;

function variation(key: number, level: number) {
  let hash = Math.imul(key+1,0x9e3779b1) ^ Math.imul(level+1,0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 16),0x7feb352d);
  return ((hash ^ (hash >>> 15)) >>> 0) / 4294967296;
}

function finishes({ g, finish }: ReturnType<typeof block>, lower: boolean) {
  const batch = (material: Material) => new Members(g, material);
  return {
    chalk: batch(finish('Cream render', 0xe9e5da, .032, .78, .062)),
    clay: batch(finish('Rose brown frames', lower ? 0x88767a : 0x9c7771, .04, .72, .059)),
    cocoa: batch(finish('Smoky brown returns', 0x685c5e, .045, .71, .048)),
    sand: batch(finish('Mushroom grey walls', 0xada08f, .044, .76, .048)),
    base: batch(exteriorFinish(finish('Dark brick base', 0x695450, .033, .8, .058), 'brick')),
    zinc: batch(finish('Metal parapets', 0xbfc2b9, .38, .41, .069)),
    roof: batch(finish('Roof membrane', 0x908e88, .042, .83, .06)),
    shade: batch(finish('Recesses', 0x393b3b, .083, .77, .055)),
    grille: batch(exteriorFinish(finish('Screened services', 0x54616b, .32, .56, .05), 'louvre')),
    rail: batch(finish('Balcony guards', 0x286170, .29, .26, .045)),
    window: batch(curtain(finish('Apartment windows', lower ? 0x526676 : 0x4e7588, .285, .249, .001), 'apartment')),
    veil: batch(curtain(finish('Drawn sheers', 0x9ba4a6, .157, .324, .001), 'apartment')),
    entry: batch(architecturalGlass(finish('Vestibule glazing', 0x50666a, .226, .264, .001))),
    lamp: batch(finish('Under canopy lamps', 0xffdfb1, .056, .43, 1.63)),
  };
}

function buildHouse(site: ReturnType<typeof block>, m: ReturnType<typeof finishes>,
  house: HuabinHouse, anchor: Point, detail: boolean, band: number) {
  const { way, x, z, angle, floors, kind, shops } = house;
  const ground = huabinPlan(house);
  const plan = kind === 'garden' ? gardenUpper(ground) : ground;
  const { front: south, outline } = plan;
  const at = localFace(x - anchor[0], z - anchor[1], -angle * Math.PI / 180);
  const ring = outline.map(([u, d]) => planPoint(at, u, d));
  const old = lowerBlock(house);
  const point = kind === 'point';
  const frame = kind === 'court' || kind === 'lane' ? m.cocoa : m.clay;
  const pitch = old ? 2.86 : 2.8;
  const level = (i: number) => i === 0 ? grade : (shops ? huabinShopRoof : 3.18) + (i - 1) * pitch;
  const base = level(old && kind !== 'lane' ? 2 : 3);
  const top = level(floors);
  const skin = {base,top,floors,level,detail};
  const walls = detail ? undefined : huabinWalls(ring,m,base,top,old);
  let stacks = 0;
  function nextWindow() {
    if (stacks >= stacksPerBand) throw new Error('Review the window bands for Huabin building ' + way);
    return panesPerStack * (band * stacksPerBand + stacks++);
  }

  // The waterproof tops of the shallow projections are visible when
  // looking down the facade. Close the soffit against the window head.
  function hood(f: Face, u: number, w: number, depth: number) {
    const l = u - w / 2 - .032, r = u + w / 2 + .032;
    huabinProjection(f,m.chalk,m.roof,m.sand,l,r,top-.363,top-.037,depth+.024);
  }

  function stack(f: Face, u: number, w: number, style: 'slit' | 'room' | 'rose' | 'bay' | 'balcony',
    first=0, options:{front?:number; sill?:number; flushFrom?:number}={}) {
    const rose = style === 'rose';
    const bay = style === 'bay', balcony = style === 'balcony', slit = style === 'slit';
    const key = nextWindow();
    const count = balcony ? panesPerStack : Math.min(panesPerStack, Math.max(1, Math.round(w / .76)));
    const pane = huabinPaneStart(key,count);
    const left = u - w / 2, right = u + w / 2;
    const flushFrom=options.flushFrom??first;
    const flush = !bay && (!options.front || flushFrom>first);
    const cut = flush ? walls?.slot(f,left,right) : undefined;
    const baseDepth=bay ? huabinReach.glass+huabinReach.bay : options.front??0;
    // A continuous sheet behind the broad openings keeps one UV cell
    // per floor. Narrower rooms keep individual panes, since their short
    // spandrels disappear when the distant mesh drops the mouldings.
    const continuous=old && ((style==='room' && w>1.74) || balcony);
    const recessed=continuous && !balcony;
    const inside=flush ? -.267 : baseDepth;
    const start=balcony ? first : 3;
    if (!detail && continuous) {
      const body=variation(key,6)<.205 ? m.veil : m.window;
      sheet(body,f,level(start),top-.325,left,right,inside,pane,1+(level(start)-level(1))/pitch,pane+count,floors-.325/pitch);
      if (flush) {
        huabinReturns(m.sand,f,left,right,level(start),top-.325,inside);
        if (balcony) {
          const bottom=level(start), high=top-.325;
          cut?.push([bottom,high]);
          m.sand.quad(f(left,bottom),f(right,bottom),f(right,bottom,inside),f(left,bottom,inside));
          m.sand.quad(f(left,high,inside),f(right,high,inside),f(right,high),f(left,high));
        }
      }
    }
    if (bay && !detail) {
      const depth=baseDepth;
      // Three glazed sides at the corner. The narrow returns use the
      // same floor boundaries as the main panes.
      hood(f, u, w, depth);
      // A continuous backing keeps the rose verticals when small
      // fittings fall below the distant facade's area threshold.
      const low = level(first) + .47;
      if (!old) {
        walls?.slot(f,left,right).push([low,top-.36]);
        sheet(m.base,f,low,base,left,right,-.458);
        sheet(m.clay,f,base,top-.36,left,right,-.458);
      }
      for (const s of [-1, 1]) {
        const x = u + s * w / 2;
        const face: Face = (t, y, d = 0) => f(x + s * d, y, depth - s * t);
        sheet(m.window, face, low, top - .26, Math.min(0, s * depth), Math.max(0, s * depth), 0,
          key + 4, first, key + 5, floors);
      }
    }
    for (let i = first; i < floors; i++) {
      const y = level(i), finish = level(i + 1);
      const depth=flush && i>=flushFrom ? 0 : baseDepth;
      const sill = y + (slit ? .98 : balcony ? (options.sill ?? .22) : bay ? .51 : .8);
      const head = finish - (slit ? .61 : .36);
      if (!detail) {
        if (rose && y>=base) {
          // The pink infill sits between a white lintel and sill.
          cut?.push([y-.36,head]);
          sheet(m.chalk,f,y-.36,y+panelBottom,left,right,0);
          sheet(m.clay,f,y+panelBottom,y+panelTop,left,right,0);
          sheet(m.chalk,f,y+panelTop,sill,left,right,0);
        } else if (i>=flushFrom && !(continuous && balcony)) cut?.push([sill,head]);
        const pale = variation(key, i);
        let panes = count;
        if ((bay || balcony) && pale > .71 && count > 2) {
          const part = 1 + (key + i) % (count - 1);
          // Splitting a high-rise pane at a curtain must leave both
          // sides above the distant facade's two-square-metre cutoff.
          const area = (head - sill) * w * Math.min(part, count - part) / count;
          if (old || area > 2.01) panes = part;
        }
        const end = left + w * panes / count;
        if(!continuous || i<start) {
          sheet(pale < .172 ? m.veil : m.window, f, sill, head, left, end, depth, pane, i, pane + panes, i + 1);
          if (panes < count) sheet(m.veil, f, sill, head, end, right, depth, pane + panes, i, pane + count, i + 1);
        } else if (recessed) {
          m.sand.quad(f(left,sill),f(right,sill),f(right,sill,inside),f(left,sill,inside));
          m.sand.quad(f(left,head,inside),f(right,head,inside),f(right,head),f(left,head));
        }
        if (i === first && !slit && !balcony)
          huabinProjection(f,m.chalk,m.chalk,m.sand,left-.075,right+.075,sill-.083,sill,depth+.092);
        if (bay) {
          if (i === first) {
            const foot = first === 0 ? -.387 : y - .108;
            const apron = depth - .023;
            sheet(m.base,f,foot,sill-.038,left,right,apron);
            huabinReturns(m.base,f,left,right,foot,sill-.038,apron);
          } else if (!old && y >= base) {
            sheet(m.clay,f,y-.36,sill-.135,left,right,depth);
            sheet(m.chalk,f,sill-.135,sill,left,right,depth);
          } else sheet(y < base ? m.base : m.sand,f,y-.36,sill,left,right,depth);
        }
      } else if (i < 5) {
        if (i === first && (slit || rose || style === 'room')) huabinWindowFrame(m,f,left,right,sill,head,depth,slit);
        if (slit) continue;
        // Fine profiles are only needed in the pedestrian views. Higher
        // glazing keeps its own divided panes in the daylight shader.
        if (!rose || i===first)
          sheet(m.zinc, f, head - .34, head - .293, left, right, depth + .018);
        if (!balcony && i === first + 1)
          huabinProjection(f,m.chalk,m.chalk,m.sand,left-.075,right+.075,sill-.083,sill,depth+.092);
        else if (!balcony && i > first) sheet(m.chalk,f,sill-.083,sill,left-.036,right+.036,depth+.012);
      }
    }
    return key;
  }

  function gallery(f: Face, u: number, w: number, style: 'open' | 'closed' | 'framed', first: number) {
    const left = u - w / 2, right = u + w / 2;
    const open = style === 'open';
    const depth = open ? huabinReach.open : huabinReach.closed;
    // On the tall towers the closed panes sit above the coloured
    // panel. Keeping both at a single depth avoids the guard turning
    // into a lit window when viewed from across Longwu Road.
    const enclosed=!open && !old;
    const panel=depth-.035;
    const glazing=enclosed ? {front:panel,sill:1.1} : {front:open ? 0 : .27};
    const key=stack(f,u,w-.18,'balcony',first,glazing);
    // Framed stacks already sit under their projecting masonry lintel.
    if (!detail && style !== 'framed') hood(f, u, w, depth);
    // Set-in balconies share their tall, pale partitions. On the open
    // stacks only the low masonry guard turns around the outside corner.
    const cheeks = [-1, 1].map(s => {
      const x = u + s * w / 2;
      const face: Face = (a, y, d = 0) => f(x + s * d, y, depth / 2 - s * a);
      if (!open && !detail)
        sheet(m.chalk, face, level(first) - .124, top - .236, -depth / 2, depth / 2, 0);
      return face;
    });
    for (let i = first; i < floors; i++) {
      const y = level(i);
      const belt=kind==='tower' && style==='framed' && i>=floors-5 && i<floors-3;
      if (!detail) {
        const low = y + (open ? .78 : enclosed ? 1.033 : style==='closed' ? .671 : .95);
        const high = y + 1.1;
        // Projecting slab, shaded soffit and the glazed or solid guard.
        m.chalk.quad(f(left, y + .199, depth), f(right, y + .199, depth),
          f(right, y + .199, 0), f(left, y + .199, 0));
        m.sand.quad(f(left, y - .124, 0), f(right, y - .124, 0),
          f(right, y - .124, depth), f(left, y - .124, depth));
        const tint = variation(key + 103, i);
        const guard = open || tint < (old ? .29 : .042) ? m.chalk
          : tint > .843 ? m.shade : old && style==='closed' ? m.roof : m.rail;
        if (belt || (old && style==='closed' && y>=base && tint<.436)) {
          sheet(m.chalk,f,y-.124,low,left,right,depth);
        } else {
          sheet(y < base ? m.base : m.chalk, f, y - .124, y + .199, left, right, depth);
          sheet(guard, f, y + .199, low, left + .032, right - .032, panel);
        }
        sheet(m.shade, f, high - .067, high, left, right, enclosed ? panel : depth);
        if (open) for (const face of cheeks)
          sheet(guard, face, y - .124, low, -depth / 2, depth / 2, 0);
      } else {
        const posts = i < 5 ? Math.ceil(w / .79) : 2;
        if (belt) continue;
        const inset = i < 5 || open ? 0 : 1;
        for (let j = inset; j <= posts - inset; j++) {
          const x = left + .055 + (w - .11) * j / posts;
          sheet(m.shade, f, y + .197, y + 1.06, x - .028, x + .028, depth + huabinReach.rail);
        }
      }
    }
  }

  // The terracotta outlines break for a pale double-height belt below
  // the crown. Some bays face the courtyard in pairs, others stand alone.
  function bands(): [number, number][] {
    if (!old) return [[base, level(floors - 5)], [level(floors - 3), top + .85]];
    if (kind === 'court') return [
      [shops ? huabinShopRoof : base, level(4)], [level(6), level(floors - 3)], [level(floors - 2), top + .55],
    ];
    return [[base, level(5)], [level(6), level(floors - 2)], [level(floors - 1), top + .55]];
  }

  function surround(f: Face, u: number, w: number) {
    if (detail) return;
    const width = old ? .41 : .62;
    for (const [lo, hi] of bands()) {
      for (const s of [-1, 1]) {
        const x = u + s * (w - width) / 2;
        huabinProjection(f,frame,frame,frame,x-width/2,x+width/2,lo,hi,.74);
      }
      const cap = hi > top ? hi - top + .356 : .48;
      const reach = w / 2 - width;
      frame.strut(f(u - reach, hi - cap / 2, .352), f(u + reach, hi - cap / 2, .352), .771, 4, cap);
      frame.strut(f(u - reach, lo + .118, .346), f(u + reach, lo + .118, .346), .75, 4, .236);
    }
  }

  function services(f: Face, u: number, w: number, first = 0) {
    const lo=level(first), left=u-w/2, right=u+w/2;
    if (!detail) {
      const back=old ? .097 : -.157;
      if (!old) {
        walls?.slot(f,left,right).push([lo+.16,top-.19]);
        huabinReturns(m.sand,f,left,right,lo+.16,top-.19,back);
        m.zinc.quad(f(left,lo+.16),f(right,lo+.16),f(right,lo+.16,back),f(left,lo+.16,back));
        m.sand.quad(f(left,top-.19,back),f(right,top-.19,back),f(right,top-.19),f(left,top-.19));
      }
      sheet(m.grille,f,lo+.16,top-.19,left,right,back);
      for (let i=first+1;i<floors;i++) {
        const y=level(i);
        sheet(m.chalk,f,y-.098,y+.096,left,right,.14);
        if (!old) {
          m.sand.quad(f(left,y-.098,back),f(right,y-.098,back),f(right,y-.098,.14),f(left,y-.098,.14));
          m.chalk.quad(f(left,y+.096,.14),f(right,y+.096,.14),f(right,y+.096,back),f(left,y+.096,back));
        }
      }
    } else {
      for (const s of [-1, 1]) {
        const x = u + s * (w / 2 + .04);
        huabinProjection(f,m.zinc,m.zinc,m.zinc,x-.04,x+.04,lo,top,.215);
      }
    }
  }

  // Do not stretch the full-height louvre texture over a half-metre
  // condenser. At walking distance the wire guard has its own pitch.
  function condenser(f:Face,x:number,shelf:number,key:number,i:number) {
    const front=old ? .281 : .164;
    if (i>=6) {
      sheet(m.zinc,f,shelf,shelf+.606,x-.406,x+.406,front);
      sheet(m.grille,f,shelf+.061,shelf+.551,x-.353,x+.166,front+.019);
      return;
    }
    const v=variation(key+43,i), scale=.92+.141*v, length=old ? .219 : .312;
    const casing=v<.54 ? m.chalk : m.zinc;
    const centre=x-.099*scale, h=shelf+.303*scale;
    box(f,casing,x,h,front-length/2,.812*scale,.606*scale,length);
    const point:Face=(u,y,d=0)=>f(centre+u*scale,h+y*scale,front+d);
    const steps=i<2 ? 16 : 12;
    const rim=(j:number,r:number,d:number)=>point(r*Math.cos(j*2*Math.PI/steps),r*Math.sin(j*2*Math.PI/steps),d);
    for(let j=0;j<steps;j++) {
      const a=rim(j,.226,.012), b=rim(j+1,.226,.012);
      m.shade.triangle(point(0,0,.012),a,b);
      m.zinc.quad(a,rim(j,.248,.003),rim(j+1,.248,.003),b);
    }
    for(let j=-3;j<=3;j++) {
      const y=j*.058, side=Math.sqrt(.228**2-y*y);
      sheet(m.zinc,point,y-.006,y+.006,-side,side,.018);
    }
    for(const u of [-.092,.092]) sheet(m.zinc,point,-.208,.208,u-.005,u+.005,.021);
    sheet(casing,point,-.043,.043,-.043,.043,.024);
  }

  // Narrow, open bays at the sides of the glazed loggias. Keep the
  // occasional condenser on its shelf, entirely behind the iron rail.
  function recess(f: Face, u: number, w: number, first: number, screened: boolean) {
    const left=u-w/2, right=u+w/2, key=nextWindow();
    const depth=screened ? .334 : .459, rear=old ? .05 : -.266;
    const lo=level(first)-.09, hi=top-.32;
    if (!detail) {
      if (!old) {
        walls?.slot(f,left,right).push([lo,hi]);
        huabinReturns(m.sand,f,left,right,lo,hi,rear);
        m.sand.quad(f(left,hi,rear),f(right,hi,rear),f(right,hi,depth),f(left,hi,depth));
        for (const x of [left-.026,right+.026])
          huabinProjection(f,m.chalk,m.chalk,m.sand,x-.026,x+.026,lo,hi,depth);
      }
      if (old) sheet(m.shade,f,lo,hi,left,right,rear);
    }
    for (let i=first;i<floors;i++) {
      const y=level(i), deck=y+(screened ? .317 : .67);
      if (!detail) {
        // Stop the back wall at each slab. One tall dark sheet would
        // hide the floor divisions when the thin slabs drop out.
        if (!old) sheet(m.shade,f,deck,Math.min(hi,level(i+1)-.09),left,right,rear);
        sheet(m.chalk,f,y-.09,deck,left,right,depth);
        m.sand.quad(f(left,y-.09,rear),f(right,y-.09,rear),f(right,y-.09,depth),f(left,y-.09,depth));
        m.chalk.quad(f(left,deck,depth),f(right,deck,depth),f(right,deck,rear),f(left,deck,rear));
        if (screened) {
          sheet(m.shade,f,y+1.003,y+1.081,left,right,depth+.013);
          if (variation(key,i)>.713)
            sheet(m.roof,f,deck,y+1.604,left+.055,right-.055,old ? .123 : .023);
        }
      } else if (screened) {
        const posts=i<6 ? 5 : 1;
        for (let p=0;p<=posts;p++) {
          const x=left+.052+(w-.104)*p/posts;
          sheet(m.shade,f,deck-.006,y+1.027,x-.024,x+.024,depth+.013);
        }
        if (i<3) {
          const a=depth-.033,b=depth+.013;
          m.shade.quad(f(left,y+1.003,a),f(right,y+1.003,a),f(right,y+1.003,b),f(left,y+1.003,b));
          m.shade.quad(f(left,y+1.081,b),f(right,y+1.081,b),f(right,y+1.081,a),f(left,y+1.081,a));
        }
        if (variation(key,i)<.165) condenser(f,u+(w-.894)*.32,deck,key,i);
      }
    }
  }

  // Each tower flank reads from a rose spandrel to a louvred stack,
  // broad blue loggia and open service ledge. Across the central joint
  // the sequence is mirrored. The two narrow windows at the joint
  // sit flush, with a wider cream reveal than at the outside corners.
  function southFlank(f: Face, start: number, dir: number, w: number) {
    const at = (t: number) => start + dir * t;
    const inside = start===0;
    const left=inside ? 3.665 : 3.148, right=w-(inside ? 2.32 : 2.018);
    const window=at(inside ? roseCentre : 1.117);
    stack(f,window,roseWidth,'rose');
    if (!inside && !detail)
      sheet(m.clay,f,base-.36,top-.36,window-roseWidth/2,window+roseWidth/2,-.119);
    services(f,at(inside ? 2.643 : 2.296),inside ? 1.029 : .755);
    gallery(f,at((left+right)/2),right-left,'closed',0);
    recess(f,at(w-(inside ? 1.224 : 1.107)),1.303,0,true);
  }

  // The north utility balconies are shallow and sit between punched
  // kitchen windows and the darker apron of the projecting bay.
  function northFlank(f: Face, start: number, dir: number, w: number) {
    const at = (t: number) => start + dir * t;
    const center = at(3.11), reach = 1.357;
    stack(f, at(.84), 1.033, 'slit');
    stack(f, center, reach * 2, 'balcony',0,{sill:1.05});
    stack(f, at(5.873), 1.896, 'bay');
    if (w > 11) stack(f, at(8.217), 1.7, 'room');
    stack(f, at(w - .913), .88, 'slit');
    if (!detail && (way + dir) % 3) {
      const left = center - reach - .071, right = center + reach + .071;
      m.rail.quad(f(left, top - .442, .624), f(right, top - .442, .624),
        f(right, top - .23), f(left, top - .23));
    }
    for (let i = 0; i < floors; i++) {
      const y = level(i), left = center - reach, right = center + reach;
      if (!detail) {
        const apron = y < base ? m.base : m.chalk;
        const lower = i === 0 ? -.387 : y - .1;
        sheet(apron, f, lower, y + .37, left, right, .248);
        // Seat the glass behind the masonry apron, as on the south.
        sheet(m.rail, f, y + .37, y + 1.05, left + .032, right - .032, .172);
        if (i < 3) {
          huabinReturns(apron,f,left,right,lower,y+.37,.248);
          huabinReturns(m.rail,f,left+.032,right-.032,y+.37,y+1.05,.172);
          m.sand.quad(f(left,lower),f(right,lower),f(right,lower,.248),f(left,lower,.248));
        }
      } else if (i < 6) {
        sheet(m.shade, f, y + 1.019, y + 1.1, left, right, .264);
        for (const x of [left + .05, center, right - .05])
          sheet(m.zinc, f, y + .381, y + 1.055, x - .027, x + .027, .251);
      }
    }
  }

  function stair(f: Face, w: number, index: number) {
    const front: Face = (u,y,d=0) => f(u+slabShift(index),y,d);
    slabStair(m,front,w,index%2 ? -1 : 1,skin);
    for (const s of [-1,1]) stack(front,s*(w*.23),.894,'slit',1);
  }

  // North-facing circulation. The high towers alternate white balcony
  // fronts and deep open landings. The low blocks have an enclosed stair.
  function core(f: Face, w: number, index: number) {
    if (old) {
      stair(f,w,index);
      entrance(f,w);
      return;
    }
    towerCore(m,f,w,index,nextWindow(),skin,walls);
    entrance(f, w);
  }

  function entrance(f: Face, w: number) {
    const edge = huabinLobbyHalfWidth(w), d = huabinLobbyDepth;
    const { back, front, bottom, top, overhang } = huabinCanopy;
    const half = edge + overhang;
    if (!detail) {
      // The clear panes look into the shallow shared vestibule. Keep
      // both piers even when the inner lining streams out at distance.
      const jamb = 1.575;
      sheet(m.shade, f, grade, bottom, -jamb, jamb, .077);
      sheet(m.entry, f, grade, bottom, -1.58, 1.58, d, 0, 0, 4, 1);
      box(f, m.base, 0, (bottom + top) / 2, (back + front) / 2, half * 2, top - bottom, front - back);
      // The canopy and stair already cap each pier. Only the two front
      // piers have their rear faces exposed inside the vestibule.
      for (const s of [-1, 1]) {
        const pier: Face = (u,y,v=0) => f(u,y,d-.529+v);
        const l = s < 0 ? -edge : jamb, r = s < 0 ? -jamb : edge;
        huabinPier(m.base,pier,l,r,0,2.82,.51);
        const x = s * (edge-.11);
        sheet(m.base,f,0,2.72,x-.105,x+.105,d-.481);
        huabinReturns(m.base,f,x-.105,x+.105,0,2.72,d-.481);
      }
      for (const { overhang, start, end, top, bottom } of huabinSteps)
        box(f, m.sand, 0, (top + bottom) / 2, (start + end) / 2,
          (edge + overhang) * 2, top - bottom, end - start);
    } else {
      sheet(m.shade, f, bottom + .003, top - .084, -half, half, front + .019);
      sheet(m.zinc, f, top - .112, top - .013, -half - .02, half + .02, front + .04);
      const trim: Face = (u,y,v=0) => f(u,y,d-.0675+v);
      for (const s of [-1, 1]) {
        huabinPier(m.zinc,trim,s*1.61-.042,s*1.61+.042,grade-.006,bottom+.006,.169);
        m.zinc.strut(f(s * .786, grade, d + .022), f(s * .786, 2.603, d + .022), .044);
        sheet(m.shade, f, 1.948, 2.41, s * 1.917 - .082, s * 1.917 + .082, d - .002);
        box(f, m.lamp, s * 1.917, 2.18, d + .013, .109, .42, .09);
        box(f, m.zinc, s * .104, 1.19, d + .08, .036, .84, .047);
        for (const y of [.817, 1.563])
          m.zinc.strut(f(s * .104, y, d - .018), f(s * .104, y, d + .071), .03);
      }
      sheet(m.zinc, f, 2.31, 2.4, -1.57, 1.57, d + .035);
      sheet(m.zinc, f, 2.574, 2.627, -1.57, 1.57, d + .035);
      box(f, m.shade, 1.76, 1.416, d + .02, .161, .292, .084);
      sheet(m.zinc, f, 1.342, 1.37, 1.707, 1.813, d + .067);
      box(f, m.zinc, 0, .255, d, 3.166, .109, .103);
      sheet(m.zinc, f, grade, 2.4, -.034, .034, d + .045);
    }
  }

  function roomRun(f: Face, w: number, first: number, north: boolean) {
    if (w < 3.1) {
      stack(f, 0, Math.min(w * .55, 1.13), 'slit', first);
      return;
    }
    const {n,span}=huabinRoomRun(w,north);
    for (let j = 0; j < n; j++) {
      const u = span * (j + .5) - w / 2;
      const outside = j === 0 || j === n - 1;
      if (!north && !old && n >= 3 && j === 1) services(f, u - span * .14, 1.13, first);
      else if (north && n >= 4 && j === 2) gallery(f, u, span * .84, 'open', first);
      else if (!north && (!old || n > 3) && j === n - 2) gallery(f, u, span * .94, old ? 'open' : 'closed', first);
      else if (north && j % 3 === 1) stack(f, u, 1.055, 'slit', first);
      else if (outside && !old) stack(f, u, span * .739, 'bay', first);
      else stack(f, u, span * (north ? .58 : .724), 'room', first);
    }
  }

  // A pair of utility balconies flank each of the three stairwells in
  // the straight north elevation. A deep shaft divides the middle flats.
  function laneNorth(f: Face, i: number, w: number) {
    const end = i === 0 || i === 6;
    for (const sign of end ? [i === 0 ? -1 : 1] : [-1, 1]) {
      gallery(f, sign * (w / 2 - 1.685), 2.911, 'closed', 0);
      stack(f, sign * (w / 2 - 4.71), 1.63, 'room');
      if (end) stack(f, -sign * 2.876, 1.312, 'room');
    }
    if (!end) slabWell(m,f,2.166,skin);
  }

  function gardenNorth(f: Face, i: number, w: number) {
    if (i===2) {
      gardenStairs(plan.rear[i][2]).forEach((span,k) => stair(elevation(span,-1),span[1]-span[0],k));
      for (const s of [-1,1]) {
        stack(f,s*3.936,1.478,'room');
        stack(f,s*6.817,.925,'slit');
        stack(f,s*8.669,.753,'slit');
      }
      slabWell(m,f,3.212,skin);
    } else if (i===1 || i===3) {
      const s=i===1 ? 1 : -1;
      const entry=elevation(ground.rear[i],-1);
      // The two lower floors project past the upper wall. Step the
      // window rows back with it and keep each vertical band intact.
      const wing: Face=(u,y,d=0) => (y<base ? entry : f)(u,y,d);
      if (!detail) huabinProjection(f,m.base,m.zinc,m.base,-w/2,w/2,-.54,base,plan.rear[i][2]-ground.rear[i][2]);
      gallery(f,s*1.939,2.218,'closed',2);
      stack(wing,-s*.647,1.276,'room',1,{front:.106,flushFrom:2});
      stack(wing,-s*2.617,.779,'slit',1,{front:.106,flushFrom:2});
      entrance(entry,w);
    }
  }

  function courtNorth(f:Face,i:number,w:number) {
    const end=i!==2;
    for (const sign of end ? [i===0 ? -1 : 1] : [-1,1]) {
      gallery(f,sign*(w/2-1.684),2.807,'closed',1);
      stack(f,sign*(w/2-4.524),1.467,'room');
      stack(f,sign*(end ? 1.517-w/2 : w/2-7.366),1.448,'room');
    }
    if (!end) slabWell(m,f,1.804,skin);
  }

  function projection(f: Face, width: number, first: number) {
    const pair = width > 12;
    const gap = pair ? 1.76 : 0;
    const span = pair ? (width - gap) / 2 : width;
    if (pair) recess(f, 0, 1.62, first, false);
    for (const s of pair ? [-1, 1] : [0]) {
      const u = s * (span + gap) / 2;
      const inset = span - (old ? 1.18 : 1.53);
      surround(f, u, span);
      if (span > 9) {
        const narrow = (inset - 1.74) / 2;
        for (const side of [-1, 1]) gallery(f, u + side * (narrow + 1.74) / 2, narrow, 'framed', first);
        recess(f, u, 1.56, first, false);
      } else gallery(f, u, inset, 'framed', first);
    }
  }

  // Four framed bays face the entrance garden. The outer pair share
  // a frame between a smaller casement and an open masonry balcony.
  function gardenFront(f: Face, i: number, w: number) {
    const balconies=huabinGardenBalconies(i);
    if (i === 1 || i === 7) {
      const sign = i === 1 ? 1 : -1;
      surround(f, 0, w);
      stack(f, sign * 1.5, 1.98, 'room');
      gallery(f, ...balconies[0], 'open', 0);
    } else if (i === 4) {
      for (const sign of [-1, 1]) {
        stack(f, sign * 6.03, 1.531, 'room');
        gallery(f, ...balconies[sign<0 ? 0 : 1], 'open', 0);
        stack(f, sign * 1.421, .76, 'slit');
      }
      services(f, 0, 1.085);
    } else if (i % 2) projection(f, w, 0);
    else if (i === 0 || i === 8) {
      const sign = i === 0 ? -1 : 1;
      stack(f, sign * 1.099, 2.876, 'bay');
      stack(f, -sign * 1.57, 1.482, 'slit');
    } else stack(f, 0, .9, 'slit');
  }

  // The narrow north towers have a single double balcony frame on the
  // south. A louvred strip and a return window face the road to the east.
  function pointFront(f: Face, w: number) {
    projection(f, 9.72, 0);
    for (const sign of [-1, 1]) {
      stack(f, sign * 6.464, 2.076, 'bay');
      services(f, sign * 8.356, 1.152);
      stack(f, sign * (w / 2 - 1.444), 1.583, 'bay');
    }
  }

  if (!detail) {
    site.g.extrude({ points: ring }, top - huabinRoofThickness, huabinRoofThickness, old || point ? m.roof.material : m.sand.material);
  }
  huabinRoof(house, m, { at, plan, ring, base, top, old, detail });

  const elevation = ([l, r, z]: HuabinSpan, side: number): Face =>
    (u, y, d = 0) => at((l + r) / 2 + side * u, y, z + side * d);
  south.forEach((span, i) => {
    const f = elevation(span, 1);
    const w = span[1] - span[0];
    if (kind === 'garden') gardenFront(f, i, w);
    else if (point && !i) pointFront(f, w);
    else if (!point && i % 2) projection(f, w, shops ? 1 : 0);
    else if (kind === 'tower') {
      if (i === 2) {
        for (const dir of [-1, 1]) southFlank(f, 0, dir, w / 2);
        if (walls) {
          const l=-.123,r=.123,d=-.191,hi=top-.19;
          walls.slot(f,l,r).push([grade,hi]);
          sheet(m.roof,f,grade,hi,-.298,.298,d);
          // Carry the infill behind the joint so the distant model
          // keeps the same narrow band below each pair of windows.
          const end=roseCentre + roseWidth/2;
          for (let j=3; j<floors; j++) {
            const y=level(j);
            sheet(m.clay,f,y+panelBottom,y+panelTop,-end,end,d-.058);
          }
          huabinReturns(m.sand,f,l,r,grade,hi,d);
          m.zinc.quad(f(l,grade),f(r,grade),f(r,grade,d),f(l,grade,d));
          m.sand.quad(f(l,hi,d),f(r,hi,d),f(r,hi),f(l,hi));
        }
      } else southFlank(f, i ? w / 2 : -w / 2, i ? -1 : 1, w);
    } else if (kind === 'court' && i !== 2) {
      const dir = i ? -1 : 1;
      const at = (t: number) => dir * (t - w / 2);
      gallery(f, ...huabinOuterBalcony(i,w), 'open', shops ? 1 : 0);
      stack(f, at((w + 2.52) / 2), w - 6.84, 'room', shops ? 1 : 0);
      recess(f, at(w - .948), 1.49, shops ? 1 : 0, true);
    } else roomRun(f, w, shops ? 1 : 0, false);
  });

  // The long three-core block is flush on the north. Its dark frame
  // returns continue above the parapet, unlike the two-core types.
  huabinRear(house, plan).forEach((span, i) => {
    const f = elevation(span, -1), w = span[1] - span[0];
    if (kind === 'garden') gardenNorth(f,i,w);
    else if (huabinCore(house, i)) {
      core(f, w, i >> 1);
    } else if (kind === 'tower') {
      if (i === 2) {
        for (const dir of [-1, 1]) northFlank(f, w / 2 * -dir, dir, w / 2);
      } else northFlank(f, i ? -w / 2 : w / 2, i ? 1 : -1, w);
    } else if (kind === 'lane') laneNorth(f, i, w);
    else if (kind === 'court') courtNorth(f,i,w);
    else roomRun(f, w, 0, true);
  });

  // The side faces of the balcony stacks have a single vertical row
  // of small openings. End walls are mostly blank on the east towers.
  sides(ring, (a, b, i, w) => {
    const local = outline[i];
    const next = outline[(i + 1) % outline.length];
    if (Math.abs(next[0] - local[0]) > .001 || w < 1.5) return;
    const f = front(a, b);
    const end = Math.abs(Math.abs(local[0]) - house.width / 2) < .01;
    if (end) {
      if (kind === 'garden') {
        const dir=local[0]<0 ? 1 : -1;
        gallery(f,dir*(w/2-1.512),2.963,'closed',0);
        slabRacks(m,f,dir*(w/2-3.644),1.172,skin);
      } else if (old) {
        const dir = local[0] < 0 ? 1 : -1;
        stack(f, -dir * .26 * w, 1.43, 'bay', shops ? 1 : 0);
        if (kind === 'court') stack(f, dir * (w / 2 - 1.06), 2.06, 'bay', shops ? 1 : 0);
        else stack(f, dir * .26 * w, .84, 'slit', shops ? 1 : 0);
      } else if (local[0] < 0) stack(f, .135 * w, .61, 'slit');
      else if (!point) {
        stack(f, -w * .356, 1.836, 'bay');
        services(f, -w * .193, .969);
        stack(f, -w * .05, 1.304, 'bay');
      }
      if (detail) for (let k = 5; k < floors; k += 3)
        sheet(m.sand, f, level(k) - .025, level(k) + .025, -w / 2, w / 2, .014);
    } else if (point && w > 10) {
      stack(f, -w * .361, .696, 'slit');
      stack(f, -w * .22, 1.692, 'bay');
      services(f, -w * .127, 1.035);
      stack(f, w * .013, 1.286, 'room');
      const side: Face = (u, y, d = 0) => f(u + w * .266, y, d);
      projection(side, 5.18, 0);
    } else {
      const frontReturn = Math.max(local[1], next[1]) > 3;
      if (!detail && frontReturn) {
        const returns=bands();
        walls?.stripes(f,w,returns,frame);
        sheet(frame,f,top-huabinRoofThickness,Math.min(returns[returns.length-1][1],top+.684),-w/2,w/2,0);
      }
      if (frontReturn && kind === 'court') {
        const key = nextWindow();
        if (!detail) for (let k = shops ? 1 : 0; k < floors; k++) {
          const y = level(k), u = (next[1] > local[1] ? -1 : 1) * w * .19;
          sheet(m.window, f, y + 1.37, y + 1.856, u - .53, u + .53, .053, key+1, k, key+3, k + 1);
        }
      } else if (w > 2.2) stack(f, 0, frontReturn ? .84 : .97, 'slit', shops ? 1 : 0);
    }
  });
  walls?.build();
}

// The paired towers south of the shopping street share the same apartment
// module, although their footprint spans several original map polygons.
export function buildHuabinHomes(site: ReturnType<typeof block>, anchor: Point, homes: HuabinHouse[], detail: boolean) {
  const palette = finishes(site, homes.every(lowerBlock));
  homes.forEach((house,i) => buildHouse(site,palette,house,anchor,detail,homeBands.get(house.way) ?? huabinHouses.length+i));
  for (const m of Object.values(palette)) m.flush();
  return site.group();
}

function houses(zone: Zone, detail: boolean): ShanghaiSite {
  const selected = huabinHouses.filter(h => zone.kinds.includes(h.kind));
  const ways = selected.map(h => h.way);
  return {
    key: zone.key + (detail ? 'Details' : ''),
    ...(detail ? { ways: [], requires: ways } : { ways }),
    build(lots, material) {
      const site = block(zone.name + (detail ? ' fittings' : ''), zone.anchor, lots, material);
      for (const { x, z, way } of selected) {
        const lot = site.outline(way);
        // Some paths supply the original quadrilateral and others the
        // corrected collision ring. Both should meet the same survey pin.
        const xs = lot.map(p => p[0]), zs = lot.map(p => p[1]);
        const dx = zone.anchor[0] + (Math.min(...xs) + Math.max(...xs)) / 2 - x;
        const dz = zone.anchor[1] + (Math.min(...zs) + Math.max(...zs)) / 2 - z;
        if (Math.hypot(dx, dz) > 13)
          throw new Error('Review the Huabin footprint against the revised lot ' + way);
      }
      return buildHuabinHomes(site, zone.anchor, selected, detail);
    },
  };
}

export const huabinHomeSites = [
  ...zones.map(zone => houses(zone, false)), huabinYingtaiSouth, huabinYingtaiRiver, huabinYingtaiCourt,
  huabinShiyanSchool,
];
export const huabinHomeDetails = zones.map(zone => houses(zone, true));
