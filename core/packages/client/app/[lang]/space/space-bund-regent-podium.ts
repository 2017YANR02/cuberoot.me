import type { CityGeometry } from './space-shanghai-geometry';
import {
  between, front, length, localFace, panel, planPoint, ribbon, wall,
  type Face, type Plan,
} from './space-shanghai-block';
import { arrival, cubic, floorY, move, offset, rail, slab, type Paint } from './space-bund-regent-kit';
import type { Vec3 } from './space-state';
import { curtain } from './space-bund-regent-bays';
import { canopy, entrance } from './space-bund-regent-arrival';
import { ballroom, vaultOpening } from './space-bund-regent-ballroom';
import { diningBay } from './space-bund-regent-restaurant';
import { riversideClub } from './space-bund-regent-roof';

// The north face follows Huangpu Road. The banquet wing swings east while
// the glazed lobby follows a separate line parallel to the river.
const a=planPoint(arrival,10), b=planPoint(arrival,-27.4);
const westBend=cubic([-22.45,-6.23],[-22.45,-10.09],[-20.77,-12.76],[-16.13,-12.76]);
const entryBend=cubic([-2.45,-12.76],[-.35,-12.76],[1.38,-12.48],a,5);
const eastBend=cubic(b,[36.22,-35.36],[38.52,-34.76],[40.24,-32.06]);
const endBend=cubic([60.4,.83],[62.61,4.27],[61.99,7.05],[58.83,9.1]);
const terraceBend=cubic([48.5,15.67],[39.5,21.26],[33.81,16.33],[28.48,16.16],12);
const link=cubic([28.48,16.16],[24.36,16.09],[21.08,15.8],[15.6,15.8],4);
const westReturn=cubic([-15.6,15.8],[-20.48,15.8],[-22.45,13.33],[-22.45,9.45]);
const ring=[
  ...westBend,...entryBend,...eastBend,...endBend,...terraceBend,...link.slice(1),...westReturn,
];
const upperLink=cubic(vaultOpening.at(-1)!,[32.48,12.29],[32.47,16.278],[28.48,16.16],6);
const eastRoof=[...eastBend,...vaultOpening,...upperLink.slice(1)];
const upperRing=[...westBend,...entryBend,...eastRoof,...link.slice(1),...westReturn];
const crown=floorY(0)-.574;
const ceiling=4.06;
const dress=4.48;
const row=(p:Plan,y:number): Vec3[]=>p.map(([x,z])=>[x,y,z]);

// Each pane inherits a different address for the simulated lights inside.
// The dark transoms and fins are separate solids at the edge of the glass.
function skin(g: CityGeometry, path: Plan, lo: number, hi: number, m: Paint, seed: number, pitch=2.16,transparent:boolean|'open'=false) {
  const w=path.slice(1).reduce((v,p,i)=>v+length(path[i],p),0);
  const count=Math.max(1,Math.round(w/pitch));
  if(transparent!=='open') ribbon(g,row(path,lo),row(path,hi),transparent?m.windows:m.lower,(u,v)=>[seed+count*u/w,.001+.998*v]);
  for(let i=1;i<path.length;i++) {
    const p=path[i-1],q=path[i],face=front(p,q),span=length(p,q);
    const panes=Math.max(1,Math.round(span/pitch));
    for(let j=0;j<panes;j++) {
      if(path.length>2&&i%2===0) continue;
      const x=span*(.5-j/panes);
      panel(g,face,[.106,hi-lo,.116],[x,(lo+hi)/2,.04],m.frame);
      panel(g,face,[.026,hi-lo,.016],[x,(lo+hi)/2,.099],m.gold);
    }
    panel(g,face,[span+.005,.093,.124],[0,hi-.046,.032],m.black);
    panel(g,face,[span+.005,.076,.117],[0,lo+.037,.031],m.brass);
    if(hi-lo>4) panel(g,face,[span+.003,.053,.082],[0,hi-1.04,.028],m.frame);
  }
}

function blade(g: CityGeometry, face: Face, y: number, top: number, m: Paint, w=.45, depth=.74) {
  const h=top-y;
  panel(g,face,[w,h,depth],[0,(y+top)*.5,depth*.5-.12],m.stone);
  for(const hand of [-1,1]) {
    panel(g,face,[.039,h,.086],[hand*w*.456,(y+top)*.5,depth-.088],m.brass);
    panel(g,face,[.047,h,.048],[hand*(w*.5+.005),(y+top)*.5,depth-.186],m.warm);
  }
  panel(g,face,[w*.183,h,.043],[0,(y+top)*.5,depth-.118],m.gold);
}

