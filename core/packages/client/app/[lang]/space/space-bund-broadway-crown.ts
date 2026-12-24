import * as THREE from 'three';
import { belt, front, localFace, panel, sides as walk, type Face, type Plan } from './space-shanghai-block';
import { backset, cladding, elbow, mirrored, opening, sides, storey, type House } from './space-bund-broadway-wall';

export function drums(h: House) {
  const {g,brick,ledge,bronze,copper}=h;
  const low=storey(16), cap=64.18;
  for (const dir of sides) {
    const centre=dir*elbow;
    const plan: Plan=Array.from({length:8},(_,i) => {
      const a=(i+.5)*Math.PI/4;
      return [centre+3.132*Math.cos(a),3.132*Math.sin(a)];
    });
    walk(plan,(a,b,i,w) => {
      const f=front(a,b);
      const start=i<1 || i>5 ? dir<0 : i>1 && i<5 && dir>0;
      const bottom=start ? storey(17) : low;
      const slit=i%2===0 ? .31 : .225;
      cladding(h,f,brick,-w/2,-slit,bottom,cap);
      cladding(h,f,brick,slit,w/2,bottom,cap);
      for (const n of [17,18]) {
        if (start && n===17) continue;
        const y=storey(n-1);
        cladding(h,f,brick,-slit,slit,y,y+.68);
        cladding(h,f,brick,-slit,slit,y+2.78,storey(n));
        opening(h,f,[0,2*slit],y+.68,y+2.78,n,'slit');
        cladding(h,f,h.glass,-slit,slit,y+.68,y+2.78,-.127);
        panel(g,f,[2*slit+.059,.087,.263],[0,y+.647,-.013],ledge);
        for (const side of sides) {
          panel(g,f,[.042,2.106,.068],[side*(slit-.02),y+1.73,-.092],h.frame);
        }
        panel(g,f,[2*slit,.082,.088],[0,y+2.21,-.072],bronze);
      }
      cladding(h,f,brick,-slit,slit,storey(18),cap);
      for (const s of sides) {
        panel(g,f,[.124,cap-bottom,.135],[s*(slit+.061),(bottom+cap)/2,.024],brick);
      }
      for (let j=0;j<5;j++) panel(g,f,[2*slit+.04,.087,.176],[0,63.337+j*.145,.063],ledge);
      if (!start) {
        panel(g,f,[.256,.192,.133],[0,low+.132,.248],copper);
        panel(g,f,[.186,.04,.105],[0,low+.231,.248],h.lamp);
      }
    });
    belt(g,plan,cap,.127,.25,ledge,-.08);
    belt(g,plan,cap-.135,.047,.169,bronze,.016);
    g.extrude({points:plan},cap-.07,.058,copper);
    g.box([1.42,.179,1.13],[centre,cap+.057,0],bronze);
    for (let n=-4;n<=4;n++) g.box([.084,.065,.993],[centre+n*.143,cap+.154,0],copper);
  }
}

