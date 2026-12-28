import { between, block, front, length, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// The long staggered footprint in the middle of Jiyang No. 1, immediately
// east of the lane. Four offset roof bays are visible in World Imagery.
// https://www.openstreetmap.org/way/862247278
// https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer
// Xiying Rd Lane 170 No. 19 is a *different* building in the same estate.
// Its 6-storey section and 2.8 m pitch inform our height estimate.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// Cream piers and white dormers, with the blue-grey plinth and projecting
// balcony type visible on the similar staggered blocks along Jiyang Road.
// https://m.fang.com/xiaoqu/sh/1210764776.html
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122001021126343335O&pos=1_0&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122001021126343335O&pos=1_7&z=4
const way = 862247278;
const base = .26, pitch = 2.8, levels = 6, eave = base+levels*pitch+.404;

function side(a: Point, b: Point) {
  const w = length(a,b), f = front(a,b);
  const p = (u: number, h: number, d = 0) => f(u-w/2,h,d);
  function pane(m: Members, l: number, r: number, lo: number, hi: number, d = 0,
    col = 0, row = 0, count = 1) {
    m.quad(p(r,lo,d),p(r,hi,d),p(l,hi,d),p(l,lo,d),col+count,row,col,row+1);
  }
  function box(m: Members, l: number, r: number, lo: number, hi: number, d: number, out: number) {
    solid(m,p,[(l+r)/2,(hi+lo)/2,(d+out)/2],[r-l,hi-lo,out-d]);
  }
  return {w,p,pane,box};
}
type Side = ReturnType<typeof side>;

export const bankAG08: ShanghaiSite = {
  key: 'bankAG08', ways: [way],
  build(lots,material) {
    const {g,finish,outline,group} = block('Jiyang No. 1 staggered walk-up',[-2008,9649],lots,material);
    const plan = outline(way);
    const sides = plan.map((a,i) => side(a,plan[(i+1)%plan.length]));
    const wall = new Members(g,exteriorFinish(finish('Buff render',0xe1d5b8,.038,.786,.039),'dash'));
    const plinth = new Members(g,finish('Blue grey plinth',0x84838a,.03,.742,.034));
    const roof = new Members(g,exteriorFinish(finish('Deep red pantiles',0x933e30,.06,.731,.028),'tile'));
    const sash = new Members(g,finish('Ivory trim',0xe1ded2,.223,.48,.047));
    const bronze = new Members(g,finish('Bronze grille',0x50423a,.231,.538,.023));
    const glass = new Members(g,curtain(finish('Blue grey glazing',0x506373,.268,.206,.006),'apartment'));
    const amber = new Members(g,finish('Warm household light',0xffd39a,.053,.541,.746));
    const milk = new Members(g,finish('Cool household light',0xc5dce9,.041,.498,.498));
    const green = new Members(g,finish('Lane canopy',0x50683b,.03,.89,.038));
    g.extrude({points:plan},-.61,base+.61,bronze.material);

    function gate(e: Side, x: number) {
      const {box,pane,p} = e;
      const y = base+2.238;
      box(bronze,x-.894,x+.894,base,y,-.145,.036);
      pane(glass,x-.749,x+.749,base+.396,y-.357,.056,207,0,2);
      pane(amber,x-.706,x+.706,y-.302,y-.089,.062);
      for (let j = -4; j <= 4; j++) {
        const u = x+.156*j;
        pane(bronze,u-.021,u+.021,base+.378,y-.312,.091);
      }
      for (const u of [x-.966,x+.966]) {
        box(sash,u-.092,u+.092,base,y+.17,-.049,.164);
        bronze.strut(p(u,y-.409,.118),p(u,y+.11,.934),.046);
      }
      box(sash,x-1.124,x+1.124,y+.083,y+.223,-.015,1.17);
      box(roof,x-1.167,x+1.167,y+.223,y+.304,-.013,1.188);
      box(bronze,x-1.137,x+1.137,-.479,base+.049,-.095,.878);
      box(sash,x-1.24,x+1.24,-.441,base-.086,.872,1.191);
      box(amber,x-.405,x+.405,y+.057,y+.087,.572,.701);
    }

    function unit(e: Side, x: number, y: number, d = 0) {
      const {box,pane,p} = e;
      box(sash,x-.388,x+.388,y,y+.488,d+.069,d+.402);
      pane(bronze,x-.32,x+.153,y+.045,y+.443,d+.412);
      for (let j = 0; j < 5; j++) {
        const v = y+.089+j*.072;
        pane(sash,x-.32,x+.153,v,v+.021,d+.429);
      }
      bronze.strut(p(x-.241,y-.017,d),p(x-.241,y-.017,d+.416),.065);
      bronze.strut(p(x+.242,y-.017,d),p(x+.242,y-.017,d+.416),.065);
    }

    // Each opening has a separate wall return. The deeply shaded balcony
    // sashes sit behind the sliding track, lower rail and laundry poles.
    function opening(e: Side, l: number, r: number, storey: number, paint: Members,
      id: number, balcony: boolean, landing: boolean, lane: boolean) {
      const {p,pane,box} = e;
      const y = base+storey*pitch;
      const k = Math.imul(id+storey*377,0x45d9f3b);
      const noise = Math.imul(k^(k>>>16),0x45d9f3b)>>>0;
      const lo = y+(landing ? .767 : balcony ? .875 : 1.074);
      const hi = y+(landing ? 1.316 : balcony ? 2.517 : 2.42);
      const push = balcony && storey > 0 ? .845 : 0;
      const d = push ? push-.063 : balcony ? -.265 : -.14;
      const n = balcony ? 4 : (r-l > 2.18 ? 3 : 2);
      if (push) {
        box(paint,l,r,y,lo,-.015,push);
        box(paint,l,r,hi,y+pitch,-.015,push);
      } else {
        pane(paint,l,r,y,lo);
        pane(paint,l,r,hi,y+pitch);
      }
      const cheek = push ? glass : sash;
      cheek.quad(p(l,lo,d),p(l,hi,d),p(l,hi),p(l,lo));
      cheek.quad(p(r,lo),p(r,hi),p(r,hi,d),p(r,lo,d));
      if (push) {
        for (const x of [l,r]) pane(sash,x-.027,x+.027,lo,hi,push);
        const left = l-.012, right = r+.012;
        sash.quad(p(left,hi-.346,d),p(left,hi-.292,d),p(left,hi-.292),p(left,hi-.346));
        sash.quad(p(right,hi-.346),p(right,hi-.292),p(right,hi-.292,d),p(right,hi-.346,d));
      } else {
        bronze.quad(p(l,hi),p(l,hi,d),p(r,hi,d),p(r,hi));
        sash.quad(p(l,lo,d),p(l,lo),p(r,lo),p(r,lo,d));
      }
      pane(glass,l,r,lo,hi,d,id*5,storey,n);
      const dx = (r-l)/n, selected = (noise>>>6)%n;
      const u = l+dx*selected;
      if (noise%17 < (balcony ? 8 : lane ? 5 : 4)) {
        const lit = noise%7 < 2 ? milk : amber;
        pane(lit,u+.047,u+dx-.05,lo+.084+(noise%5)*.063,hi-.069,d+.024);
        if (balcony && selected > 0 && noise%3) pane(lit,u-dx+.136,u-.052,lo+.414,hi-.094,d+.026);
      }
      if (noise%3 === 1) pane(noise%4 ? sash : bronze,u+.017,u+dx*.342,lo+.025,hi-.027,d+.038);
      const frame = noise%4 ? sash : bronze;
      for (let j = 1; j < n; j++) {
        const x = l+j*dx;
        pane(frame,x-.031,x+.031,lo,hi,d+.056);
      }
      pane(frame,l,r,hi-.061,hi,d+.049);
      pane(frame,l,r,lo,lo+.062,d+.05);
      if (balcony) pane(frame,l,r,hi-.341,hi-.285,d+.063);
      if (balcony) {
        pane(sash,l-.034,r+.034,lo-.095,lo+.012,push+.035);
        if (noise%3 === 0 && storey > 0) {
          bronze.chain([p(l+.136,lo+.107,d),p(l+.136,lo+.142,push+.872),
            p(r-.136,lo+.142,push+.872),p(r-.136,lo+.107,d)],.037);
          sash.strut(p(l+.136,lo+.128,push+.533),p(r-.136,lo+.128,push+.533),.032);
        }
      }
      if (storey === 0 || (balcony && noise%6 === 2)) {
        const count = Math.ceil((r-l)/.292);
        const head = storey ? lo+.453 : hi-.109;
        for (let j = 1; j < count; j++) {
          const x = l+j*(r-l)/count;
          pane(bronze,x-.015,x+.015,lo,head,push+.041);
        }
        pane(bronze,l,r,head-.05,head,push+.046);
        pane(bronze,l,r,lo+.091,lo+.136,push+.048);
      }
    }

    // The south-west returns face the lane. The four differently sized
    // setbacks are measured independently to retain the zigzag silhouette.
    sides.forEach((e,i) => {
      const {w,pane,p,box} = e;
      const balcony = [8,11,13,15].includes(i);
      const entry = [10,12,14,16].includes(i);
      const north = [0,2,4,6].includes(i);
      const bays = i === 9 ? 0 : i === 16 ? 3 : w > 6.63 && !balcony ? 2 : 1;
      const width = bays ? w/bays : w;
      for (let j = 0; j < levels; j++) {
        const y = base+j*pitch;
        const plaster = j < 2 ? plinth : wall;
        if (!bays) pane(plaster,0,w,y,y+pitch);
        for (let bay = 0; bay < bays; bay++) {
          const landing = entry && bay === 0;
          const sw = bay*width, end = sw+width, mid = sw+width/2;
          if (landing && j === 0) {
            pane(plaster,sw,end,y,y+pitch);
            gate(e,mid);
            continue;
          }
          const span = balcony ? Math.min(3.773,w-.986) : landing ? 1.159 : north ? Math.min(2.38,width*.509) : Math.min(2.92,width*.596);
          const l = mid-span/2, r = mid+span/2;
          pane(plaster,sw,l,y,y+pitch);
          pane(plaster,r,end,y,y+pitch);
          opening(e,l,r,j,plaster,i*7+bay,balcony,landing,entry);
          if (balcony && j > 0 && (i+j)%3 !== 0) unit(e,l+.581,y+.281,.845);
          if (bay === 0 && !landing && !balcony && l > 1.03 && (i+j*5)%4 === 1) unit(e,l-.51,y+.693);
        }
        if (j === 2) pane(sash,0,w,y-.019,y+.013,.021);
      }
      if (entry || balcony) {
        const x = w-.148;
        sash.chain([p(x,eave-.074,.284),p(x,eave-.591,.082),
          p(x,base+.373,.082),p(x,base+.175,.292)],.091);
        for (const j of [1,3,5]) {
          const y = base+j*pitch;
          box(bronze,x-.067,x+.067,y,y+.061,0,.145);
        }
      }
    });

    // Shared valleys meet at the pairs of re-entrant corners. The short
    // ridges run obliquely across the stepped north-south plan.
    const normals = plan.map((a,i): Point => {
      const b = plan[(i+1)%plan.length], n = length(a,b);
      return [(b[1]-a[1])/n,(a[0]-b[0])/n];
    });
    const rim = plan.map(([x,z],i): Point => {
      const a = normals[(i+plan.length-1)%plan.length], b = normals[i];
      const k = .332/(1+a[0]*b[0]+a[1]*b[1]);
      return [x+(a[0]+b[0])*k,z+(a[1]+b[1])*k];
    });
    g.extrude({points:plan},eave-.404,.151,wall.material);
    g.extrude({points:rim},eave-.253,.253,sash.material);
    const pts = rim.map(([x,z]): Vec3 => [x,eave,z]);
    roof.chain(pts,.101,6,true);
    for (const [l,r] of [[2,15],[4,13],[6,11]]) {
      const [x,z] = between(rim[l],rim[r],.5);
      const valley: Vec3 = [x,eave+.967,z];
      pts.push(valley);
      bronze.chain([pts[l],valley,pts[r]],.076);
    }
    function hip(ids: number[], x: number, z: number, half: number) {
      const p: Vec3 = [x-half,eave+2.018,z+half*.51];
      const q: Vec3 = [x+half,eave+2.018,z-half*.51];
      const crest = ([u,,v]: Vec3) => u-x-(v-z)*.51 > 0 ? q : p;
      ids.forEach((id,i) => {
        const a = pts[id], b = pts[ids[(i+1)%ids.length]];
        const start = crest(a), end = crest(b);
        if (start === end) roof.triangle(a,start,b);
        else roof.quad(a,start,end,b);
        if (id < 17) roof.strut(a,start,.106,6);
      });
      roof.strut(p,q,.161,6);
    }
    hip([0,1,2,17,15,16],-5.96,-18.122,1.862);
    hip([15,17,2,3,4,18,13,14],-1.73,-5.705,1.656);
    hip([13,18,4,5,6,19,11,12],1.976,4.501,1.565);
    hip([11,19,6,7,8,9,10],5.414,14.799,1.838);

    function dormer(e: Side) {
      const mid = e.w*.499;
      const p = (u: number, y: number, d: number) => e.p(mid+u,eave+y,d);
      e.box(sash,mid-.688,mid+.688,eave+.028,eave+.953,-2.56,-.362);
      sash.triangle(p(-.688,.953,-.362),p(.688,.953,-.362),p(0,1.465,-.362));
      e.pane(bronze,mid-.329,mid+.329,eave+.53,eave+.899,-.342);
      for (let i = 0; i < 3; i++) {
        const h = eave+.582+i*.107;
        e.pane(sash,mid-.316,mid+.316,h,h+.032,-.327);
      }
      for (const x of [-.81,.81]) {
        const a = Math.min(x,0), b = Math.max(x,0);
        const at = (u: number, d: number) => p(u,u ? .934 : 1.501,d);
        roof.quad(at(a,-.202),at(b,-.202),at(b,-3.074),at(a,-3.074));
        sash.strut(at(a,-.223),at(b,-.223),.086);
      }
    }
    for (const i of [1,3,5,7]) dormer(sides[i]);

    // Tree cover along the southern walk and the green strip by the lane.
    function crown(x: number, y: number, z: number, radius: number, seed: number) {
      const count = 7;
      const ring = (j: number, h: number): Vec3 => {
        const angle = j*Math.PI*2/count+seed+h*.219;
        const r = radius*(.868+.164*Math.cos(4*angle));
        return [x+r*Math.cos(angle),y+radius*(h+.121*Math.sin(angle*3)),z+r*Math.sin(angle)];
      };
      for (let j = 0; j < count; j++) {
        const a = ring(j,-.44), b = ring(j+1,-.44), c = ring(j+1,.4), d = ring(j,.4);
        green.quad(a,d,c,b);
        green.triangle(d,[x+.127,y+radius,z],c);
        green.triangle(b,[x,y-radius*.886,z],a);
      }
    }
    function tree(x: number, z: number, h: number) {
      const fork: Vec3 = [x+.105,h*.435,z];
      bronze.strut([x,-.568,z],fork,.273,6);
      for (let i = 0; i < 4; i++) {
        const angle = i*2.385+h;
        const tip: Vec3 = [x+Math.cos(angle)*.731,h*(.642+i*.083),z+.912*Math.sin(angle)];
        bronze.strut(fork,tip,.119,5);
        crown(tip[0],tip[1],tip[2],1.216+i*.087,angle);
      }
    }
    tree(-13.339,-13.972,7.965);
    tree(-7.115,13.885,6.922);
    tree(1.927,24.114,7.382);
    tree(8.324,23.562,6.568);
    const garden = sides[8];
    garden.box(plinth,.12,7.322,-.467,.662,2.633,3.808);
    garden.box(bronze,.258,7.184,.662,.704,2.758,3.67);
    for (let i = 0; i < 5; i++) {
      const [x,y,z] = garden.p(.964+1.36*i,.986,3.165);
      crown(x,y,z,.819+.092*(i%2),i*1.37);
    }
    for (const m of [wall,plinth,roof,sash,bronze,glass,amber,milk,green]) m.flush();
    return group();
  },
};
