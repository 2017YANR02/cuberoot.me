import { BufferGeometry, Float32BufferAttribute, type Material, type Mesh } from 'three';
import { between, block, front, length, localFace, wall, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Hong Kong Beautiful Garden, east tower on Yuezhou Road. Polygon 1193997109
// names the estate. Its east apartment tower has 31 floors and is 93 m high.
// https://www.openstreetmap.org/way/611106095
// https://www.openstreetmap.org/way/1193997109
// Same-estate elevations, stepped balcony stacks, blue belts and white caps:
// https://imgs.soufunimg.com/house/2011_04/27/sh/1303889369251_000.jpg
// https://imgs.soufunimg.com/house/2011_04/27/sh/1303889373403_000.jpg
// https://imgs.soufunimg.com/house/2011_04/27/sh/1303889376192_000.jpg
// Height and the ground plan are mapped. The split crown, enclosure depths,
// lobby, service windows and occupied apartment lights are photo estimates.
const building = 611106095;
const signs = [-1, 1] as const;
const floor = (i: number) => i === 0 ? .12 : 3.81 + (i - 1) * 2.892;
const shoulder = 28;
const crown = 31;
const level = floor(crown);

export const bankL06: ShanghaiSite = {
  key: 'bankL06', ways: [building],
  build(lots, material) {
    const source = lots.get('way/' + building)!.points;
    const anchor = between(source[5], source[6], .5);
    const yaw = Math.atan2(source[5][1] - source[6][1], source[6][0] - source[5][0]);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const { g, outline, group, finish } = block('Hong Kong Beautiful Garden Yuezhou tower', anchor, lots, material);
    const base = outline(building);
    // The city extract clips the north end at latitude 31.26. Replace its
    // two clipping vertices with the four omitted nodes from the same way.
    if (base.length === 12 && Math.abs(base[9][1] + anchor[1] + 734.7) < .1) {
      const north: Plan = [[-498.52,-738.86],[-495.44,-740.86],[-499.22,-748.42],[-525.47,-736.68]];
      base.splice(9, 2, ...north.map(([x,z]): Point => [x-anchor[0], z-anchor[1]]));
    }
    if (base.length !== 14) throw Error('Yuezhou tower requires the complete fourteen-corner footprint');
    const p = base.map(([x,z]): Point => [x*c-z*s, x*s+z*c]);
    const terra = finish('terracotta tile', 0xbb7768, .029, .79, .031);
    const rose = finish('rose tile', 0xd7a99c, .026, .782, .034);
    const slate = finish('blue grey courses', 0x526e79, .075, .667, .027);
    const ivory = finish('upper ivory piers', 0xe8dccb, .038, .702, .051);
    const trim = finish('bright balcony edges', 0xf2eadb, .146, .511, .076);
    const dark = finish('recesses and rails', 0x292f38, .235, .638, .016);
    const green = finish('green tinted glass', 0x476a71, .398, .241, .044);
    const sky = finish('balcony reflections', 0x74959a, .354, .213, .062);
    const cool = finish('lit cool rooms', 0x8b9999, .187, .289, .424);
    const warm = finish('lit warm rooms', 0x987960, .159, .325, .843);
    const tone = (i: number) => i < 5 ? terra : i < 8 ? slate : i < 23 ? rose : i < 26 ? slate : ivory;
    function light(storey: number, bay: number) {
      // A single choice per room, including its oblique return glazing.
      const f = Math.sin(storey*13.637 + bay*37.183) * 7849.114;
      const t = f - Math.floor(f);
      return t < .205 ? warm : t < .307 ? cool : t < .516 ? sky : t < .873 ? green : dark;
    }
    const strip = new Map<Material,number[]>();
    function quad(m: Material, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
      let batch = strip.get(m);
      if (!batch) strip.set(m, batch = []);
      batch.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    const panel = (f: Face, u: number, y: number, z: number, w: number, h: number, m: Material) => {
      const l=u-w/2, r=u+w/2, b=y-h/2, t=y+h/2;
      quad(m, f(l,b,z), f(r,b,z), f(r,t,z), f(l,t,z));
    };
    const blockAt = (x: number, y: number, z: number, w: number, h: number, d: number, m: Material) =>
      g.box([w,h,d],[x,y,z],m);
    const prism = (ring: Plan, b: number, t: number, m: Material) => g.extrude({points:ring},b,t-b,m);
    const edge = (i: number) => front(p[(i+1)%p.length],p[i]);
    const span = (i: number) => length(p[i],p[(i+1)%p.length]);
    const width = span(5)/2;
    const facade = localFace(0,-1.382,0);
    const slot = .638;
    const frontRun: Plan = [[-width,-1.382],[-slot,-1.382],[-slot,-3.12],
      [slot,-3.12],[slot,-1.382],[width,-1.382]];
    const shaft: Plan = [...p.slice(0,5), ...frontRun, ...p.slice(7)];
    const head: Plan = [[-8.694,-21.203],p[4],...frontRun,p[7],[7.283,-21.203]];
    prism(p,-.482,.243,terra);
    // Continuous tiers on all elevations keep the two horizontal belts
    // aligned around the staggered T-shaped plan, even in long views.
    const outside = shaft.slice().reverse();
    for (const [lo,hi] of [[0,5],[5,8],[8,23],[23,26],[26,shoulder]])
      wall(g, outside, floor(lo), floor(hi), tone(lo));
    prism(head,floor(shoulder),level+.151,ivory);
    // Overhanging courses follow the plan at a constant mitred distance.
    function offset(plan: Plan, projection: number): Plan {
      const normal = (i: number): Point => {
        const a = plan[i], b = plan[(i+1)%plan.length], w = length(a,b);
        return [(a[1]-b[1])/w,(b[0]-a[0])/w];
      };
      return plan.map(([x,z],i) => {
        const a=normal((i+plan.length-1)%plan.length), b=normal(i);
        const d=projection/(1+a[0]*b[0]+a[1]*b[1]);
        return [x+d*(a[0]+b[0]),z+d*(a[1]+b[1])];
      });
    }
    for (const i of [5,8,23,26]) {
      prism(offset(shaft,.145),floor(i)-.126,floor(i)+.097,trim);
    }
    prism(offset(shaft,.272),floor(shoulder)-.214,floor(shoulder)+.091,trim);
    prism(offset(head,.264),level+.075,level+.362,trim);
    // The projecting bay continues around five faces. A deep recessed
    // glass band, sloping sill and pale projecting lip meet at every bend.
    function stack(f: Face, x: number, w: number, projection: number, last: number, id: number) {
      const section = (inset: number): Plan => {
        const a=w/2-inset*.43, b=projection-inset;
        const cut=w*.172, corner=.539;
        return [[x-a,-.032],[x-a,b-corner],[x-a+cut,b],
          [x+a-cut,b],[x+a,b-corner],[x+a,-.032]];
      };
      const lip=section(0), apron=section(.094), pane=section(.181), deep=section(.779);
      const pt = (p: Point,y: number) => f(p[0],y,p[1]);
      function fold(a: Plan, b: Plan, lo: number, hi: number, m: Material) {
        for (let i=0;i<5;i++)
          quad(m,pt(a[i],lo),pt(a[i+1],lo),pt(b[i+1],hi),pt(b[i],hi));
      }
      for (let i=1;i<last;i++) {
        const y=floor(i), top=floor(i+1), open=(i*7+id*13)%17<2;
        const glass=open ? deep : pane;
        const spandrel = (i + id*3)%7 === 1 ? slate : tone(i);
        fold(apron,apron,y-.081,y+.881,spandrel);
        fold(apron,lip,y+.881,y+.948,trim);
        fold(lip,lip,y+.948,y+1.134,trim);
        fold(lip,glass,y+1.134,y+1.168,ivory);
        fold(glass,glass,y+1.168,top-.187,open ? dark : light(i,id));
        fold(glass,apron,top-.187,top-.081,dark);
        const z = glass[2][1], h=top-y-1.315;
        const mullion = i%3===id%3 ? ivory : dark;
        for (const side of signs) {
          panel(f,x+side*w*.164,(y+top+.981)/2,z+.026,.066,h,mullion);
        }
        if (open) {
          fold(pane,pane,y+1.199,y+1.293,dark);
          for (const side of signs)
            panel(f,x+side*w*.167,y+1.212,pane[2][1]+.016,.061,.23,dark);
        }
      }
      const lastY = floor(last);
      fold(apron,lip,lastY-.081,lastY+.034,trim);
      fold(lip,lip,lastY+.034,lastY+.282,trim);
      // The horizontal caps close each folded stack above the entrance
      // and below the free-standing rooftop shade.
      for (const [path,y,down] of [[apron,floor(1)-.081,true],[lip,lastY+.282,false]] as const) {
        const end = path[5];
        const a=pt(path[0],y), b=pt(path[1],y), c=pt(path[2],y), d=pt(path[3],y), e=pt(path[4],y), h=pt(end,y);
        if (down) {quad(dark,d,c,b,a); quad(dark,h,e,d,a);}
        else {quad(trim,a,b,c,d); quad(trim,a,d,e,h);}
      }
    }
    for (const side of signs) stack(facade,side*2.833,4.269,2.097,crown,side<0 ? 3 : 4);
    stack(edge(3),-.853,4.074,1.594,shoulder,5);
    stack(edge(7),.848,3.997,1.588,shoulder,6);

    // Deep shadow and floor bridges separate the twin balcony stacks.
    blockAt(0,level/2,-3.091,1.295,level-.384,.084,dark);
    for (let i=1;i<crown;i++) {
      const y=floor(i);
      blockAt(0,y+1.192,-3.066,.54,1.381,.102,i%5===2 ? cool : green);
      blockAt(0,y+.108,-2.381,1.34,.194,1.577,slate);
    }

    // Window returns are folded into the wall. The south rooms beside the
    // balconies have wide flush lights, with smaller corner bays facing
    // Yuezhou Road and the inside court.
    function windows(f: Face, u: number, w: number, last: number, id: number, out = .092) {
      const l=u-w/2, r=u+w/2;
      for (let i=1;i<last;i++) {
        const y=floor(i), a=y+.853, b=y+2.452, m=light(i,id);
        const ll=f(l,a,out), lr=f(r,a,out), ur=f(r,b,out), ul=f(l,b,out);
        quad(m,ll,lr,ur,ul);
        quad(out>.2 ? m : dark,f(l,a,-.017),ll,ul,f(l,b,-.017));
        quad(out>.2 ? m : dark,lr,f(r,a,-.017),f(r,b,-.017),ur);
        const z=out+.092;
        quad(out>.2 ? trim : slate, f(l-.067,a-.142,z),f(r+.067,a-.142,z),
          f(r+.067,a+.032,-.012),f(l-.067,a+.032,-.012));
        if (out>.2) {
          quad(trim,ul,ur,f(r,b+.106,-.027),f(l,b+.106,-.027));
          quad(ivory,f(l-.067,a-.142,z),f(l-.067,a-.173,-.022),
            f(r+.067,a-.173,-.022),f(r+.067,a-.142,z));
        }
        if (w>2.41) {
          const x=u+.131;
          quad(dark,f(x-.033,a-.124,out+.028),f(x+.033,a-.124,out+.028),
            f(x+.033,b,out+.028),f(x-.033,b,out+.028));
        }
      }
    }
    for (const side of signs) {
      windows(facade,side*6.568,2.725,crown,side<0 ? 17 : 18);
      const f=side<0 ? front(frontRun[0],p[4]) : front(p[7],frontRun[5]);
      windows(f,-side*1.566,2.414,crown,side<0 ? 20 : 21,.406);
      windows(f,side*1.216,1.364,crown,side<0 ? 22 : 23);
    }
    windows(edge(3),2.283,1.831,shoulder,25);
    windows(edge(7),-2.194,1.688,shoulder,26);
    for (const [i,n] of [[0,2],[1,1],[2,3],[8,3],[9,1],[10,2],[11,8],[13,2]]) {
      const f=edge(i), unit=span(i)/n;
      for (let j=0;j<n;j++) {
        const x=(j-(n-1)/2)*unit;
        const flank=(i===2 || i===8);
        const w=flank && j===1 ? 1.045 : Math.min(2.262,unit*.606);
        const projecting=flank && j!==1 || i===1 || i===11 && (j===0 || j===7);
        windows(f,x,w,shoulder,i*11+j+33,projecting ? .416 : .094);
      }
    }
    for (const [a,b] of [[head[0],head[1]],[head[head.length-2],head[head.length-1]],
      [head[head.length-1],head[0]]]) {
      const f=front(b,a), w=length(a,b);
      for (const sign of signs) for(let i=shoulder;i<crown;i++) {
        const x=sign*w*.234;
        const y=floor(i);
        quad(green,f(x-1.064,y+.882,.142),f(x+1.064,y+.882,.142),
          f(x+1.064,y+2.497,-.004),f(x-1.064,y+2.497,-.004));
      }
    }

    // Split the rooftop shades at the centre notch. A deep thin slab
    // shades the two forward bays. Ribs continue out over the side wings
    // above the lower roof terrace, with gaps visible against the sky.
    for (const s of signs) {
      const x=s*4.251;
      blockAt(x,level+.612,-3.513,6.119,.898,4.353,ivory);
      blockAt(x,level+1.263,-2.516,7.911,.448,8.052,trim);
      blockAt(x,level+.992,-1.497,7.474,.168,5.577,slate);
      for (const j of signs) {
        blockAt(x+j*2.021,level+.673,-.871,.684,1.195,1.512,ivory);
      }
      const deck=floor(shoulder), u=s<0 ? -12.577 : 10.971, w=s<0 ? 8.492 : 7.046;
      const y=deck+2.614;
      blockAt(u,deck+1.299,-13.446,w-.851,2.577,4.36,ivory);
      blockAt(u,y,-13.698,w+.29,.36,5.536,trim);
      blockAt(u,y-.047,-7.451,w+.268,.408,.62,trim);
      for (let j=0;j<=7;j++)
        blockAt(u+w*(j/7-.5),y-.024,-9.339,j===0 || j===7 ? .276 : .187,.306,3.859,ivory);
      for (const j of signs) {
        blockAt(u+j*(w*.5-.393),deck+1.238,-8.98,.407,2.597,.449,trim);
      }
    }
    // Central lift overrun and screened louvres finish at the mapped 93 m.
    blockAt(-.512,level+1.228,-14.03,7.815,2.038,6.893,slate);
    blockAt(-.512,92.864,-14.03,8.338,.272,7.379,trim);
    for (let i=0;i<6;i++) {
      blockAt(-.525,level+.555+i*.253,-10.539,7.236,.087,.223,ivory);
    }
    for (const side of signs) {
      const x=side<0 ? -15.41 : 11.71, y=floor(shoulder);
      blockAt(x,y+.778,-23.616,4.728,1.427,3.345,slate);
      blockAt(x,y+1.568,-23.621,4.927,.192,3.591,trim);
      for (const k of signs)
        blockAt(x+k*1.005,y+1.782,-23.61,1.341,.259,1.589,dark);
    }

    // A covered threshold sits under the central recessed bay. Keep
    // every corner of the outer plinth on or inside the existing parcel.
    blockAt(0,.218,-.041,7.142,.463,3.355,ivory);
    blockAt(0,.089,1.549,7.431,.317,.923,slate);
    blockAt(0,1.843,-1.342,5.333,3.06,.288,dark);
    for (const side of signs) {
      blockAt(side*.693,1.804,-1.16,1.298,2.59,.117,green);
      blockAt(side*1.994,1.881,-1.155,1.138,2.658,.13,warm);
      blockAt(side*2.789,1.887,-.099,.45,3.162,.486,ivory);
    }
    blockAt(0,3.341,.056,6.699,.349,3.471,slate);
    blockAt(0,3.532,.059,6.735,.117,3.521,trim);
    blockAt(0,3.157,1.357,6.219,.087,.321,warm);
    for (const side of signs) {
      const x=side*6.324;
      blockAt(x,1.985,-1.349,2.534,1.916,.233,green);
      blockAt(x,1.003,-1.281,2.688,.161,.336,ivory);
    }
    for (const i of [0,1,2,3,7,8,10,11,13]) {
      const f=edge(i), count=Math.max(1,Math.round(span(i)/4.08));
      const w=span(i)/count;
      for(let j=0;j<count;j++) {
        const x=(j-(count-1)/2)*w;
        quad(j%4===1 ? warm : green,f(x-w*.327,1.1,.168),f(x+w*.327,1.1,.168),
          f(x+w*.327,3.119,-.006),f(x-w*.327,3.119,-.006));
      }
    }
    for (const [mat,data] of strip) {
      const geo = new BufferGeometry();
      geo.setAttribute('position',new Float32BufferAttribute(data,3));
      geo.setAttribute('uv',new Float32BufferAttribute(new Float32Array(data.length/3*2),2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    const result = group();
    for (const mesh of result.children as Mesh[]) {
      mesh.geometry.rotateY(yaw);
      mesh.geometry.computeBoundingSphere();
    }
    return result;
  },
};