function baseFlutes(g: CityGeometry, face: Face, width: number, m: Paint) {
  const count=Math.ceil(width/.739),pitch=width/count;
  panel(g,face,[width,ceiling-.1,.256],[0,(ceiling+.1)*.5,-.086],m.frame);
  for(let i=0;i<count;i++) {
    const where=move(face,-width/2+pitch*(i+.5));
    const edge=front(planPoint(where,pitch*.5-.021,.098),planPoint(where,-pitch*.5+.017,.218));
    panel(g,edge,[pitch+.004,ceiling-.199,.136],[0,(ceiling+.16)*.5,-.052],m.stone);
    panel(g,where,[pitch-.026,.031,.075],[0,.178,.269],m.led);
  }
  panel(g,face,[width,.11,.28],[0,.104,.067],m.black);
}

// The upper pleated bays continue around the bend into the short west wing.
function northernBay(g: CityGeometry, face: Face, w: number, m: Paint, seed: number) {
  const portalHeight=crown-dress;
  skin(g,[planPoint(face,w/2),planPoint(face,-w/2)],dress,crown-.7,m,seed,2.16,true);
  // Tall silk drapes behind the upper glazing and a lit shadow gap at
  // floor level separate the evening windows from the opaque screen below.
  const h=portalHeight-.7;
  curtain(g,face,0,w,dress,h,-.238,seed,false,m.silk);
  panel(g,face,[w,.099,.176],[0,dress+.067,-.11],m.frame);
  panel(g,face,[w,.137,.197],[0,crown-.773,-.097],m.frame);
  for(const sign of [-1,1]) {
    panel(g,face,[.177,h,.19],[sign*(w/2-.212),dress+h*.5,-.144],m.trim);
  }
  panel(g,face,[w,.716,.23],[0,crown-.355,.003],m.vent);
  panel(g,face,[w,.065,.248],[0,crown-.728,.026],m.frame);
  blade(g,move(face,-w/2),dress,crown,m);
  for(const j of [-1,1]) {
    panel(g,face,[.063,portalHeight,.097],[j*(w/2-.253),(crown+dress)/2,.072],m.brass);
    panel(g,face,[.164,.054,.36],[j*(w/2-.438),dress+.023,.414],m.light);
  }
}

function huangpuRoad(g: CityGeometry,m: Paint) {
  const axes=[-27.4,-23.58,-19.71,-15.84,-11.97,-8.1,-4.23,4.23,7.27,10];
  for(let i=0;i<axes.length-1;i++) {
    const u=axes[i],v=axes[i+1],w=v-u,f=move(arrival,(u+v)*.5);
    if(u===-4.23) continue;
    northernBay(g,f,w,m,i*3+91);
    if(i===1) {
      // Stone-faced service doors and a dark grille at the east end.
      panel(g,f,[w,3.96,.25],[0,2.08,.058],m.black);
      for(const hand of [-1,1]) {
        panel(g,f,[w/2-.076,3.21,.12],[hand*w*.248,1.784,.15],m.vent);
        panel(g,f,[.035,.52,.067],[hand*.082,1.12,.242],m.gold);
      }
      panel(g,f,[w,.565,.17],[0,3.723,.147],m.trim);
    } else baseFlutes(g,f,w,m);
  }
  blade(g,move(arrival,-4.23),dress,crown,m);
  blade(g,move(arrival,10),dress,crown,m);
  const p=westBend.at(-1)!,q=entryBend[0];
  for(let i=0;i<3;i++) {
    const a=between(p,q,i/3),b=between(p,q,(i+1)/3),w=length(a,b);
    const f=front(a,b);
    northernBay(g,f,w,m,137+3*i);
    baseFlutes(g,f,w,m);
  }
  for(const [n,curve] of [westBend,entryBend,eastBend].entries()) {
    skin(g,curve,dress,crown,m,167+n*6);
    for(let j=1;j<curve.length;j++) {
      const face=front(curve[j-1],curve[j]),span=length(curve[j-1],curve[j]);
      if(j%4===1) blade(g,move(face,.5*span),dress,crown,m,.274,.34);
      panel(g,face,[span+.007,.6,.138],[0,crown-.301,.031],m.vent);
      baseFlutes(g,face,span,m);
    }
  }
}

function riverPiers(g: CityGeometry,m: Paint) {
  // Clear south openings are shared with the lobby and the restaurant
  // authoring module. Their glazing is at Z 15.8, behind these fins.
  for(let i=-3;i<=3;i++) {
    const f=localFace(5.2*i,15.92,0);
    blade(g,move(f,0,.12),.173,crown,m,.38,.614);
    for(const x of [-.28,.28]) {
      panel(g,f,[.187,.045,.14],[x,.231,.245],m.led);
      panel(g,f,[.063,.029,.152],[x,5.155,.251],m.warm);
    }
  }
  for(const x of [-13,-7.8,-2.6,2.6,7.8,13]) {
    g.box([5.2,.59,.213],[x,4.719,15.921],m.frame);
    g.box([5.2,.697,.183],[x,9.825,15.812],m.vent);
    g.box([5.2,.054,.213],[x,9.493,15.832],m.brass);
    g.box([5.2,.053,.271],[x,5.026,15.907],m.gold);
    g.box([5.2,.082,.228],[x,10.093,15.921],m.brass);
  }
}

