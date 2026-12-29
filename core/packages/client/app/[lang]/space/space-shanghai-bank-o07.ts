import { Mesh, PlaneGeometry, type Material } from 'three';
import { block, front, length, onFace, panel, sides, wall, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Qiantan 07-02, A-2 cultural tower. The stamped 2024 plan shows 7 floors,
// 48.45 m fire height and a 59.95 m envelope, not seven residential pitches.
// https://www.pudong.gov.cn/zwgk/14523.gkml_ywl_gsxx_sjfags/2024/150/327367/efcf0b04f3fc482ca75315add878fc8e.pdf
// https://www.openstreetmap.org/way/1332570995
// A2 plan, off-centre eastern core, a deep bowed screen and open roof truss:
// https://www.fanghuitong.net/loupan/1423.html
// https://www.quanhuaoffice.com/images/pdq/qiantanshang01.jpg
// The arc, intermediate floor heights, lower gallery and lighting are visual
// estimates. The adjoining two-storey east building has a separate OSM way.
export const bankO07: ShanghaiSite = {
  key: 'bankO07',
  ways: [1332570995],
  build(lots, material) {
    const { g, finish, outline, group } = block('Qiantan Shang A2', [-2613.8,10180.4], lots, material);
    const [sw,se,,,nw] = outline(1332570995);
    const X = length(sw,se)/2, Z = length(sw,nw)/2;
    const yaw = Math.atan2(sw[1]-se[1],se[0]-sw[0]);
    const grade = -.35, deck = 6.7, roof = grade+48.45, crest = grade+59.95;
    const levels = [grade+.14,deck,13.15,19.85,26.55,33.25,40,roof];
    const blue = curtain(finish('Recessed blue vision panels',0x486988,.23,.19), 'laminate');
    const glass = architecturalGlass(finish('Outer skin and lobby glazing',0x88a8bf,.21,.15));
    const iron = finish('Graphite shadow joints',0x233243,.42,.33,.055);
    const aluminium = exteriorFinish(finish('Silver projecting blades',0xc0ccd3,.49,.26,.155),'aluminium');
    const grilles = exteriorFinish(finish('Services screen',0x566575,.44,.45,.07),'louvre');
    const stone = exteriorFinish(finish('Pale forecourt granite',0xa8a9a8,.06,.66,.09),'court');
    const timber = exteriorFinish(finish('Lobby oak lining',0x946546,.07,.52,.19),'timber');
    const leaf = bedding(finish('Planted deck',0x506d41,.03,.81,.065));
    const warm = finish('Warm recessed lighting',0xffcd8c,.035,.28,1.42);
    const cool = finish('Cool linear lighting',0xddecff,.035,.28,1.04);
    const blades = new Members(g,aluminium), bars = new Members(g,iron);

    const rect = (west: number, east: number, north: number, south: number): Plan =>
      [[west,north],[east,north],[east,south],[west,south]];
    const skin = (f: Face, m: Material, u: number, bottom: number, out: number,
      w: number, h: number, bays = 1, row = 0, offset = 0) => {
      const geo = new PlaneGeometry(w,h).translate(u,bottom+h/2,out);
      if (m === blue) {
        const uv = geo.getAttribute('uv');
        for (let i=0; i<uv.count; i++) uv.setXY(i,offset+uv.getX(i)*bays,row+uv.getY(i));
      }
      onFace(g,f,geo,m);
    };

    // Register the south-west corner exactly with the bridge to B-4.
    // Its deck is 6.05 m world Y, bottom 5.65 m and top 12.30 m. The
    // bridge owner supplies the span. Here the 8 m opening stays clear.
    const west = -X-5.35, north = -Z+1.32;
    const lobby: Plan = [
      [west+3.68,north], [X-.67,north], [X-.67,Z], [west,Z],
    ];
    const landing: Plan = [
      lobby[0],lobby[1],lobby[2],[-X+4,Z],[-X+4,Z-.2],[-X-4,Z-.2],[-X-4,Z],lobby[3],
    ];
    g.extrude({points:rect(west-.72,X,-Z-3.32,Z+.39)},grade-.07,.21,stone);
    g.extrude({points:landing},deck-.4,.4,iron);
    g.extrude({points:lobby},levels[2]-.19,.19,aluminium);
    g.box([10.5,12.95,23.5],[7.62,6.24,-1.8],timber);
    g.box([6.5,5.45,7.7],[-X-.04,deck+2.73,Z-6.9],timber);
    for (const sign of [-1,1]) {
      g.box([.22,6.28,3.8],[-X+sign*4.12,deck+3.14,Z-1.9],aluminium);
      g.box([.1,.11,3.81],[-X+sign*3.62,12.89,Z-1.95],warm);
    }
    for (const x of [-12,-5,2,9]) {
      for (const z of [-19,18]) g.beam([x,levels[0],z],[x,deck-.35,z],.73,stone,.73,true);
      g.box([.23,.1,36.2],[x,deck-.445,0],warm);
      g.box([.14,.08,32],[x,12.925,-2],cool);
    }
    sides(lobby,(a,b,side,w) => {
      const f = front(a,b);
      const strip = (left: number,right: number,level: number) => {
        const y = levels[level], h = levels[level+1]-y-(level===0 ? .4 : .19);
        const n = Math.max(1,Math.round((right-left)/1.66));
        skin(f,glass,(left+right)/2,y,0,right-left,h);
        for (let i=0; i<=n; i++) {
          const u = left+(right-left)*i/n;
          panel(g,f,[.086,h,.206],[u,y+h/2,-.023],iron);
          if (level && side===3) panel(g,f,[.235,h,.51],[u,y+h/2,.29],aluminium);
        }
        panel(g,f,[right-left,.098,.13],[(left+right)/2,y+h*.68,.032],iron);
        if (side===3 && level) {
          skin(f,blue,(left+right)/2,y,-1.04,right-left,h,n,1,11);
        }
      };
      for (const level of [0,1]) {
        const start = -w/2, end = w/2;
        if (side===2 && level===1) {
          strip(start,start+1.35,level);
          strip(start+9.35,end,level);
        } else if (side===0 && !level) {
          // The main doors in the planning drawing face the north court.
          strip(start,-10,level);
          strip(-.4,end,level);
          for (const u of [-10,-5.2,-.4]) {
            panel(g,f,[.26,6.51,1.8],[u,3.045,-.8],aluminium);
          }
          for (const u of [-7.6,-2.8]) {
            skin(f,glass,u,levels[0],-1.46,4.56,6.51);
            panel(g,f,[.103,3.78,.12],[u,1.68,-1.38],iron);
            panel(g,f,[4.56,.17,.13],[u,3.58,-1.37],iron);
            for (const sign of [-1,1]) panel(g,f,[.074,1.36,.15],[u+sign*.26,1.42,-1.27],aluminium);
          }
          panel(g,f,[11.6,.31,3.2],[-5.2,4.31,1.41],aluminium);
          panel(g,f,[10.9,.068,.21],[-5.2,4.124,2.59],warm);
        } else strip(start,end,level);
      }
    });
    // The small lowered west garden continues up to the skybridge landing.
    for (let i=0; i<6; i++) {
      const z = -16+i*6.32;
      const x = west+3.68*(Z-z)/(Z-north)+.64;
      g.box([1.02,.43,5.62],[x,levels[2]+.215,z],leaf);
    }

    // Each high storey has a separate bay grid on the inner glazing. The
    // continuous outer pane, slab returns, recessed soffit lights and fins
    // remain distinct when seen obliquely from the opposite riverbank.
    const notch = 4.35;
    const elevation = (a: Point,b: Point,first: number,last: number,
      bays: number,side: number) => {
      const f = front(a,b), w = length(a,b), pitch = w/bays;
      const bottom = levels[first], h = levels[last]-bottom;
      for (let j=first; j<last; j++) {
        const base = levels[j], rise = levels[j+1]-base;
        const sill = base+.21, head = base+rise-.49;
        skin(f,blue,0,sill,-1.83,w-3.54,head-sill,bays-2,j,side*33+2);
        skin(f,glass,0,sill,0,w,head-sill);
        panel(g,f,[w,.39,.84],[0,base-.004,-.285],iron);
        panel(g,f,[w,.146,.216],[0,head+.071,.026],aluminium);
        panel(g,f,[w,.102,.142],[0,head-1.08,.013],iron);
        panel(g,f,[w,.109,.19],[0,sill+.06,.011],iron);
        for (let i=0; i<bays; i+=3) {
          const u = (i+1.5)*pitch-w/2;
          if (i+3>bays) break;
          const phase = (i*7+side*5+j*11)%17;
          if (phase>=12) continue;
          const tone = phase<5 ? warm : cool;
          panel(g,f,[pitch*2.19,.153,.43],[u,head-.079,-.86],tone);
          if (phase<8) {
            // A luminous blind behind the glass preserves the occupied
            // floor pattern after the fine shader grid becomes subpixel.
            skin(f,tone,u-pitch*.24,head-.89,-1.77,pitch*1.62,.59);
            panel(g,f,[.11,head-sill,1.65],[u-pitch*1.4,(head+sill)/2,-.959],grilles);
          }
        }
      }
      for (let i=0; i<=bays; i++) {
        const u = (i/bays-.5)*w;
        const strong = side===3 || side===0 || i%3===0;
        const reach = strong ? .59 : .29;
        const fin = (members: Members, out: number, width: number, depth: number) =>
          members.strut(f(u,bottom,out),f(u,bottom+h,out),side%2 ? width : depth,4,side%2 ? depth : width);
        fin(bars,reach/2-.054,.107,reach+.11);
        fin(blades,reach,strong ? .207 : .112,.087);
        if (i%4===0 && side!==1) {
          panel(g,f,[.052,h-.31,.036],[u,bottom+h/2,reach+.047],cool);
        }
      }
    };
    const lower = rect(-X,X,-Z,Z), upper = rect(-X+notch,X,-Z,Z);
    for (let j=2; j<levels.length; j++) {
      const points = j<=5 ? lower : upper;
      g.extrude({points},levels[j]-.49,.7,iron);
    }
    for (const tall of [false,true]) {
      sides(tall ? upper : lower,(a,b,i) => {
        elevation(a,b,tall ? 5 : 2,tall ? 7 : 5,i%2 ? 28 : tall ? 17 : 20,i);
      });
    }

    // West upper wall bows in at the centre, exposing the dark reveal at
    // each end. The short silver wing stops below the taller east screen.
    const wing: Plan = [], foot = levels[5]+.45, high = crest-4.06;
    for (let i=0; i<=28; i++) {
      const t = i/28, z = (Z-.29)*(1-2*t);
      const x = -X-.08+2.95*4*t*(1-t);
      wing.push([x,z]);
      g.box([.36,high-foot,.172],[x,(high+foot)/2,z],aluminium);
      if (i%4===0) {
        for (const y of [foot+.31,levels[6]+.06,roof+.17,high-.19]) {
          g.beam([x,y,z],[-X+notch+.11,y,z],.174,iron);
        }
      }
    }
    wall(g,wing,foot,high,glass,wing,false);
    for (let i=1; i<wing.length; i++) {
      const [x,z] = wing[i-1], [u,v] = wing[i];
      for (const y of [foot,high-.132]) g.beam([x,y,z],[u,y,v],.196,aluminium);
      g.beam([x-.11,high-.042,z],[u-.11,high-.042,v],.079,cool);
    }

    // Tall open mechanical crown. The outer skin keeps the clear end
    // bays seen in the street photograph. Structural ties are behind it.
    const rim = crest-.132;
    sides(upper,(a,b,i,w) => {
      const f = front(a,b), bays = i%2 ? 28 : 17;
      const h = rim-roof;
      skin(f,glass,0,roof+.16,0,w,h-.16);
      for (const y of [roof+.42,roof+5.06,rim-.19]) panel(g,f,[w,.24,.35],[0,y,-.1],iron);
      panel(g,f,[w,.17,.46],[0,rim,-.064],aluminium);
      panel(g,f,[w,.078,.113],[0,rim+.093,.126],cool);
      for (let k=0; k<bays; k++) {
        const u = w*(k/bays-.5);
        panel(g,f,[.115,h,.242],[u,roof+h/2,.013],aluminium);
        if (k%4!==0) continue;
        panel(g,f,[.28,h,.34],[u,roof+h/2,-.62],iron);
        const step = Math.min(4,bays-k)*w/bays;
        blades.strut(f(u,roof+.33,-.62),f(u+step,roof+5.09,-.62),.168);
        blades.strut(f(u+step,roof+5.09,-.62),f(u,rim-.39,-.62),.168);
        panel(g,f,[.27,.26,2.18],[u,rim-.4,-1.09],iron);
        if (k%8===0) panel(g,f,[step,.16,.19],[u+step/2,roof+5.195,-.286],cool);
      }
    });
    g.box([12.4,7.8,21.6],[5.45,roof+3.96,-2.1],grilles);
    g.box([12.74,.26,21.84],[5.45,roof+7.96,-2.1],aluminium);
    for (const z of [-10.5,-3.1,4.3]) {
      g.box([5.2,3.28,6],[-5.45,roof+1.68,z],grilles);
      for (let i=0; i<8; i++) g.box([4.94,.12,.19],[-5.45,roof+3.37,z-2.6+i*.73],aluminium);
    }
    for (const z of [-17.1,14.4,18.5]) {
      for (const x of [-6.32,-1.42,3.48,8.38]) {
        g.box([4.28,1.79,3.24],[x,roof+1.08,z],stone);
        g.box([3.82,.22,2.73],[x,roof+1.973,z],grilles);
      }
    }
    blades.flush();
    bars.flush();
    // Worker batches carry baked vertex buffers and the site translation.
    // Anchor to the surveyed south edge rather than its five-point mean.
    const result = group(), s = Math.sin(yaw), c = Math.cos(yaw);
    for (const m of result.children) if (m instanceof Mesh) {
      m.geometry.rotateY(yaw).translate(sw[0]+X*c-Z*s,0,sw[1]-X*s-Z*c);
    }
    return result;
  },
};
