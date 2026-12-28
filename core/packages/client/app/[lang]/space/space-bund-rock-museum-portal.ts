import * as THREE from 'three';
import { localFace, ribbon, type Face, type Plan } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { arc, half, north, pair, range, street as f, type Kit, type Mat } from './space-bund-rock-museum-kit';

const pitch = 2.095, radius = .742, spring = 2.695, sill = .54;
const octagon = (x: number, y: number, r: number) => arc(x,y,r,Math.PI/8,15*Math.PI/8,7);

// The octagonal openings have a pierced metal gua grille over the glass.
// Use the three individual yao on each of the eight sides, not a decal.
export function lattice(k: Kit, face: Face, x: number, y: number) {
  const { cut, sheet, band, box, g, m } = k;
  sheet(face,x,y,-.159,.938,.938,m.glass);
  cut(face,octagon(x,y,.47),-.128,.047,m.black,[octagon(x,y,.436)]);
  const ring = (r: number, w: number, z: number, mat: Mat) => {
    for (const a of [0,Math.PI]) band(face,x,y,z,r,w,.028,a,a+Math.PI-.002,16,mat);
  };
  ring(.213,.02,-.081,m.zinc);
  for (const s of pair) {
    const start = s>0 ? -Math.PI/2 : Math.PI/2;
    band(face,x,y+.109*s,-.074,.101,.014,.025,start,start+Math.PI,14,m.zinc);
  }
  const trigrams = [7,3,5,1,0,4,2,6];
  for (const [i,bits] of trigrams.entries()) {
    const theta=i*Math.PI/4, c=Math.cos(theta), s=Math.sin(theta);
    const at:Face=(u,v,t)=>face(x+u*c-v*s,y+u*s+v*c,t);
    const a=theta+Math.PI/8, cs=Math.cos(a), sn=Math.sin(a);
    const between:Face=(u,v,t)=>face(x+u*cs-v*sn,y+u*sn+v*cs,t);
    box(between,0,.331,-.081,.019,.235,.033,m.zinc);
    for(const j of range(3)) {
      const level=.263+.055*j, w=2*level*Math.tan(Math.PI/8)-.003;
      if (bits & (1<<j)) box(at,0,level,-.063,w,.018,.024,m.zinc);
      else for(const hand of pair) box(at,hand*(w+.042)/4,level,-.063,(w-.042)/2,.018,.024,m.zinc);
    }
    g.add(new THREE.SphereGeometry(.011,6,4),m.brass,at(0,.411,-.076));
  }
}

function wireGate(k: Kit, x: number) {
  const {box,line,g,m} = k;
  // The outer gates remain shut. The middle pair turns in behind the
  // reveals. The lower lip of the curved rail stops over the lock.
  for (const s of pair) {
    const face: Face = x===0 ? localFace(s*.686,-.18,s*Math.PI/2) : localFace(x,-.155,0);
    const at: Face = (u,y,t)=>face(x===0?u-.696*s:u,y,t);
    const high = (u:number)=>2.665-Math.sqrt(.722**2-u*u);
    const path:Plan = range(13).map(j=>[s*(.01+.688*j/12),high(.01+.688*j/12)]);
    line(at,path,-.021,.043,.042,m.zinc);
    box(at,.354*s,.685,.001,.695,.046,.047,m.black);
    for (const u of [.013,.693]) box(at,s*u,(high(u)+.657)/2,0,.034,high(u)-.65,.051,m.black);
    for (const j of range(6)) {
      const u=.105+j*.098;
      box(at,s*u,(high(u)+.69)/2,0,.0175,high(u)-.69,.027,m.black);
    }
    for (const y of [.822,2.14]) {
      box(at,s*.711,y,-.012,.076,.104,.056,m.black);
      k.cyl(at(s*.714,y,.02),.021,.118,m.zinc);
    }
    box(at,.052*s,1.692,.028,.083,.107,.021,m.black);
    if(x!==0 && s<0) {
      box(at,.023,1.701,.044,.131,.022,.018,m.zinc);
      g.add(new THREE.TorusGeometry(.037,.008,5,14),m.black,at(.015,1.673,.061));
      box(at,.014,1.625,.058,.052,.063,.027,m.black);
    }
  }
}