// Mineral vents flank the central window pair. The recessed square and
// fluted banner sit above it, between two ranks of vertical fins.
function banner(h: House, f: Face, w: number, vents: boolean) {
  const {g,brick,ledge,bronze,stone,lamp}=h;
  const bottom=storey(19), line=storey(20);
  const half=w/2;
  cladding(h,f,brick,-half,half,line,76.061);
  let left=-half;
  const slots=mirrored([[.686,1.071,2],[4.785,1.071,2],[6.157,1.071,2]]);
  for (const [x,span,n] of slots) {
    const u=x-span/2, v=x+span/2, grille=Math.abs(x)>2;
    cladding(h,f,brick,left,u,bottom,line);
    const sill=grille ? bottom+.15 : bottom+.812;
    const head=grille ? line-.139 : line-.625;
    cladding(h,f,brick,u,v,bottom,sill);
    cladding(h,f,brick,u,v,head,line);
    opening(h,f,[x,span,n],sill,head,20,grille?'slit':'room');
    if (grille) {
      panel(g,f,[span-.032,head-sill,.123],[x,(sill+head)/2,-.054],h.frame);
      for (let i=-1;i<=1;i++) {
        panel(g,f,[.036,head-sill,.126],[x+i*.294,(sill+head)/2,.093],bronze);
      }
      for (let i=0;i<=8;i++) {
        panel(g,f,[span+.026,.147,.17],[x,sill+.092+i*.369,.036],ledge);
      }
    }
    left=v;
  }
  cladding(h,f,brick,left,half,bottom,line);
  for (const d of sides) {
    panel(g,f,[2.527,3.48,.298],[d*2.742,bottom+1.74,.138],brick);
    panel(g,f,[.104,3.55,.352],[d*1.47,bottom+1.775,.141],ledge);
    for (let i=0;i<6;i++) {
      const pitch=(half-1.89)/6;
      const u=d*(1.89+(i+.5)*pitch);
      panel(g,f,[pitch-.034,1.944,.291],[u,75.387,.119],ledge);
      panel(g,f,[.163,1.983,.173],[u,75.407,.284],h.copper);
      for (const y of [74.864,75.389,75.914]) panel(g,f,[.179,.059,.183],[u,y,.309],stone);
    }
  }
  panel(g,f,[w,.126,.312],[0,74.37,.064],bronze);
  panel(g,f,[w-.26,.039,.074],[0,74.296,.143],lamp);
  panel(g,f,[w+.075,.114,.448],[0,76.354,.053],stone);
  const width=vents ? 3.836 : 3.74;
  panel(g,f,[width,4.95,.68],[0,74.176,.303],h.frame);
  for (let j=0;j<8;j++) {
    const y=71.955+.623*j;
    panel(g,f,[width+.106,.383,.256],[0,y,.717],stone);
    panel(g,f,[width+.108,.052,.22],[0,y-.206,.687],bronze);
  }
  panel(g,f,[.59,.714,.26],[0,73.596,.793],bronze);
  panel(g,f,[.386,.51,.042],[0,73.596,.938],h.lacquer);
  panel(g,f,[.167,.191,.043],[0,73.596,.966],h.brass);
  panel(g,f,[width+.14,.124,1.005],[0,76.638,.454],stone);
}

export function crown(h: House) {
  const {g,copper,bronze,steel}=h;
  for (const s of sides) {
    banner(h,localFace(0,s*backset,s===1?0:Math.PI),16.2,true);
    banner(h,localFace(s*8.1,0,-s*Math.PI/2),2*backset,false);
  }
  g.box([16.19,.189,17.471],[0,75.961,0],h.pavers);
  // Recessed maintenance roof, roof hatch, grilles and rainwater drainage.
  for (const side of sides) {
    g.box([.044,.048,15.84],[side*7.67,76.076,0],bronze);
    g.box([15.4,.048,.044],[0,76.075,side*7.91],bronze);
    for (let i=-5;i<=5;i++) {
      g.box([.043,.031,1.163],[side*6.283,76.069,i*1.285],copper);
    }
    for (const v of sides) {
      const x=3.61*side, z=v*3.61;
      g.box([3.318,.234,2.41],[x,76.147,z],bronze);
      g.box([3.186,.079,2.225],[x,76.293,z],h.reveal);
      for (let k=-6;k<=6;k++) g.box([.137,.073,2.106],[x+k*.234,76.354,z],copper);
      for (const a of sides) {
        g.box([3.153,.064,.052],[x,76.396,z+a*.593],bronze);
        g.box([.038,.056,3.014],[x+.778*a,76.084,v*6.338],copper);
      }
      g.add(new THREE.CylinderGeometry(.18,.18,.064,10),steel,[side*7.32,76.08,v*7.57]);
    }
  }
  g.box([1.71,.21,1.38],[.82,76.16,-.71],bronze);
  g.box([1.54,.053,1.24],[.82,76.29,-.71],steel);
  for (const x of [.32,1.32]) g.box([.102,.094,.174],[x,76.341,-1.278],bronze);
}
