import * as THREE from 'three';
import { length, onFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { casement, crown, head, ledge, pierCap, sill } from './space-bund-ywca-bays';
import { signs, type Ywca } from './space-bund-ywca-kit';
import { sconce } from './space-bund-ywca-portal';

// The side and court elevations keep the same window heads. The openings
// are simpler than those on the east and the spandrels have no lattice.
export function returnWall(k: Ywca,a: Point,b: Point,n: number,first: number,last: number,
  mode: 'lane'|'cafe'|'yard'|'rear'|'upper'|'terrace' = 'rear',top=crown[last]) {
  const {side,m,box,strip,fillet}=k, f=side(a,b), w=length(a,b);
  const pitch=(w-.66)/n, opening=Math.min(pitch*.713,2.82);
  const low=first ? ledge[first-1]-.014 : -.092;
  const lane=mode==='lane'||mode==='cafe', terrace=mode==='terrace', paired=lane || terrace || mode==='yard';
  const surface=mode==='upper'?m.stone:m.brick;
  const seed=Math.round(a[0]*17+a[1]*31);
  for (let i=0;i<=n;i++) {
    const l=i===0 ? -w/2 : pitch*(i-.5-n/2)+opening/2;
    const r=i===n ? w/2 : pitch*(i+.5-n/2)-opening/2;
    box(f,(l+r)/2,(top+low)/2,0,r-l,top-low,.382,surface);
    if (terrace) pierCap(k,f,(l+r)/2,top,r-l);
    if (lane) {
      const x=(l+r)/2;
      sconce(k,f,x,2.955,.002);
      k.quad(m.brick,f(l+.012,0,.006),f(r-.012,0,.006),f(r-.012,4.33,.006),f(l+.012,4.33,.006),
        [256-(r-l)/2,253.045,256+(r-l)/2,257.375]);
    }
    if (i===n) break;
    const u=pitch*(i-(n-1)/2);
    for (let j=first;j<=last;j++) {
      const bottom=j===first ? low : head[j-1], high=sill[j];
      if (terrace && (i===0 || i===n-1)) {
        const y=(head[j]+low)/2;
        box(f,u,y,-.197,opening,head[j]-low,.204,m.glass[i===0?1:2]);
        for (const s of signs) {
          strip(f,u+s*.587,y,-.089,.079,head[j]-low,.125,m.frame);
          strip(f,u+s*(opening/2-.054),y,-.035,.114,head[j]-low,.298,m.stone);
          strip(f,u+s*(opening/4+.268),high-.106,.019,opening/2-.589,.194,.225,m.relief);
        }
        strip(f,u,head[j]-.472,-.077,opening,.08,.134,m.frame);
        strip(f,u,low+.122,-.048,opening,.241,.227,m.frame);
        box(f,u+.472,low+1.15,.021,.045,.419,.136,m.brass);
        continue;
      }
      if (lane && j===0) {
        const h=head[0]-.14;
        box(f,u,.028,.078,opening,.231,.511,m.base);
        if (mode!=='cafe') box(f,u,.14+h/2,-.399,opening,h,.228,m.display);
        strip(f,u,3.328,-.186,opening,.078,.25,m.frame);
        strip(f,u,1.812,-.133,opening-.11,3.376,0,m.clear);
        for (const s of signs) {
          box(f,u+s*(opening/2-.059),.14+h/2,-.092,.12,h,.355,m.frame);
          strip(f,u+s*.042,.14+h/2,-.126,.054,h,.298,m.pipe);
          strip(f,u+s*(opening/2-.195),1.843,-.262,.167,3.261,.158,m.tile);
          if (i===1) box(f,u+s*.128,1.411,-.028,.037,.659,.156,m.brass);
        }
        if (i!==1) {
          strip(f,u,.512,-.202,opening-.197,.733,.052,m.tile);
          for (let j=-7;j<=7;j++) strip(f,u+j*opening/17,.512,-.187,.023,.726,.021,m.stone);
        }
        if (i===2) {
          box(f,u,1.987,-.071,.733,.889,.073,m.pipe);
          for (const s of signs) {
            const oval=new THREE.CircleGeometry(.167,12).scale(.71,1.41,1).rotateZ(.306*s);
            onFace(k.g,f,oval.translate(u+.143*s,1.985+.075*s,-.063),m.ivory);
          }
        }
        continue;
      }
      box(f,u,(bottom+high)/2,-.032,opening,high-bottom,.393,j===0?m.base:m.stone);
      if (j>0 && paired) {
        const h=high-bottom;
        strip(f,u,bottom+.093,.007,opening,.08,.062,m.relief);
        strip(f,u,high-.092,-.015,opening,.049,.047,m.shade);
        strip(f,u,bottom+h/2,.024,.32,h,.09,m.stone);
        if (lane && j===1) {
          const knot:Plan=[[.113,.494],[.113,.385],[.04,.385],[.04,.548],[.177,.548],[.177,.302],
            [.087,.302],[.087,.179],[.193,.179],[.193,.236],[.326,.236],[.442,.156],[.973,.156],[1.104,.237]];
          for (const s of signs) {
            fillet(f,knot.map(([x,y])=>[u+s*x*opening/2.412,bottom+y]),-.018,.042,.074,m.relief);
            strip(f,u+s*opening*.273,bottom+h-.216,-.009,opening*.351,.047,.069,m.base);
          }
        }
      }
      if (paired) {
        const pw=(opening-.294)/2;
        box(f,u,(high+head[j])/2,.009,.294,head[j]-high,.403,m.stone);
        for (const s of signs) casement(k,f,u+s*(pw+.294)/2,pw,j,seed+i+s,lane&&j<=2);
      } else casement(k,f,u,opening,j,seed+i*5,false);
    }
    const height=top-head[last];
    box(f,u,head[last]+height/2,-.027,opening,height,.418,m.stone);
    if (terrace) {
      const fret:Plan=[[-.478,-.339],[-.36,-.339],[-.36,-.443],[.36,-.443],[.36,-.339],[.478,-.339],
        [.478,.339],[.36,.339],[.36,.443],[-.36,.443],[-.36,.339],[-.478,.339]];
      strip(f,u,top-.803,-.013,.292,1.578,.089,m.relief);
      for (const s of signs) for (const d of [.663,1]) {
        const motif:Plan=fret.map(([x,y])=>[u+s*.785+x*1.066*d,top-.865+y*1.517*d]);
        if (d===1) fillet(f,motif,-.016,.043,.022,m.relief,true);
        else fillet(f,motif,-.021,.028,0,m.base,true);
      }
    }
  }
  if (terrace) {
    box(f,0,top-.042,.079,w+.045,.118,.537,m.stone);
  } else if (top>=crown[last]-.001) {
    box(f,0,top-.043,.076,w+.023,.125,.528,m.relief);
    strip(f,0,top-.149,.023,w,.079,.119,m.shade);
  }
}

// The white curved oriel, bowed parapet, glazed tile eaves and straight
// open gallery are visible from the lane above the one-storey bakery.
export function courtyardGallery(k: Ywca,a: Point,b: Point) {
  const {m,side,box,g,quad,strip,fillet}=k;
  // The photographs show the whole window of another storey below the
  // bow. Set it one floor above the lane roof, leaving the first court open.
  const wall=side(a,b), w=length(a,b), lift=ledge[1]-ledge[0];
  const f:Face=(u,y,z=0)=>wall(u,y+lift,z);
  const level=ledge[0], x0=1.791, radius=1.391;
  const arc=(angle: number,y: number,r: number)=>f(x0+Math.sin(angle)*r,y,.651+Math.cos(angle)*r);
  const rim=(angle: number,r: number): Face=>(x,y,z=0)=>f(
    x0+Math.sin(angle)*(r+z)+x*Math.cos(angle),y,.651+Math.cos(angle)*(r+z)-x*Math.sin(angle));
  function tileEnd(face: Face,y: number) {
    onFace(g,face,new THREE.RingGeometry(.019,.047,9).translate(0,y,.035),m.base);
    onFace(g,face,new THREE.CircleGeometry(.021,7).translate(0,y,.038),m.brass);
    quad(m.tile,face(.021,y-.023),face(.087,y-.116),face(.153,y-.023),face(.087,y+.017));
  }
  const bays=10;
  for (let j=0;j<bays;j++) {
    const lo=(j/bays-.5)*Math.PI, hi=((j+1)/bays-.5)*Math.PI;
    const band=(y1: number,r1: number,y2: number,r2: number,mat: THREE.Material)=>
      quad(mat,arc(lo,y1,r1),arc(hi,y1,r1),arc(hi,y2,r2),arc(lo,y2,r2));
    band(level-.145,.998,level+.069,1.018,m.stone);
    band(level+.069,1.018,level+.139,1.124,m.relief);
    band(level+.139,1.124,level+.34,1.32,m.stone);
    band(level+.34,1.32,level+.52,radius,m.stone);
    band(level+.52,radius,level+.592,radius+.021,m.relief);
    band(level+.592,radius+.021,level+.608,radius-.071,m.stone);
    band(level+.608,radius-.071,6.756,radius-.071,m.glass[j%4===1?2:1]);
    band(level+.861,radius-.027,level+.899,radius-.027,m.frame);
    band(6.238,radius-.038,6.273,radius-.038,m.frame);
    band(6.494,radius-.035,6.542,radius-.035,m.frame);
    band(6.755,radius-.083,6.8,radius+.021,m.shade);
    band(6.8,radius+.021,7.208,radius+.042,m.relief);
    band(6.858,radius+.034,6.877,radius+.037,m.base);
    band(7.137,radius+.05,7.158,radius+.051,m.base);
    band(7.208,radius+.042,7.294,radius+.101,m.stone);
    band(7.294,radius+.101,7.344,radius+.429,m.wood);
    band(7.344,radius+.429,7.686,radius-.017,m.tile);
    band(7.686,radius-.017,7.739,radius-.049,m.base);
    band(7.739,radius-.049,7.794,radius+.011,m.relief);
    band(7.794,radius+.011,7.852,radius-.047,m.stone);
    band(7.852,radius-.047,7.917,radius+.005,m.relief);
    band(7.917,radius+.005,7.941,radius-.062,m.stone);
    // The gallery handrail wraps the bow. Its pickets are offset from
    // the steel mullions so the glass remains behind the stonework.
    const r=radius+.046, t=level+.979;
    g.beam(arc(lo,t,r),arc(hi,t,r),.087,m.relief,.077);
    if (j%3===0) g.beam(arc(lo,level+.549,r-.079),arc(lo,t+.152,r+.023),.082,m.relief,.085);
    g.beam(arc(lo,level+.549,radius-.05),arc(lo,6.807,radius-.05),.049,m.frame);
    if (j===bays-1) g.beam(arc(hi,level+.549,radius-.05),arc(hi,6.808,radius-.05),.049,m.frame);
    for (let i=0;i<3;i++) {
      const angle=lo+(i+.5)/3*(hi-lo);
      g.beam(arc(angle,7.349,radius+.459),arc(angle,7.733,radius-.039),.106,m.tile,.106,true);
      tileEnd(rim(angle,radius+.432),7.349);
    }
    if (j%2===0) {
      const fret:Plan=[[-.068,.091],[.011,.091],[.071,0],[.011,-.091],[-.068,-.091],[-.006,0]];
      fillet(rim((lo+hi)/2,radius+.032),fret.map(([u,v])=>[u,7.001+v]),0,.014,.011,m.stone,true);
    }
  }
  function slab(r:number,bottom:number,depth:number) {
    const pts:Plan=[];
    const point=([x,,z]:ReturnType<Face>)=>pts.push([x,z]);
    point(f(x0-r,bottom,-.021));
    for (let j=0;j<=bays;j++) point(arc((j/bays-.5)*Math.PI,bottom,r));
    point(f(x0+r,bottom,-.021));
    g.extrude({points:pts},bottom+lift,depth,m.stone);
  }
  slab(radius-.067,7.619,.317);
  slab(1.013,level-.203,.24);
  const l=-w/2+.13, r=x0-radius+.224;
  box(f,.018,5.689,.036,1.16,3.131,.08,m.stone);
  box(f,l+.283,5.691,.04,.588,3.121,.086,m.stone);
  box(f,r-.089,level+.076,1.268,.492,.379,1.319,m.stone);
  box(f,r-.157,level+.359,1.279,.398,.43,.596,m.relief);
  box(f,(r+l)/2,level+.023,1.227,r-l,.264,1.29,m.stone);
  box(f,(r+l)/2,level+.334,1.213,r-l,.425,.204,m.relief);
  box(f,(r+l)/2,level+.539,1.264,r-l,.101,.242,m.stone);
  box(f,(r+l)/2,level+.979,1.29,r-l,.081,.182,m.relief);
  const n=5;
  for (let i=0;i<=n;i++) {
    const x=l+(r-l)*i/n;
    g.beam(f(x,level+.516,1.134),f(x,level+1.152,1.267),.109,m.relief,.119);
  }
  for (const s of signs) {
    box(f,x0+s*(radius-.095),5.732,.663,.056,2.187,.798,m.glass[1]);
    box(f,x0+s*(radius-.06),5.732,.134,.084,2.254,.303,m.frame);
    for (const y of [5.021,6.255,6.519]) box(f,x0+s*(radius-.061),y,.687,.048,.039,.794,m.frame);
    box(f,x0+s*(radius+.04),5.726,.088,.19,3.219,.244,m.stone);
  }
  box(f,x0,level+.385,.712,2*radius-.074,.507,.955,m.stone);
  box(f,x0,7.215,.692,2*radius-.041,.923,.837,m.relief);
  box(f,0,7.061,1.006,w-.04,.392,1.241,m.relief);
  strip(f,0,7.15,1.027,w-.065,.026,.039,m.shade);
  strip(f,0,6.981,1.024,w-.065,.028,.036,m.base);
  box(f,0,7.283,1.367,w-.052,.093,1.411,m.wood);
  const eave: Face=(u,y,z=0)=>f(u,7.321+y-.28*z,z+1.36);
  // The diagonal return of the roof dies into the half-round end.
  const right=x0-radius-.041;
  quad(m.tile,eave(l,0),eave(right,0),eave(right,0,-1.49),eave(l,0,-1.49));
  box(f,l+.108,5.697,1.17,.188,3.144,.237,m.stone);
  box(f,right+.037,5.697,.829,.183,3.147,.217,m.stone);
  const panel:Plan=[[-.47,0],[-.431,-.083],[.431,-.083],[.47,0],[.431,.083],[-.431,.083]];
  for (let i=0;i<4;i++) {
    const x=l+(i+.5)*(right-l)/4;
    fillet(f,panel.map(([u,v])=>[x+u,7.063+v]),1.002,.021,.019,m.stone,true);
  }
  for (let i=0;i<23;i++) {
    const u=l+(right-l)*(i+.5)/23;
    g.beam(eave(u,.018,.037),eave(u,.018,-1.49),.103,m.tile,.103,true);
    tileEnd((x,y,z=0)=>f(u+x,y,1.371+z),7.335);
  }
}
