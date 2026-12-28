import * as THREE from 'three';
import type { MaterialFactory } from './space-shanghai-geometry';
import { between, front, length, localFace, panel, sides, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { apartments, edgeStrip, outside, sheet, type Apartments } from './space-shanghai-residential';
import { airHandler } from './space-shanghai-roofs';
import { curtain } from './space-shanghai-curtain';
import { Members } from './space-shanghai-tower-members';
import { openRiverHome } from './space-shanghai-shimao-river-home-windows';
import survey from './space-shanghai-shimao-plan.json';

type Edge = typeof survey.towers[number]['wing']['edges'][number];
type FloorRange = typeof survey.towers[number]['wing'];
type Tower = typeof survey.towers[number];

// Seven differently rotated floor plans. Work from the supplied normals so
// the entrances and the two re-entrant corners remain on the correct side.
function perimeter(p: FloorRange, draw: (edge: Edge, face: Face, width: number, i: number) => void) {
  const ring = p.xz as Plan;
  p.edges.forEach((edge,i) => {
    const a=ring[i], b=ring[(i+1)%ring.length];
    draw(edge,outside(a,b,edge.normalXZ),length(a,b),i);
  });
}

function lobby(k: Apartments, t: Tower) {
  const floor=t.lobby, top=floor.y[1], doors=new Members(k.g,k.foyer);
  k.slab(floor,k.stone);
  for (const {at,edge,size:[w,d],y:[lo,hi]} of t.posts) {
    const [x,z]=at,[nx,nz]=floor.edges[edge].normalXZ;
    const f: Face = (u,y,v=0) => [x+u*nz+v*nx,y,z-u*nx+v*nz];
    panel(k.g,f,[w,hi-lo,d],[0,(lo+hi)/2,0],k.stone);
    panel(k.g,f,[w+.066,.25,d+.066],[0,lo+.125,0],k.dark);
    panel(k.g,f,[w+.085,.123,d+.085],[0,hi-.062,0],k.alloy);
  }
  perimeter(floor as FloorRange,(e,f,w) => {
    if (!e.glass) return;
    const door=e.type==='entrance', width=e.frameWidth!, hi=e.head!, lo=e.sill!;
    sheet(doors,f,lo,hi,-w/2,w/2,.022,0,0,e.glass*2.4,5.8);
    for (let j=0;j<=e.glass;j++) {
      const u=(w-width)*(j/e.glass-.5);
      k.post.strut(f(u,lo,.061),f(u,hi,.061),width,4,.098);
    }
    for(const y of [lo,2.671,hi])edgeStrip(k.post,f,w,y,.065,.121,width);
    if (!door) return;
    for (const sign of [-1,1]) {
      const u=.151*sign;
      k.trim.strut(f(u,.82,.22),f(u,1.612,.22),.033,8);
      for(const y of [.92,1.512]) k.trim.strut(f(u,y,.053),f(u,y,.22),.028,8);
    }
    panel(k.g,f,[w,.128,.649],[0,hi+.091,.248],k.alloy);
    edgeStrip(k.lamp,f,w-.38,hi+.014,.484,.046,.024);
    panel(k.g,f,[w,.083,.46],[0,.001,.21],k.stone);
    panel(k.g,f,[w,.19,.27],[0,top-.115,.073],k.plaster);
  });
  doors.flush();
}

// A stone surround folds back to the glass. Its inner reveal and the split
// transom remain visible from the courtyard, even in an oblique view.
function windows(k: Apartments, panes: Members, e: Edge, f: Face, w:number, y:number, j:number) {
  const span=w/e.bays, lo=y+e.sill!, hi=y+e.head!;
  const band=e.frameWidth!, half=e.openingWidth!*.5, split=lo+(hi-lo)*e.split!;
  for (let i=0;i<e.bays;i++) {
    const u=span*(i+.5)-w*.5, a=u-half, b=u+half;
    const start=3*i+Math.round(11*f(0,0)[0]);
    sheet(panes,f,lo,hi,a,b,.024,start,j,start+2,j+1);
    sheet(k.post,f,split-.026,split+.026,a,b,.053);
    sheet(k.post,f,lo,hi,u-.027,u+.027,.052);
    for (const [x,s] of [[a,-1],[b,1]]) {
      sheet(k.white,f,lo,hi,Math.min(x,x+s*band),Math.max(x,x+s*band),.18);
      const p=x+s*band;
      const q=s>0?hi:lo, r=s>0?lo:hi;
      k.white.quad(f(x,q,.024),f(x,r,.024),f(x,r,.18),f(x,q,.18));
      k.white.quad(f(p,q,.18),f(p,r,.18),f(p,r,0),f(p,q,0));
    }
    for (const [height,sign] of [[lo,-1],[hi,1]]) {
      const h=height+sign*band;
      sheet(k.white,f,Math.min(h,height),Math.max(h,height),a-band,b+band,.18);
      const l=sign>0?a-band:b+band, r=sign>0?b+band:a-band;
      k.white.quad(f(l,height,0),f(r,height,0),f(r,height,.18),f(l,height,.18));
      k.white.quad(f(l,h,.18),f(r,h,.18),f(r,h,0),f(l,h,0));
    }
  }
}

function apartmentsAbove(k: Apartments,t: Tower) {
  const stucco=k.finish('apricot render',0xe4bda6,.065,.638,.049);
  const panes=new Members(k.g,curtain(k.finish('green casements',0x507571,.36,.248,.001),'apartment'));
  const bays=new Members(k.g,curtain(k.finish('bay glazing',0x678e8a,.43,.218,.001),'apartment'));
  const enamel=new Members(k.g,k.finish('turquoise enamel',0x598687,.32,.33,.066));
  const grille=new Members(k.g,k.shade);
  for (const level of [t.wing,t.penthouse]) {
    k.slab(level,stucco);
    perimeter(level,(e,f,w,i) => {
      if (e.type==='concrete') return;
      const phase=Math.round(f(0,0)[2]*7);
      for (let j=level.first;j<=level.last;j++) {
        const y=t.floors[j-1], top=t.floors[j];
        const refuge=t.refuge.find(r => j===r.floor);
        if (refuge?.edges.includes(i) || e.type==='louver') {
          const lo=y+(refuge ? .24 : e.sill!), hi=refuge?top-.179:y+e.head!;
          sheet(grille,f,lo,hi,-w/2,w/2,.034,0,0,w,hi-lo);
          edgeStrip(k.trim,f,w,lo,.065,.116,.077);
          edgeStrip(k.trim,f,w,hi,.065,.116,.077);
          if (refuge) sheet(enamel,f,refuge.y[0],refuge.y[1],-w/2,w/2,.062);
          continue;
        }
        if (e.type==='window') {
          windows(k,panes,e,f,w,y,j);
          continue;
        }
        // Projecting corner bays become flush strips of glazing above
        // the last enclosed balcony. Heights vary between the seven towers.
        const ledge=e.type==='balcony'?j<(e.upperFromFloor??Infinity):j<=(e.lowerUntilFloor??0);
        const offset=ledge ? .137 : .055;
        const b=ledge?(e.bandHeight??.396):(e.spandrel??.288);
        const lo=y+b*.51, hi=top-b*.49;
        const glass=ledge?bays:k.cap;
        sheet(glass,f,lo,hi,-w*.5,w*.5,offset,phase,j,phase+e.glass,j+1);
        const depth=ledge?(e.outwardBand??e.lowerBand??.22):.081;
        if (ledge) {
          edgeStrip(k.white,f,w+.012,y+.012,depth*.47,depth*1.06,b);
          edgeStrip(k.trim,f,w,y+b*.5,depth*.92,.054,.05);
        } else {
          sheet(enamel,f,y-b*.49,lo,-w*.5,w*.5,depth);
          edgeStrip(k.trim,f,w,y,depth+.033,.072,.053);
        }
        for(let col=0;col<e.glass;col++){
          const u=w*(col/e.glass-.5);
          k.post.strut(f(u,lo,offset+.021),f(u,hi,offset+.021),e.frameWidth!);
        }
        const transom=hi-.543;
        sheet(k.post,f,transom-.026,transom+.026,-w/2,w/2,offset+.022);
        if(j===level.last)edgeStrip(k.white,f,w,top-.076,.069,.195,.164);
      }
    });
    k.trim.chain(level.xz.map(([x,z])=>[x,level.y[1]+.031,z]),.14,4,true,.162);
  }
  for (const batch of [grille,panes,bays,enamel]) batch.flush();
}

// Membranes follow the two exposed wings and central penthouse separately.
// Leave cut-outs at the roof blades and an inspection aisle at the vents.
function roofDecks(k: Apartments, t: Tower) {
  for(const {xz,holes,y} of t.roofs) {
    k.g.extrude({points:xz as Plan,holes:holes as Plan[]},y+.006,.059,k.concrete);
    const ring=xz as Plan;
    k.white.chain(ring.map(([x,z])=>[x,y+.126,z]),.174,4,true,.272);
    k.trim.chain(ring.map(([x,z])=>[x,y+.299,z]),.181,4,true,.074);
    sides(ring,(a,b,_,d)=>{
      const f=front(a,b);
      for(const h of [.742,1.13])edgeStrip(k.trim,f,d,y+h,0,.047,.045);
      const count=Math.ceil(d/1.602);
      for(let i=0;i<count;i++) {
        const [x,z]=between(a,b,i/count);
        k.trim.strut([x,y+.326,z],[x,y+1.145,z],.053);
      }
    });
  }
  const y=t.penthouse.y[1];
  for (const {at,normal:[nx,nz]} of t.plants) {
    const f=localFace(at[0],at[1],Math.atan2(-nx,nz));
    panel(k.g,f,[5.311,.182,2.511],[0,y+.156,0],k.stone);
    airHandler(k.g,f,0,y+.246,0,4.952,1.193,2.282,k.alloy,k.dark);
    for (const u of [-1.161,1.161]) {
      k.g.add(new THREE.CylinderGeometry(.859,.884,.118,24),k.dark,f(u,y+1.486));
      for (let j=1;j<=5;j++) {
        const r=.162*j;
        k.g.add(new THREE.TorusGeometry(r,.011,4,24).rotateX(-Math.PI/2),k.alloy,f(u,y+1.554));
      }
      for(const a of [0,1.571]){
        const s=.872*Math.sin(a), c=.872*Math.cos(a);
        k.trim.strut(f(u-s,y+1.571,-c),f(u+s,y+1.571,c),.036);
      }
    }
  }
}

function skyline(k: Apartments,t: Tower) {
  const bronze=k.finish('bronze webs',0x675e57,.47,.323,.061);
  const fin=new Members(k.g,curtain(k.finish('jade crown',0x447a7c,.473,.176,.001),'bluecap'));
  for (const p of t.cap) {
    const [lo,hi]=p.y;
    if (p.role==='mast') {
      const [x,z]=p.axis!;
      k.g.add(new THREE.CylinderGeometry(p.tip,p.r,hi-lo,10),k.alloy,[x,(hi+lo)/2,z]);
      k.g.add(new THREE.SphereGeometry(.158,8,5),k.light,[x,hi-.158,z]);
      continue;
    }
    const roof=p.role==='canopy';
    k.slab(p,roof ? k.alloy : p.m==='dark-bronze' ? k.dark : bronze);
    if (roof) {
      const rim = (ring:number[][]) => ring.map(([x,z]): [number,number,number] => [x,lo+.036,z]);
      k.post.chain(rim(p.xz),.104,4,true,.116);
      if (p.hole) {
        k.post.chain(rim(p.hole),.098,4,true,.11);
        k.lamp.chain(p.hole.map(([x,z])=>[x,hi-.058,z]),.039,4,true,.042);
      }
    }
    if (p.role!=='fin') continue;
    sides(p.xz as Plan,(a,b,_,w)=>{
      const f=front(a,b), panes=Math.round(w/1.312), n=Math.round((hi-lo)/2.9);
      sheet(fin,f,lo,hi,-w/2,w/2,.026,0,1,panes,n+1);
      for (let j=0;j<panes;j++) {
        const [x,z]=between(a,b,j/panes);
        k.trim.strut([x,lo,z],[x,hi,z],.134);
      }
      for(let i=0;i<=n;i++)edgeStrip(k.trim,f,w,lo+(hi-lo)*i/n,.057,.065,.105);
      edgeStrip(k.lamp,f,w-.1,hi-.204,.063,.046,.054);
    });
  }
  fin.flush();
}

export const shimaoSites = survey.towers.map(t => ({
  key:'shimao'+t.no, ways:[t.id],
  build(lots: Lot, material: MaterialFactory) {
    const k=apartments('Shimao Riviera '+t.no,t.anchor as Point,lots,material);
    lobby(k,t);
    apartmentsAbove(k,t);
    roofDecks(k,t);
    skyline(k,t);
    const group=k.build();
    if (t.no===8) openRiverHome(group);
    return group;
  },
}));
