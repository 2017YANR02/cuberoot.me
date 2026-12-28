import * as THREE from 'three';
import { block, front, length, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Hiba Academy Shanghai (formerly Huili School), east of the clock tower.
// https://www.openstreetmap.org/way/863176774
// DLR Group photographs N31, N26, N21, N13 and N24 show, respectively,
// the stepped roofs, street pediments, north loggia, court and dusk lighting.
// https://www.dlrgroup.com/work/huili-international-school/
// The more recent school view shows the link to the south campus, the four
// upper windows facing the track and the northern service yard on the roof.
// https://oss.wellingtoncollege.cn/wellington/20260107/1767764510713_019224500158963442.jpg
// Floor heights, bay depths, parapet pitches, planting and lighting inferred.
const way = 863176774;
const first = 4.65, second = 9.30, third = 13.72;

export const bankP05: ShanghaiSite = {
  key: 'bankP05',
  ways: [way],
  build(lots, material) {
    const { g, finish, outline, group } = block('Hiba Academy Shanghai East Wing', [-2447,10130], lots, material);
    const [,se,sw,inner,elbow,nw,ne] = outline(way);
    const width = length(sw,se), depth = length(se,ne), band = length(sw,inner), west = length(inner,elbow);
    const centre = width - length(nw,ne) / 2, south = front(se,sw);
    // Origin at the SW survey corner, +X along Linyao Road.
    const site: Face = (x,y,z = 0) => south(x-width/2,y,z);
    const side = (x: number,z: number,dx: number,dz: number): Face =>
      (u,y,v = 0) => site(x + u*dx - v*dz,y,z + u*dz + v*dx);
    const back = side(width,-depth,-1,0), east = side(width,0,0,-1), court = side(west,-depth,0,1);
    const lip = 19.16, corner = width - 2.36, kink = 4.27;
    const m = {
      brick: new Members(g,exteriorFinish(finish('Red facing brick',0xa35743,.033,.827,.135),'brick')),
      stone: new Members(g,exteriorFinish(finish('Pale ashlar',0xe6d9c1,.068,.688,.121),'cladding')),
      zinc: new Members(g,finish('Blue zinc roof',0x47535b,.352,.423,.063)),
      iron: new Members(g,finish('Glazing bars and rails',0x29363c,.472,.369,.048)),
      dark: new Members(g,finish('Quiet rooms',0x233343,.139,.407,.052)),
      warm: new Members(g,finish('Amber room light',0xf2b16c,.046,.611,.704)),
      cool: new Members(g,finish('Pearl room light',0xd1e9f1,.051,.426,1.104)),
      glass: new Members(g,architecturalGlass(finish('Clear casements',0x7194a3,.181,.106,.004))),
      grass: new Members(g,finish('Planted courts',0x517348,.017,.84,.043)),
      deck: new Members(g,exteriorFinish(finish('Pavers and roof screed',0xb5ada3,.065,.734,.079),'promenade')),
    };
    const box = (mat: Members,f: Face,x: number,y: number,z: number,w: number,h: number,d: number) =>
      panel(g,f,[w,h,d],[x,y,z],mat.material);
    const slab = (mat: Members, points: Plan, base: number, h: number) => {
      g.extrude({points: points.map(([x,z]) => planPoint(site,x,z))},base,h,mat.material);
    };
    const sheet = (mat: Members, f: Face, l: number, r: number, lo: number, hi: number, v = 0) =>
      mat.quad(f(r,lo,v),f(r,hi,v),f(l,hi,v),f(l,lo,v),0,0,r-l,hi-lo);
    const vertical = (mat: Members,f: Face,u: number,lo: number,hi: number,v: number,w: number,d: number) => {
      const l=u-w/2, r=u+w/2;
      sheet(mat,f,l,r,lo,hi,v);
      mat.quad(f(l,lo,v),f(l,hi,v),f(l,hi,v-d),f(l,lo,v-d));
      mat.quad(f(r,lo,v-d),f(r,hi,v-d),f(r,hi,v),f(r,lo,v));
    };
    const stripe = (mat: Members, f: Face, u: number, y: number, v: number, w: number,h: number,d: number) => {
      const l=u-w/2,r=u+w/2,lo=y-h/2,hi=y+h/2;
      sheet(mat,f,l,r,lo,hi,v);
      mat.quad(f(l,hi,v-d),f(l,hi,v),f(r,hi,v),f(r,hi,v-d));
      mat.quad(f(l,lo,v),f(l,lo,v-d),f(r,lo,v-d),f(r,lo,v));
    };
    // A room consists of a deep reveal, separate rear plane, shades and
    // clear panes. Lintels project beyond the red-brick wall plane.
    function opening(f: Face, x: number, w: number, low: number, high: number, index: number,
      framed = false, door = false, tint?: Members) {
      const l = x-w/2, r = x+w/2, depth = door ? 1.11 : .724;
      const code = (index*17 + 5) % 23;
      const wall = tint ?? (code < 4 ? m.warm : code < 7 ? m.cool : m.dark);
      sheet(wall,f,l,r,low,high,-depth);
      m.zinc.quad(f(l,low,-depth),f(l,high,-depth),f(l,high,0),f(l,low,0));
      m.zinc.quad(f(r,low,0),f(r,high,0),f(r,high,-depth),f(r,low,-depth));
      m.stone.quad(f(l,low,-depth),f(l,low,0),f(r,low,0),f(r,low,-depth));
      m.zinc.quad(f(l,high,0),f(l,high,-depth),f(r,high,-depth),f(r,high,0));
      if (wall !== m.dark) {
        sheet(m.iron,f,l+.063,r-.097,low,low+(door ? .21 : .42),.055-depth);
        sheet(m.cool,f,l+.18,r-.18,high-.238,high-.155,.081-depth);
      } else if (code % 3 === 0) {
        sheet(m.zinc,f,l+.056,x+.071,high-.934,high,-.48);
      }
      const frame = framed ? .144 : .057, outside = framed ? .107 : -.033;
      const bar = framed ? m.stone : m.iron;
      for (const sign of [-1,1]) vertical(bar,f,x + sign * (w-frame)/2,low,high,outside,frame,outside+.239);
      stripe(m.stone,f,x,high+.134,.142,w+.35,.268,.242);
      if (!door) stripe(m.stone,f,x,low-.095,.12,w+.248,.19,.229);
      sheet(m.glass,f,l+frame,r-frame,low,high,-.203);
      stripe(m.iron,f,x,high-.528,-.113,w-.09,.068,.111);
      const panes = w>3 ? 3 : 2;
      for (let j=1; j<panes; j++) vertical(m.iron,f,l+j*w/panes,low,high,-.088,.071,.13);
      if (door) {
        for (const sign of [-1,1]) box(m.stone,f,x+sign*.126,low+1.16,-.065,.035,.626,.072);
      } else if (!framed) {
        sheet(m.iron,f,l+.043,r-.043,low,low+.392,-.157);
      }
    }

    // A pair of projecting brick piers carries each triangular gable.
    function pediment(f: Face, x: number, width: number) {
      const left=x-width/2,right=x+width/2,h=second+.031,ridge=h+1.11;
      for (const s of [-1,1]) {
        const a = f(x+s*width/2,h,.287), b = f(x,ridge,.287);
        m.stone.strut(a,b,.263,4,.372);
        m.brick.strut(f(x+s*(width/2-.184),.33,.108),f(x+s*(width/2-.184),h,.108),.5);
        box(m.stone,f,x+s*(width/2-.184),h-.093,.11,.628,.185,.61);
      }
      m.brick.triangle(f(left,h,.302),f(right,h,.302),f(x,ridge,.302));
      m.brick.triangle(f(right,h,-.66),f(left,h,-.66),f(x,ridge,-.66));
      m.zinc.quad(f(left,h,.302),f(x,ridge,.302),f(x,ridge,-.66),f(left,h,-.66));
      m.zinc.quad(f(x,ridge,.302),f(right,h,.302),f(right,h,-.66),f(x,ridge,-.66));
      stripe(m.brick,f,x,h-.067,.32,width-.43,.134,.42);
    }

    // Each course is made around openings instead of hiding a solid wall
    // behind the glass. Pass the opening widths and centres for each side.
    type Bay = [centre: number,width: number,door?: boolean,light?: Members];
    function course(f: Face, begin: number, end: number, floor: number, bays: Bay[], seed: number,
      trimmed = false, masonry = m.brick) {
      const base=[0,first,second][floor], top=[first,second,third][floor];
      let cursor=begin;
      for (const [i,[x,w,door,tint]] of bays.entries()) {
        const l=x-w/2, r=x+w/2;
        const low = base + (door ? .076 : trimmed ? .954 : .783), high=top-(trimmed ? .987 : .839);
        if (l > cursor) sheet(masonry,f,cursor,l,base,top);
        sheet(masonry,f,l,r,base,low);
        sheet(masonry,f,l,r,high,top);
        opening(f,x,w,low,high,seed+i,trimmed,door,tint);
        cursor=r;
      }
      if (cursor<end) sheet(masonry,f,cursor,end,base,top);
      stripe(m.stone,f,(begin+end)/2,top-.19,.128,end-begin,.278,.216);
      if (!floor) stripe(m.stone,f,(begin+end)/2,.205,.064,end-begin,.274,.223);
    }

    // The gate wall curves 2.4 m back from the Linyao Road building line.
    // Its western tip meets the east gate pier supplied by bankP03.
    const arc: Plan = [];
    const radius=(4.84**2+2.4**2)/4.8;
    for(let i=0;i<=12;i++) {
      const angle = (i/12-1)*Math.asin(4.84/radius);
      arc.push([5.2+radius*Math.sin(angle),radius*(Math.cos(angle)-1)]);
    }
    const lowPlan: Plan = [...arc,[lip,0],[lip,-band],[.36,-band]];
    const highPlan: Plan = [[lip,0],[corner,0],[corner,-kink],[width,-kink],
      [width,-depth],[west,-depth],[west,-band],[lip,-band]];
    for (const plan of [lowPlan,highPlan]) {
      slab(m.deck,plan,-.48,.48);
      slab(m.deck,plan,first-.217,.217);
    }
    slab(m.deck,highPlan,second-.226,.226);
    const innerArc = arc.map(([x,z]): [number,number]=>[x+.095,z-.41]);
    for (let i=1; i<arc.length; i++) {
      const [x,z]=arc[i-1], [u,v]=arc[i], [a,b]=innerArc[i-1], [c,d]=innerArc[i];
      m.brick.quad(site(x,0,z),site(u,0,v),site(u,5.43,v),site(x,5.43,z));
      m.brick.quad(site(c,0,d),site(a,0,b),site(a,5.43,b),site(c,5.43,d));
    }
    slab(m.stone,[...arc, ...innerArc.reverse()],5.43,.221);
    for (const y of [.58,4.49]) {
      m.stone.chain(arc.map(([x,z])=>site(x,y,z)),.177);
    }
    box(m.brick,site,.54,2.705,(-band-2.4)/2,.36,5.41,band-2.4);
    box(m.stone,site,.54,5.483,(-band-2.4)/2,.408,.178,band-2.4);
    box(m.grass,site,10.03,first+.041,-7.11,17.81,.082,8.64);
    box(m.stone,site,12.18,first+.434,-.11,lip-5.2,.188,.392);
    box(m.brick,site,12.18,first+.17,-.114,lip-5.2,.34,.35);
    course(site,5.2,lip,0,[[7.35,1.87],[10.31,1.87],[13.47,1.87],[16.75,2.08,true,m.cool]],11);

    const entry: Bay[] = [[21.78,2.48,true,m.dark],[28,2.56],[33.44,2.58],[38.26,2.64],
      [43.15,2.64],[48.25,3.42,true,m.cool],[53.36,2.31]];
    course(site,lip,corner,0,entry,9);
    // The southern campus owns the newer bridge across Linyao Road.
    // Leave its 5.4 m landing clear of glazing and pilasters.
    course(site,lip,corner,1,entry.filter(([x])=>x!==28).map(([x,w])=>[x,w,false,x===21.78?m.cool:undefined]),14);
    for (const x of [lip+.26,24.38,31.05,35.81,40.73,45.48,51.12,corner-.25]) {
      vertical(m.brick,site,x,0,second-.05,.261,.492,.328);
    }
    pediment(site,48.25,5.76);
    const doorHood = (f: Face,x: number,w: number) => {
      const h = first-.816;
      box(m.iron,f,x,h,.942,w,.189,2.024);
      box(m.warm,f,x,h-.103,1.792,w-.24,.036,.074);
      for (let i=0;i<3;i++) {
        const rise=.49-i*.141;
        box(m.deck,f,x,-.414+rise/2,.29+i*.52,w+.51,rise,.54);
      }
    };
    for (const [x,w] of [[16.75,2.64],[21.78,3.13],[48.25,4.59]]) doorHood(site,x,w);
    for (const level of [0,1]) {
      course(side(corner,0,0,-1),0,kink,level,[[2.12,2.13]],25+level);
      course(side(corner,-kink,1,0),0,width-corner,level,[],0);
      const row: Bay[]=[];
      for(let i=0;i<11;i++) {
        const x=kink+(depth-kink)*(i+.5)/11;
        row.push([x,i===7?3.4:2.59,level===0&&i===7]);
        if (level===0) vertical(m.brick,east,x-(depth-kink)/22+.204,.22,second-.09,.192,.445,.266);
      }
      course(east,kink,depth,level,row,32+level*19);
    }
    const gate = kink+(depth-kink)*7.5/11;
    pediment(east,gate,5.126);
    doorHood(east,gate,4.36);

    // Courtyard and its glazed, cantilevered rain canopy. A single-storey
    // ribbon facing the clock tower turns the corner into the east wing.
    const inward = side(west,-band,-1,0);
    const innerBays: Bay[] = Array.from({length:10},(_,j)=>[(west-.36)*(j+.5)/10,1.737,j===4||j===8]);
    box(m.deck,inward,(west-.36)/2,-.199,.757,west-.36,.518,1.615);
    course(inward,0,west-.36,0,innerBays,57);
    course(inward,0,west-lip,1,innerBays.slice(0,4).map(([x,w])=>[x,w]),82,true);
    course(side(lip,-band,0,1),0,band,1,[[2.17,1.53],[5.91,1.54],[9.62,1.54]],19,true);
    m.glass.quad(inward(0,4.24,0),inward(0,4.24,2.65),inward(west-.42,4.24,2.65),inward(west-.42,4.24,0));
    for(const d of [.051,1.31,2.64]) box(m.zinc,inward,(west-.42)/2,4.207,d,west-.42,.173,.115);
    for(let i=0;i<=15;i++) box(m.zinc,inward,(west-.54)*i/15,4.184,1.34,.089,.192,2.673);
    const courtSpan = depth-band;
    box(m.deck,court,courtSpan/2,-.184,-.738,courtSpan,.488,3.118);
    for (let i=0;i<7;i++) {
      const pitch=courtSpan/7,x=pitch*(i+.5);
      box(m.stone,court,i*pitch+.32,2.14,-1.14,.64,4.28,2.28);
      box(m.stone,court,x,4.397,-1.12,pitch,.506,2.49);
      const gallery=side(west+2.16,-depth,0,1);
      course(gallery,x-pitch/2,x+pitch/2,0,[[x,4.18,i===5]],i+11,false,m.stone);
    }
    const narrow = (n: number, span: number): Bay[] => Array.from({length:n},
      (_,i)=>[(i+.5)*span/n,1.42]);
    course(court,0,courtSpan,1,narrow(14,courtSpan),92,true);
    // Four central windows and two shoulders over the open service arcade.
    const northWidth = width-west;
    course(back,0,northWidth,1,[[1.65,1.39],[5.85,1.45],[9.16,1.45],[12.5,1.45],[15.86,1.45],[20.03,1.39]],8,true);
    box(m.stone,back,northWidth/2,4.23,-1.68,northWidth,.84,3.51);
    const posts=[.48,4.13,10.97,17.86,northWidth-.48];
    for (const x of posts) box(m.stone,back,x,1.931,-1.72,.94,3.862,3.44);
    for (let j=0;j<posts.length-1;j++) {
      const l=posts[j]+.46,r=posts[j+1]-.46;
      sheet(j===1||j===2?m.dark:m.deck,back,l,r,0,3.97,-3.37);
      if (j===1 || j===2) {
        for (let k=0;k<5;k++) stripe(m.zinc,back,(l+r)/2,2.19+k*.313,-3.316,r-l,.065,.107);
        box(j===1?m.cool:m.warm,back,(l+r)/2,3.77,-.9,r-l-.596,.098,.227);
      }
    }

    // The first-floor enclosed connector crosses the courtyard, joining
    // the main block at the measured east wall of OSM way 863176775.
    const join = 18.824, linkSpan = west-join+.15, mid = join+linkSpan/2;
    box(m.stone,site,mid,first-.181,-44.12,linkSpan,.362,4.18);
    box(m.deck,site,mid,second-.342,-44.12,linkSpan,.341,4.09);
    for (const sign of [-1,1]) {
      const f=side(mid,-44.12+sign*2,sign,0);
      box(m.brick,f,0,first+.398,-.11,linkSpan,.796,.22);
      box(m.brick,f,0,second-.806,-.12,linkSpan,.989,.242);
      stripe(m.stone,f,0,first+.815,.058,linkSpan,.175,.298);
      stripe(m.stone,f,0,second-.189,.068,linkSpan,.298,.266);
      for (let i=0;i<5;i++) {
        const u=linkSpan*((i+.5)/5-.5),w=linkSpan/5;
        sheet(i===3?m.warm:m.dark,f,u-w/2,u+w/2,first+.891,second-1.277,-.48);
        sheet(m.glass,f,u-w/2,u+w/2,first+.891,second-1.277,-.131);
        vertical(m.stone,f,u-w/2+.089,first+.822,second-1.287,.026,.178,.61);
        vertical(m.iron,f,u,first+.879,second-1.276,-.049,.066,.097);
      }
    }

    // A low standing-seam zinc apron wraps the garden. At the rear
    // the taller enclosure is a louvred screen over a separate third floor.
    m.zinc.material.side = THREE.DoubleSide;
    const left=centre-7.18,right=centre+7.18,terrace=-33.68;
    function apron(ring: Plan, base: number, h: number, inset: number, grille: boolean) {
      const top = ring.map(([x,z],i) => {
        const [ax,az]=ring[(i+ring.length-1)%ring.length], [bx,bz]=ring[(i+1)%ring.length];
        return site(x+inset*Math.sign(bz-az),base+h,z-inset*Math.sign(bx-ax));
      });
      ring.forEach(([x,z],i)=>{
        const j=(i+1)%ring.length, [bx,bz]=ring[j];
        // The north gable wall breaks the lower roof. Stop its returns
        // at either side of the four rear windows.
        const segments = !grille && z===-depth && bz===-depth
          ? [[0,(x-right)/(x-bx)],[(x-left)/(x-bx),1]] : [[0,1]];
        const a=top[i], b=top[j];
        const low = (t:number) => site(x+(bx-x)*t,base,z+(bz-z)*t);
        const high = (t:number): ReturnType<Face> => [a[0]+(b[0]-a[0])*t,base+h,a[2]+(b[2]-a[2])*t];
        for (const [start,end] of segments) {
          m.zinc.quad(low(start),low(end),high(end),high(start));
          const n=Math.ceil(length(ring[i],ring[j])*(end-start)/(grille?1.29:.73));
          for(let k=0;k<n;k++) {
            const t=start+(end-start)*k/n;
            m.iron.strut(low(t),high(t),grille ? .087 : .048);
          }
          m.zinc.strut(high(start),high(end),.098);
        }
      });
    }
    apron(highPlan,second,1.706,.558,false);
    box(m.grass,site,centre,second+.042,-24.65,width-west-2.71,.084,15.61);
    box(m.brick,site,centre,second+.102,-24.65,width-west-3.1,.066,15.04);
    box(m.grass,site,centre,second+.143,-24.65,width-west-7.12,.092,10.27);
    box(m.grass,site,centre,second+.103,-8.17,16.3,.206,9.8);
    for (const sign of [-1,1]) {
      box(m.grass,site,centre+sign*9.34,second+.296,-36.183,1.614,.592,43.18);
      for (let i=0;i<6;i++) box(m.stone,site,centre+sign*8.916,second+.268,-17.83-2.74*i,.61,.536,1.4);
    }
    for(let i=0;i<3;i++) for(let j=0;j<2;j++) {
      const x=23.34+4.23*i,z=-3.184-j*5.056;
      box(m.brick,site,x,second+.218,z,3.49,.436,3.952);
      box(m.grass,site,x,second+.461,z,3.17,.134,3.595);
      for(let k=0;k<4;k++) {
        const bush = new THREE.IcosahedronGeometry(1).scale(.534,.23+.142*((j+i+k)%3),.62);
        g.add(bush,m.grass.material,site(x+(k%2-.5)*1.58,second+.56,z+(k<2?-.87:.87)));
      }
    }
    const upper: Plan = [[left,terrace],[right,terrace],[right,-depth],[left,-depth]];
    slab(m.deck,upper,third-.23,.23);
    course(side(right,-depth,-1,0),0,right-left,2,narrow(4,right-left),231,true);
    course(side(left,-depth,0,1),0,depth+terrace,2,narrow(7,depth+terrace),53,true);
    course(side(right,terrace,0,-1),0,depth+terrace,2,narrow(8,depth+terrace),67,true);
    const lawn=side(centre,terrace,1,0);
    course(lawn,-7.18,7.18,2,[[-4.32,2.44,true,m.cool],[-1.45,2.44,true,m.cool],
      [1.45,2.44,true,m.cool],[4.32,2.44,true,m.warm]],94);
    apron(upper,third,3.14,.735,true);
    box(m.brick,site,centre,third+1.326,-47.32,8.71,2.652,7.92);
    box(m.stone,site,centre,third+2.736,-47.32,8.93,.168,8.11);
    for(const z of [-54.64,-39.62]) {
      for(let i=0;i<6;i++) {
        const x=centre+(i-2.5)*1.624;
        box(m.deck,site,x,third+.737,z,1.394,1.474,1.61);
        g.add(new THREE.CylinderGeometry(.529,.529,.089,10),m.iron.material,site(x,third+1.518,z));
      }
      box(m.zinc,site,centre,third+.293,z+1.09,10.15,.351,.418);
    }

    // The iron fence bends around the Wenteng Road corner in N26. Keep
    // the two entrance breaks, and leave the main gate to the west free.
    function fence(path: Plan) {
      const post = (x:number,z:number) => {
        box(m.brick,site,x,1.108,z,.305,1.39,.304);
        box(m.stone,site,x,1.842,z,.391,.098,.391);
      };
      post(...path[0]);
      for (let i=1;i<path.length;i++) {
        const [x,z]=path[i-1], [u,v]=path[i];
        const w=length(path[i-1],path[i]), f=side(x,z,(u-x)/w,(v-z)/w);
        const panels=Math.ceil(w/5.3), bars=Math.ceil(w/.342);
        box(m.stone,f,w/2,.036,0,w+.038,.932,.312);
        box(m.grass,f,w/2,.172,-.517,w+.02,1.087,.684);
        for(const h of [.558,1.618]) box(m.iron,f,w/2,h,0,w,.082,.078);
        for(let j=1;j<bars;j++) {
          const a=j*w/bars;
          m.iron.strut(f(a,.575),f(a,1.632),.042);
        }
        for(let j=1;j<=panels;j++) post(x+(u-x)*j/panels,z+(v-z)*j/panels);
      }
    }
    fence([[5.18,3.42],[45.85,3.42]]);
    const bend: Plan = [[50.81,3.42]];
    for (let i=0;i<=6;i++) {
      const a=i*Math.PI/12;
      bend.push([54.18+7.73*Math.sin(a),-4.31+7.73*Math.cos(a)]);
    }
    fence([...bend,[61.91,-gate+2.83]]);
    fence([[61.91,-gate-2.83],[61.91,-depth+1.6]]);
    slab(m.deck,[[5.18,3.42],...bend,[61.91,-depth+1.6],[width-.055,-depth+1.6],
      [width-.055,-kink-.052],[corner-.045,-kink-.052],[corner-.045,-.067],[5.18,-.067]],-.47,.187);
    for(const [f,x] of [[site,48.25],[east,gate]] as const) {
      for(const sign of [-1,1]) {
        const u=x+sign*2.084;
        box(m.iron,f,u,2.831,.208,.24,.497,.329);
        box(m.warm,f,u,2.846,.373,.185,.287,.089);
      }
    }
    // Small pools of warm light on the garden terrace, distinct from
    // the cool light of the four doors visible in the night photograph.
    for(const [x,z,y] of [[22.35,-9.84,second],[52.91,-14.43,second],
      [centre-8.63,-32.66,second],[centre+8.63,-32.66,second],[9.29,-6.72,first]]) {
      m.iron.strut(site(x,y,z),site(x,y+2.68,z),.071);
      box(m.warm,site,x,y+2.63,z,.249,.244,.249);
      box(m.iron,site,x,y+2.774,z,.33,.046,.33);
    }
    for(const mat of Object.values(m)) mat.flush();
    return group();
  },
};
