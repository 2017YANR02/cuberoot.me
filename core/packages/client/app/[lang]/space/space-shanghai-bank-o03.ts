import { between, front, length, localFace, planPoint, ribbon, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { at, fillet, inPlan, loop, mediaSite, move, shift, shop, signs, street, type Port } from './space-shanghai-qiantan-media-kit';
import { Members } from './space-shanghai-tower-members';

// Origin New Bund 08-02, west of the elevated event hall. The western
// aerial shows two separate runs of shops, a Y bearing in the recess,
// a tapered southern pavilion and the footbridge over Qianyao Road.
// https://www.kpf.com/project/origin-new-bund
// https://gcdn.meidianbang.cn/comdata/83439/202511/20251107141311eb010a.jpg
// The upper hall is built only by bankO08. Depths, bays, gardens and
// the crossing are scaled from the aerial relative to the surveyed lot.
const way = 1375762975;
const deck = street + 11.6;
const levels = [street, shop, deck];
const landing = -35.3;

function frontage(k: Port, glass: Members, f: Face, width: number, level: number, index: number) {
  const { m, box, g } = k;
  const low = levels[level], high = levels[level + 1] - .864;
  const bays = Math.max(1, Math.round(width / (level ? 5.55 : 8.35))), step = width / bays;
  // Solid porcelain jambs flare into short, radiused shoulders at the
  // transom. The glass sits behind them, with a deeper entrance recess.
  for (let i = 0; i < bays; i++) {
    const mid = (i + .5) * step - width / 2;
    const door = (i + index) % 5 === 2, recess = door ? -.68 : -.19;
    const a = mid - step / 2, b = mid + step / 2, columns = level ? 4 : 6;
    const u = (index * 89 + i * columns) * 1.413;
    glass.quad(f(b, low, recess), f(b, high, recess), f(a, high, recess), f(a, low, recess),
      u + columns * 1.413, level * 4.4, u, (level + 1) * 4.4);
    for (let j = 1; j < columns; j++) {
      const x = a + step * j / columns;
      const line = (y: number) => [f(x - .043, y, recess + .073), f(x + .043, y, recess + .073)];
      ribbon(g, line(high), line(low), m.bronze);
    }
    box(f, m.bronze, [step - .32, .094, .132], [mid, low + 3.386, recess + .026]);
    box(f, m.cove, [step - .71, .092, .102], [mid, high - .122, recess + .076]);
    if (door) {
      box(f, m.fin, [step - .28, .224, .93], [mid, low + 3.482, -.296]);
      for (const s of signs) box(f, m.gold, [.072, 1.23, .148], [mid + s * .21, low + 1.323, recess + .072]);
    }
    for (const s of signs) {
      const x = mid + s * (step / 2 - .28);
      const path: Plan = [[0, low], [0, high - .57], [.091, high - .266],
        [.316, high - .059], [.59, high + .004]];
      const edge = (d: number) => path.map(([w, y]) => f(x - s * w, y, d));
      const outer = path.map(([, y]) => f(mid + s * step / 2, y, .351));
      const lip = edge(.351), side = edge(recess - .022);
      if (s < 0) { ribbon(g, outer, lip, m.fin); ribbon(g, lip, side, m.fin); }
      else { ribbon(g, lip, outer, m.fin); ribbon(g, side, lip, m.fin); }
    }
  }
}

function wing(k: Port, glass: Members, outline: Plan, level: number, south: boolean) {
  const { m, plate, band, panes } = k;
  const y = levels[level], top = levels[level + 1], h = top - y - .86;
  const skin = move(outline, level ? -1.02 : -1.75);
  for (let i = 0; i < skin.length; i++) {
    const a = skin[i], b = skin[(i + 1) % skin.length], w = length(a, b);
    if (w > 4.15) frontage(k, glass, front(a, b), w, level, i + (south ? 31 : 0));
    else panes([a,b], y, h, m.retail, 1.49, level + 3);
    const [x,z] = a;
    if (w>2.5) k.g.box([.238,h,.238], [x,y+h/2,z], m.fin);
  }
  // Two stepped lips with an unlit reveal and a warm recessed line.
  // Terminate the trim on our side of the common deck. The slab itself
  // continues to the full width of the joint with the central hall.
  const run = loop(outline), first = loop(move(outline, -.081)), second = loop(move(outline, -.155));
  plate(move(outline, -.215), top-.054, .817, m.stone);
  plate(outline,top,.071,m.stone);
  band(run, top - .874, .118, m.fin, first);
  band(first, top - .756, .144, m.cove);
  band(first, top - .612, .214, m.fin, second);
  band(second, top - .398, .068, m.bronze);
  band(second, top - .33, .259, m.fin, run);
  ribbon(k.g,at(run,top-.874),at(loop(move(outline,-.217)),top-.871),m.fin);
}

function rail(k: Port, run: Plan, y: number) {
  const { m, band } = k;
  band(run, y, 1.094, m.clear);
  band(run, y + 1.091, .066, m.bronze);
  band(run, y, .117, m.fin);
  for (let i = 1; i < run.length; i++) {
    const a = run[i-1], b = run[i], n = Math.ceil(length(a,b) / 3.14);
    for (let j = 0; j < n; j++) {
      const [x,z] = between(a,b,j/n);
      k.g.box([.059,1.129,.063],[x,y+.56,z],m.bronze);
    }
  }
}

function garden(k: Port, f: Face) {
  const { m, plate, band, g } = k;
  const oval = (x: number,z: number,a: number,b: number, count = 24): Plan =>
    Array.from({length:count},(_,i) => {
      const t = 2*Math.PI*i/count;
      return planPoint(f,x+a*Math.cos(t),z+b*Math.sin(t));
    });
  // The detached oval dining room leans out over its narrow base.
  const foot = oval(-29.51,48.9,10.15,12.27,40);
  const eave = oval(-29.51,48.9,11.92,13.87,40);
  const y = deck + 5.81;
  ribbon(g,at(loop(foot),deck),at(loop(eave),y),m.retail,(u,v)=>[u/1.55,7+v]);
  const ribs = new Members(g,m.gold);
  eave.forEach(([x,z],i) => ribs.strut([foot[i][0],deck,foot[i][1]],[x,y,z],.156));
  ribs.flush();
  plate(move(eave,.49),y+.382,.39,m.bronze);
  plate(eave,y+.491,.117,m.stone);
  band(loop(move(eave,.505)),y+.009,.125,m.cove);
  const crown = oval(-29.51,48.9,9.86,11.75,36);
  plate(crown,y+.712,.232,m.bronze);
  plate(move(crown,-.369),y+.739,.064,m.stone);
  for (const [x,z,a,b] of [[-34,-52.8,6.78,16.8],[-27,-30.8,5.5,7.23],[-38,28.72,4.12,6.18],
    [-23.5,31,4.17,4.08],[-12,36,4.8,6.7],[-42.43,49,1.41,11.84]]) {
    const lawn = oval(x,z,a,b);
    plate(lawn,deck+.115,.129,m.fin);
    plate(move(lawn,-.16),deck+.186,.083,m.moss);
  }
}

// The actual bridge turns along the park before descending beside the
// cafe. Keep the entire six metre carriageway free of piers and stairs.
function crossing(k: Port, f: Face) {
  const { m, box, plate } = k;
  const x = -79.51, end = -49.005, z = landing, w = 2.22;
  const outline = inPlan(f,[[x-w,z-w],[end,z-w],[end,z+w],[x+w,z+w],[x+w,z+9],[x-w,z+9]]);
  plate(outline,shop,.537,m.fin);
  for (const s of signs) {
    const dz = z+s*(w-.087);
    rail(k,inPlan(f,[[end,dz],[x+w,dz]]),shop);
    box(f,m.cove,[end-x,.082,.088],[(end+x)/2,shop-.326,z+s*w]);
    rail(k,inPlan(f,[[x+s*(w-.087),z+(s>0?w:-w)],[x+s*(w-.087),z+7.23]]),shop);
  }
  const lift = shift(f,x,z+8.46);
  k.spin(lift,m.fin,[0,4.72,0],2.014,2.014,10.266,16);
  for (const y of [-.35, shop]) {
    box(lift,m.bronze,[1.96,2.96,.336],[0,y+1.478,-1.91]);
    for (const s of signs) box(lift,m.gold,[.874,2.61,.058],[s*.451,y+1.3,-2.077]);
  }
  box(lift,m.cove,[1.97,.094,.384],[0,shop+2.989,-1.93]);
  k.spin(f,m.fin,[x,2.51,z],.801,.596,5.82,12);
  // Fluting on the cylindrical lift also screens the shaft behind the doors.
  for (let j = -9; j <= 9; j++) {
    const t = j * Math.PI / 11.5;
    const a = Math.sin(t)*2.002, b = Math.cos(t)*2.002;
    k.g.beam(lift(a,-.363,b),lift(a,9.776,b),.102,m.fin);
  }
  const tread = .373, rise = (shop+.35)/34;
  for (let j = 0; j < 34; j++) {
    const y = shop-(j+1)*rise;
    box(f,m.stone,[4.23,.266,tread+.002],[x,y-.133,z-w-(j+.5)*tread]);
  }
  for (const s of signs) {
    const sx = x+s*2.098;
    const a = z-w, b = a-34*tread;
    for (const h of [-.217,1.051]) {
      k.g.beam(f(sx,shop+h,a),f(sx,-.35+h,b),h<0?.354:.083,h<0?m.fin:m.bronze);
    }
    for (let j = 0; j <= 34; j+=2)
      box(f,m.fin,[.069,1.24,.076],[sx,shop+.438-j*rise,a-j*tread]);
  }
}

export const bankO03: ShanghaiSite = {
  key: 'bankO03', ways: [way],
  build(lots, material, font) {
    const k = mediaSite(lots,material,font,'Origin New Bund riverside galleries',[-2807,10213]);
    const { m, outline, plate, box, g } = k;
    const p = outline(way), middle = between(p[2],p[3],.5);
    const f = localFace(...middle,Math.atan2(p[3][0]-p[2][0],p[2][1]-p[3][1]));
    const glass = new Members(g,curtain(k.finish('Dining booths',0x354453,.28,.24,.002),'dining'));
    const to = (x: number,z: number) => planPoint(f,x,z);
    const towerRail = (t: number) => {
      const [x,z] = between(p[4],p[3],t);
      return [x-.111,z+.024] as [number, number];
    };
    const ring = [...p.slice(0,8),to(-49.94,-9.21),to(-48.48,-9.18),
      to(-48.48,9.18),to(-49.96,9.21),...p.slice(8)].reverse();
    plate(ring,street,.638,m.stone);
    // Hold both surveyed points of the joint, and leave the centre of
    // the two decks open behind the narrow balcony across the entrance.
    for (let i = 0; i < 2; i++) {
      const x = i ? -45.48 : -49.01, gap = i ? 6.7 : 5.61;
      const n = fillet([to(x,-65.1),to(-42.9,-79.76),between(p[4],p[3],.038),p[3],
        to(0,-.009),to(-27,-.009),to(-27,-gap),to(x,-gap)], [6,4,2,0,0,0,1.8,4.6],4);
      const s = fillet([to(x,gap),to(-27,gap),to(-27,.009),to(0,.009),
        p[2],to(-.59,52.57),to(-43.72,76.93),to(x,75.71)], [4.6,1.8,0,0,0,5,2.8,4.2],4);
      wing(k,glass,n,i,false);
      wing(k,glass,s,i,true);
      // Glass guards stop short of the bridges, the adjoining lot and the Y.
      const west = x+.12, y=levels[i+1];
      if (i) {
        rail(k,[to(west,-60),to(west,-11.22)],y);
        rail(k,[towerRail(.085),towerRail(.45-4.01/length(p[4],p[3]))],y);
        rail(k,[towerRail(.45+4.01/length(p[4],p[3])),towerRail(.98)],y);
      } else {
        rail(k,[to(west,-60),to(west,landing-2.22)],y);
        rail(k,[to(west,landing+2.22),to(west,-10.23)],y);
        for (const [a,b] of [[-58.1,-40.11],[-29,-13.7],[11.92,31.4],[35.74,59.36]]) {
          const planter = fillet(inPlan(f,[[west+.24,a],[west+1.03,a],[west+1.03,b],[west+.24,b]]),.31,3);
          plate(planter,shop+.218,.234,m.fin);
          plate(move(planter,-.104),shop+.33,.123,m.moss);
        }
      }
      rail(k,[to(west,gap+4.57),to(west,71.37)],y);
      rail(k,[to(-42.05,75.8),to(-5.04,54.72)],y);
    }
    glass.flush();
    const balcony = fillet(inPlan(f,[[-47.81,-8.04],[-43.27,-8.04],[-43.27,8.04],[-47.81,8.04]]),1.05,3);
    plate(balcony,shop-.004,.596,m.fin);
    rail(k,[to(-47.67,-6.31),to(-47.67,6.31)],shop);
    const fork = f(-41.48,7.04,0);
    g.beam(f(-41.48,street,0),fork,1.014,m.fin,1.014,true);
    for (const s of signs) g.beam(fork,f(-41.48,deck,s*3.3),1.014,m.fin,1.014,true);
    for (let j=0;j<4;j++) {
      const sx = -48.644-j*.328;
      box(f,m.stone,[.337,.516-j*.14,17.6],[sx,street-.398-j*.07,0]);
    }
    garden(k,f);
    crossing(k,f);
    return k.group();
  },
};