function doors(k: Kit, x:number) {
  const { box, sheet, g, m, cut, cyl } = k;
  // A vaulted passage runs the full distance from gate to the black
  // timber doors. A single transparent plane spans each glazed leaf.
  cut(f,arc(x,spring,radius+.007,Math.PI,0,24),-1.355,.064,m.relief,[],
    x===0?{x,y:1.73,across:2.42,rise:-2.4}:undefined);
  box(f,x,2.665,-1.283,1.495,.086,.122,m.black);
  box(f,x,.584,-1.221,1.492,.024,.196,m.brass);
  for(const s of pair) box(f,x+.698*s,1.61,-1.26,.108,2.118,.145,m.black);
  const leaves = x===0?2:1;
  const w = 1.312 / leaves;
  for(const j of range(leaves)) {
    const a = x + (j-(leaves-1)/2)*w;
    sheet(f,a,1.61,-1.242,w-.079,1.933,m.glass);
    for (const s of pair) box(f,a+s*(w-.055)*.5,1.612,-1.243,.05,2.025,.078,m.black);
    for (const y of [.66,1.13,1.64,2.155,2.575])
      box(f,a,y,-1.238,w-.072,y<.8?.135:.042,.087,m.black);
    for(const s of pair) box(f,a+s*(w-.102)*.5,1.633,-1.196,.011,1.943,.009,m.zinc);
    const grip=a+(j===0?1:-1)*(w/2-.115);
    for (const y of [1.05,1.953]) box(f,grip,y,-1.141,.024,.032,.11,m.brass);
    cyl(f(grip,1.504,-1.09),.017,.978,m.brass);
  }
  if(x===0) {
    cyl(f(0,3.144,-1.037),.019,.589,m.black);
    cyl(f(0,2.878,-1.037),.057,.071,m.black);
    g.add(new THREE.SphereGeometry(.121,14,10),m.light,f(0,2.763,-1.037));
  }
  wireGate(k,x);
}

function identity(k: Kit, x: number) {
  const {box,print,line,m} = k;
  box(f,x,1.273,.019,1.386,.554,.045,m.ink);
  // Single-line RAM monogram on the two enamel plaques.
  const monogram:Plan[] = [
    [[-.299,-.091],[-.299,.091],[-.188,.091],[-.161,.079],[-.148,.048],[-.159,.016],[-.19,.001],[-.299,.001]],
    [[-.205,.001],[-.142,-.092],[-.064,.091],[.01,-.092],[.01,.091],[.088,-.092],[.164,.091],[.164,-.091]],
  ];
  for (const [i,points] of monogram.entries())
    line(f,points.map(([u,v])=>[x+1.155*(u+.067),1.366+v]),.0415+i*.001,.013,.004,m.ivory);
  print(f,labels.bundRockbundMuseum,x,1.196,.047,.57,.047,m.ivory);
  print(f,'ROCKBUND ART MUSEUM',x,1.107,.047,.79,.041,m.ivory);
  for(const s of pair) box(f,x+.521*s,1.289,.043,.016,.014,.007,m.basin);
}