// Most of the stepped podium has full-height glass bays. The east end
// alternates glazed openings with the service cores under the rooftop bar.
function wrap(g: CityGeometry,path: Plan,bays: number,seed: number,m: Paint,program: 'lounge'|'service'|'terrace'|'upper'|'annex'|'cafe'|'pool'='lounge') {
  const strip=[path[0]];
  for(let i=1;i<path.length;i++) {
    const previous=path[i-1],next=path[i];
    const count=path.length===2?bays:1;
    for(let j=1;j<=count;j++) strip.push(between(previous,next,j/count));
  }
  for(let i=1;i<strip.length;i++) {
    const p=strip[i-1],q=strip[i],face=front(p,q),w=length(p,q);
    const leading=path.length===2 || (i-1)%Math.max(1,Math.round((path.length-1)/bays))===0;
    if(program==='upper') {
      skin(g,[p,q],5.06,crown,m,seed+2*i,2.54);
      if(leading) blade(g,move(face,w/2),5.078,crown,m,.37,.541);
      continue;
    }
    if(program==='service'&&i>1&&i<8) {
      panel(g,face,[w,crown-.13,.246],[0,(crown+.13)/2,.028],m.dark);
      const teeth=Math.ceil(w/.289);
      for(let j=0;j<teeth;j++) {
        const x=w*((j+.5)/teeth-.5);
        panel(g,face,[.102,crown-.213,.241],[x,(crown+.21)/2,.231],m.brass);
        panel(g,face,[.038,crown-.258,.028],[x,(crown+.21)/2,.351],m.gold);
      }
      panel(g,face,[w-.15,.081,.24],[0,.205,.276],m.warm);
    } else {
      skin(g,[p,q],.147,4.61,m,seed+2*i,2.54,program==='pool'?'open':program==='annex'||program==='cafe');
      if(program!=='terrace'&&program!=='cafe') skin(g,[p,q],5.06,crown,m,seed+2*i+19,2.54,program==='annex');
      else panel(g,face,[w+.008,.068,.426],[0,5.086,.087],m.trim);
    }
    panel(g,face,[w+.005,.452,.29],[0,4.835,.049],m.reveal);
    panel(g,face,[w+.008,.046,.332],[0,5.047,.087],m.gold);
    if(leading) blade(g,move(face,w/2),.122,program==='terrace'||program==='cafe'?5.034:crown,m,.37,.541);
  }
}

export function podium(g: CityGeometry,m: Paint) {
  g.extrude({points:ring},-.19,.337,m.reveal);
  const inner=offset(ring,-.411);
  const west=ring.indexOf(westReturn[0]),east=west-1;
  const uDeck: Plan=[...inner.slice(west),...inner.slice(0,east+1),[15.74,-4.02],[-15.74,-4.02]];
  g.extrude({points:uDeck},4.552,.52,m.soffit);
  const apronEdge=[vaultOpening[0],...endBend,...terraceBend];
  const apron=[...apronEdge,...upperLink.slice(0,-1).reverse(),vaultOpening[1]];
  g.extrude({points:apron},4.638,.442,m.soffit);
  g.extrude({points:apron},5.072,.018,m.paving);
  rail(g,apronEdge,5.091,m);
  const upper=offset(upperRing,.697);
  slab(g,upper,floorY(0),.574,m);
  g.extrude({points:upperRing},floorY(0)-.042,.023,m.roof);
  wall(g,offset(upperRing,.556),crown+.094,crown+.128,m.warm);
  huangpuRoad(g,m);
  canopy(g,m,ring,ring.indexOf(entryBend.at(-1)!),ring.indexOf(eastBend.at(-1)!));
  entrance(g,m);
  riversideClub(g,m,eastRoof);
  ballroom(g,m);
  riverPiers(g,m);
  // The three west bays retain their framing. The pool owns the new clear glazing.
  wrap(g,[westReturn.at(-1)!,westBend[0]],3,111,m,'pool');
  wrap(g,westReturn,2,132,m);
  wrap(g,[eastBend.at(-1)!,vaultOpening[0]],7,169,m,'service');
  wrap(g,[vaultOpening[0],endBend[0]],2,183,m,'terrace');
  wrap(g,[vaultOpening[0],vaultOpening[1]],1,211,m,'upper');
  wrap(g,upperLink,2,203,m,'upper');
  wrap(g,endBend,2,188,m,'terrace');
  wrap(g,[endBend.at(-1)!,terraceBend[0]],3,196,m,'terrace');
  wrap(g,terraceBend,4,201,m,'cafe');
  wrap(g,link,3,214,m,'annex');
  diningBay(g,m,[...terraceBend,...link.slice(1)],.173,4.487,7);
  diningBay(g,m,link,5.094,crown-.074,3);
}