function fittings(k: Kit) {
  const { box, cyl, print, g, m } = k;
  // The municipal plaque is by the right arch. No speculative exhibition
  // dates or stand-alone tenant name on the original stonework.
  box(f,3.503,2.205,.021,.535,.465,.057,m.zinc);
  box(f,3.503,2.205,.052,.512,.442,.019,m.chalk);
  print(f,labels.bundHistoricBuilding,3.503,2.334,.066,.421,.039,m.ink);
  print(f,labels.bundAsiaticSociety,3.503,2.22,.066,.279,.034,m.ink);
  print(f,'1932',3.503,2.113,.066,.099,.025,m.ink);
  for(const x of [3.282,3.724]) for(const y of [2.396,2.014])
    g.add(new THREE.SphereGeometry(.011,7,4),m.brass,f(x,y,.066));
  // Two wall-mounted fire service connections and their capped outlets.
  for(const x of [4.775,5.759]) {
    cyl(f(x,.165,.168),.071,.346,m.oxide);
    for(const y of [.079,.29,.374]) cyl(f(x,y,.168),.095,.035,m.oxide);
    cyl(f(x,.417,.168),.049,.098,m.oxide);
    cyl(f(x,.476,.168),.037,.031,m.brass);
    g.beam(f(x-.138,.321,.168),f(x+.138,.321,.168),.116,m.oxide,.116,true);
    for(const s of pair) {
      g.beam(f(x+s*.106,.321,.164),f(x+s*.146,.321,.161),.147,m.oxide,.147,true);
      g.beam(f(x+s*.141,.321,.165),f(x+s*.16,.321,.165),.105,m.zinc,.105,true);
    }
  }
  box(f,6.006,3.291,.039,.15,.154,.087,m.chalk);
  box(f,6.006,3.291,.223,.083,.085,.347,m.chalk);
  cyl(f(6.006,3.242,.374),.095,.114,m.chalk,.073);
  g.add(new THREE.SphereGeometry(.076,10,6),m.ink,f(6.006,3.191,.374));
}

export function portal(k: Kit) {
  const {box,cut,g,m} = k;
  const path: Plan = [[-half,sill]];
  for (const x of [-pitch,0,pitch]) {
    const arch = (r:number):Plan=>[[x-r,sill], ...arc(x,spring,r,Math.PI,0,24), [x+r,sill]];
    const lip=arch(radius+.016), jamb=arch(radius);
    path.push(...lip);
    // The arris is rounded off by a shallow bevel. Continue the reveals
    // through the arch to the door, so the iron gates sit inside the stone.
    const reveal=jamb.map(([u,v])=>f(u,v,-.021));
    ribbon(g,lip.map(([u,v])=>f(u,v)),reveal,m.trim);
    ribbon(g,reveal,jamb.map(([u,v])=>f(u,v,-1.287)),m.stone);
    for(const s of pair) for(const a of [.446,1.032,1.411]) {
      const reach=a<.5?1.083:a<1.1?1.112:1.059;
      k.line(f,[radius+.016,reach].map(r=>[x+s*r*Math.cos(a),spring+r*Math.sin(a)]),
        -.004,.006,.007,m.relief);
    }
    for (const j of range(3)) {
      const y=.18*j+.09, step=.606-j*.269;
      box(f,x,y,(step-1.348)/2,1.485,.1795,step+1.348,m.trim);
      box(f,x,y+.061,step-.012,1.466,.043,.038,m.chalk);
    }
    doors(k,x);
  }
  path.push([half,sill],[half,4.142],[-half,4.142]);
  cut(f,path,-1.312,1.312,m.stone,pair.map(s=>octagon(4.538*s,2.383,.468)));
  for (const s of pair) {
    box(f,4.52*s,.237,-.603,3.36,.605,1.266,m.trim);
    for(const u of [pitch/2,1.5*pitch]) box(f,s*u,.242,-.322,.598,.61,1.907,m.trim);
    lattice(k,f,s*4.538,2.383);
    identity(k,s*4.538);
  }
  // The return has a third pierced window in the north elevation.
  lattice(k,north,-1.896,2.383);
  box(f,0,4.304,-.611,2*half+.048,.327,1.306,m.trim);
  box(f,0,4.467,-.432,2*half+.042,.052,.971,m.chalk);
  fittings(k);
}
