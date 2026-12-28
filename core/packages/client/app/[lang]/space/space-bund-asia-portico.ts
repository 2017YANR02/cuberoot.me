import * as THREE from 'three';
import { onFace, ribbon, type Face, type Point } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { arc, each, inset, rect, sides, type Yard } from './space-bund-asia-masonry';
import { sash, tympanum } from './space-bund-asia-street';

// A flared abacus sits above two inward-turning volutes. The four columns
// below each entrance hood and the six on each high loggia share the order.
export function ionic(k: Yard, f: Face, x: number, z: number, bottom: number, top: number, r: number) {
  const {m,box,turn,g} = k;
  const neck = top-.507;
  turn(f,x,bottom,z,[
    [r*1.33,-.019],[r*1.33,.096],[r*1.20,.126],[r*1.245,.164],[r*1.225,.198],
    [r*1.046,.223],[r,.277],[r*.936,neck-bottom],[r*1.085,neck-bottom+.057],
    [r*.978,neck-bottom+.121],[r*1.162,neck-bottom+.234],[r*1.192,neck-bottom+.368],
  ],m.shaft,16);
  box(f,x,top-.172,z,r*2.533,.233,r*2.316,m.cut);
  box(f,x,top-.026,z,r*2.689,.095,r*2.734,m.lip);
  for (const side of sides) {
    const u=x+side*r*.90, y=top-.237;
    onFace(g,f,new THREE.CylinderGeometry(.151,.151,r*2.718,12)
      .rotateX(Math.PI/2).translate(u,y,z),m.lip);
    const scroll = (w:number,sign=1) => each(18).map(i=>{
      const t=i*.46, radius=.137-i*.0062+w;
      return f(u+side*radius*Math.sin(t),y+radius*Math.cos(t),z+sign*(r*1.36+.004));
    });
    ribbon(g,scroll(side*.0115),scroll(-side*.0115),m.joint);
    if (bottom>0) ribbon(g,scroll(-side*.0115,-1),scroll(side*.0115,-1),m.joint);
    for (const dx of [.05,.152]) {
      k.bar(f,x+side*dx,y+.034,z+1.126*r,.047,.155,.057,m.lip);
    }
  }
}

// The vault is a stone barrel over an open doorway. Its projecting lip
// follows a circular segment with a dentilled soffit and a central drop.
function hood(k: Yard, f: Face) {
  const {m,box,slab,g} = k;
  const cy = 6.959, inner = 3.904, a = 1.068;
  const edge = (r:number,z:number) => arc(0,cy,r,-a,a,24).map(([x,y])=>f(x,y,z));
  const back=inset-.013;
  ribbon(g,edge(inner,1.343),edge(inner,back),m.cut);
  ribbon(g,edge(4.295,back),edge(4.295,1.559),m.granite);
  for (const [r0,r1,z,mat] of [
    [inner,3.976,1.447,m.lip],[3.976,4.069,1.493,m.granite],
    [4.069,4.175,1.566,m.cut],[4.175,4.219,1.59,m.joint],[4.219,4.295,1.663,m.lip],
  ] as const) {
    slab(f,[...arc(0,cy,r0,-a,a,24),...arc(0,cy,r1,a,-a,24)],z-.104,.104,mat);
  }
  // Close the springing returns and the back of the arch as seen from
  // above the third-floor balustrade.
  const rings = (r:number) => arc(0,cy,r,-a,a,24).map(([x,y])=>f(x,y,back));
  ribbon(g,rings(inner),rings(4.295),m.granite);
  for (const s of sides) {
    const x = Math.sin(a)*s, y = Math.cos(a);
    const ends = (z:number)=>[f(x*inner,cy+y*inner,z),f(x*4.295,cy+y*4.295,z)];
    ribbon(g,ends(s<0?1.49:back),ends(s<0?back:1.49),m.cut);
  }
  for (let j=-7;j<=7;j++) {
    const t=j*.139;
    const p = (dt:number,r:number):Point => [Math.sin(t+dt)*r,cy+Math.cos(t+dt)*r];
    if (j!==0) {
      slab(f,[p(-.038,3.922),p(.038,3.922),p(.029,3.763),p(-.029,3.763)],.953,.481,m.cut);
      slab(f,[p(-.046,3.921),p(.046,3.921),p(.041,3.881),p(-.041,3.881)],-.594,.171,m.granite);
    } else {
      for (const sign of sides) {
        box(f,sign*.294,cy+3.871,.433,.087,.093,1.85,m.granite);
      }
    }
  }
  // A second shallow arch is visible inside the vault, behind the smaller
  // pediment of the fanlight. Keep the painted soffit between the two.
  const r=1.312, spring=8.418;
  const vault = arc(0,cy,inner,-a,a,24);
  slab(f,[[vault[0][0],8.396],...vault,[vault.at(-1)![0],8.396]],inset-.051,.076,m.stucco);
  slab(f,arc(0,spring,r),inset+.028,.069,m.shade);
  slab(f,[...arc(0,spring,r),...arc(0,spring,r+.56).reverse()],inset+.064,.153,m.granite);
  for (const [w,z,d,mat] of [[.357,.082,.379,m.cut],[.216,.461,.093,m.lip],[.078,.554,.057,m.cut]] as const) {
    slab(f,[[-w,10.697],[w,10.697],[w*.55,9.319],[-w*.55,9.319]],inset+z,d,mat);
  }
}

function cartouche(k: Yard,f: Face) {
  const {m,box,slab,g} = k;
  const z = .182;
  // The rectangular stone tablet above the doors has a blank centre,
  // hanging leaf mouldings and a folded garland across its top.
  box(f,0,4.572,-.094,1.48,1.821,.547,m.granite);
  box(f,0,4.588,z,.941,1.741,.084,m.cut);
  box(f,0,4.588,z+.045,.827,1.602,.036,m.stucco);
  box(f,0,5.514,-.051,1.701,.142,.614,m.lip);
  for (const s of sides) {
    box(f,s*.578,4.56,z+.017,.245,1.803,.109,m.cut);
    for (const i of each(6)) {
      const x=s*.582, y=3.914+i*.249;
      // Tapered carved leaves in the vertical channels.
      for (const hand of sides) {
        const a=hand*.113;
        slab(f,[[x,y-.102],[x+a*.233,y+.077],[x+a,y+.128],[x+a*.765,y-.001]],
          z+.062,.076,m.lip);
      }
      onFace(g,f,new THREE.OctahedronGeometry(.061).scale(1,.879,.64).translate(x,y,z+.141),m.granite);
    }
    const fold = (dy:number) => each(10).map(i=>f(s*(.06+.076*i),
      5.478+dy-.119*Math.sin(Math.PI*i/9)-i*.016,z+.123));
    ribbon(g,fold(s*.043),fold(-s*.043),m.lip);
    const curl=(w:number)=>each(17).map(i=>{
      const t=i*.448-.19, r=.163-i*.0077+w;
      return f(s*(.223-r*Math.sin(t)),3.798+r*Math.cos(t),z+.097);
    });
    ribbon(g,curl(-s*.024),curl(s*.024),m.lip);
    for (const y of [3.743,5.293]) {
      onFace(g,f,new THREE.CylinderGeometry(.118,.118,.121,12).rotateX(Math.PI/2).translate(s*.61,y,z+.101),m.cut);
      onFace(g,f,new THREE.TorusGeometry(.081,.018,4,10).translate(s*.61,y,z+.157),m.lip);
    }
  }
  slab(f,[[-.12,5.491],[.12,5.491],[.102,5.301],[0,5.211],[-.102,5.301]],z+.042,.132,m.cut);
}

// A diamond lattice is set into each door leaf. In the current museum
// photographs the leaves stand open, just inside the stone jambs.
function gate(k: Yard,f: Face,side: number) {
  const {m,g,bar,box}=k;
  const leaf: Face=(u,y,d=0)=>f(side*(1.034-d),y,-1.216+side*u);
  box(leaf,0,1.719,-.026,1.036,3.269,.071,m.iron);
  for (const j of each(10)) bar(leaf,0,.219+j*.335,.005,.959,.023,.031,m.brass);
  for (const j of each(3)) bar(leaf,(j-1)*.425,1.727,.008,.027,3.095,.038,m.brass);
  for (const u of [-.2125,.2125]) {
    for (const j of each(9)) {
      const y=.3865+j*.335;
      const points=(d:number)=>[
        leaf(u,y+d,.025),leaf(u+d,y,.025),leaf(u,y-d,.025),leaf(u-d,y,.025),leaf(u,y+d,.025),
      ];
      ribbon(g,points(.167),points(.131),m.brass);
    }
  }
  box(leaf,-side*.433,1.227,.061,.071,.616,.053,m.brass);
  box(leaf,-side*.427,1.227,.107,.033,.521,.054,m.lip);
}

function vestibule(k: Yard, f: Face, river: boolean) {
  const {m,box,turn,pane,beam,g,skin} = k;
  // Only the view through the open gate is reconstructed. The inner screen
  // closes the sightline, so the two shallow lobbies never meet inside.
  const end = -5.17;
  box(f,0,.002,-1.921,3.615,.066,5.63,m.roof);
  box(f,0,.047,-3.572,3.55,.061,6.104,m.cut);
  box(f,0,.076,-3.247,1.791,.016,3.807,m.cream);
  box(f,0,.076,-.836,1.964,.033,1.27,river?m.granite:m.red);
  box(f,0,3.442,-2.954,3.563,.134,4.529,m.cream);
  for (const s of sides) {
    box(f,s*1.775,1.729,-3.162,.184,3.414,4.312,m.cream);
    box(f,s*1.651,.166,-3.593,.111,.188,3.237,m.granite);
    box(f,s*1.574,3.136,-3.472,.238,.165,3.475,m.cut);
    box(f,s*1.483,3.226,-3.451,.329,.091,3.512,m.lip);
    box(f,s*1.385,1.754,-.844,.665,3.517,.705,m.granite);
    box(f,s*1.064,1.695,-.617,.082,3.307,.344,m.brass);
    gate(k,f,s);
    turn(f,s*1.33,-.035,-3.836,[[.242,0],[.242,.192],[.167,.248],[.167,3.131],[.239,3.247],[.24,3.41]],m.lip,12);
  }
  // The second opening in the foyer is visible from the pavement. Its
  // pale returns and the warm strip above it survive the museum refit.
  skin(f,rect(0,-.033,3.481,3.629),[rect(0,.062,2.559,1.784)],end,1.367,m.cream,m.granite);
  pane(f,0,1.32,end-1.337,1.806,2.534,m.glass);
  box(f,0,2.649,end+.049,2.175,.192,.178,m.stucco);
  box(f,0,2.564,end-.211,1.629,.041,.127,m.light);
  for (const s of sides) {
    box(f,s*.973,1.305,end+.057,.181,2.531,.17,m.stucco);
    pane(f,s*.728,1.294,end-1.312,.263,2.407,m.lit);
    box(f,s*.578,1.294,end-1.299,.044,2.415,.067,m.brass);
  }
  for (const x of [-1.25,1.25]) box(f,x,3.326,-2.972,.084,.056,4.183,m.light);
  // Stepped crystal pendant visible just behind the transom in both doors.
  const lampZ = -1.93;
  turn(f,0,3.093,lampZ,[[.395,0],[.426,.025],[.427,.048],[.398,.084]],m.brass,16);
  turn(f,0,3.101,lampZ,[[.401,0],[.431,.033],[.407,.059]],m.light,16);
  turn(f,0,2.786,lampZ,[[.033,0],[.123,.084],[.11,.133],[.246,.161],[.095,.263],
    [.024,.334],[.024,.598]],m.brass,12);
  for (const i of each(9)) {
    const t=2*Math.PI*i/9, x=.457*Math.cos(t), z=.457*Math.sin(t);
    beam(f,[0,2.973,lampZ],[x,3.127,lampZ+z],.019,m.brass);
    beam(f,[x,3.127,lampZ+z],[x*.73,2.96,lampZ+z*.73],.014,m.brass);
    g.add(new THREE.OctahedronGeometry(.078).scale(.82,1.41,.82),m.light,f(x,3.125,lampZ+z));
    g.add(new THREE.OctahedronGeometry(.058).scale(.64,1.62,.64),m.light,f(x*.73,2.96,lampZ+z*.73));
  }
}

function plaques(k: Yard, f: Face, river: boolean) {
  const {m,g,box,label,pane} = k;
  const street = river ? labels.bundZhongshan : labels.bundYanan;
  const plate = river ? -1 : 1;
  const px = plate*7.014;
  box(f,px,1.981,inset+.045,.44,.302,.07,m.enamel);
  label(f,street,px,2.065,inset+.086,.359,.066,m.white);
  label(f,river?'1':'2',px,1.933,inset+.086,.112,.14,m.white);
  // Enamel plaques with four corner bolts and a circular conservation
  // seal. The freestanding bronze panel is on Zhongshan Road only.
  for (const s of sides) {
    const x = s*9.118;
    box(f,x,1.744,.047,.801,.529,.077,m.white);
    for (const y of [1.542,1.948]) for (const dx of [-.338,.338]) {
      onFace(g,f,new THREE.CircleGeometry(.011,8).translate(x+dx,y,.094),m.iron);
    }
    if (s<0) {
      onFace(g,f,new THREE.RingGeometry(.017,.032,12).translate(x,1.946,.094),m.brass);
      label(f,labels.bundNationalHeritage,x,1.896,.094,.426,.034,m.iron);
      pane(f,x,1.867,.094,.571,.006,m.brass);
      label(f,labels.bundHeritage,x,1.794,.094,.307,.033,m.iron);
      label(f,labels.bundAsia,x,1.733,.094,.403,.051,m.iron);
    } else {
      label(f,labels.bundJiushiCenter,x,1.756,.093,.679,.067,m.iron);
    }
  }
  if (river) {
    const x=8.182;
    box(f,x,1.003,.647,1.814,2.048,.286,m.cut);
    box(f,x,1.047,.79,1.67,1.811,.024,m.brass);
    label(f,labels.bundAsia,x,1.489,.814,.816,.139,m.iron);
    box(f,x,1.317,.812,1.225,.014,.013,m.cut);
    label(f,labels.bundHeritage,x,1.123,.815,1.031,.106,m.iron);
    box(f,x,.087,.639,1.931,.208,.384,m.zinc);
  }
}

export function portico(k: Yard, f: Face, river: boolean) {
  const {m,box,turn,slab} = k;
  vestibule(k,f,river);
  for (const s of sides) {
    for (const u of [2.424,3.418]) ionic(k,f,s*u,.416,0,7.079,.363);
    box(f,s*2.92,7.605,.385,1.971,1.121,2.073,m.granite);
    box(f,s*2.921,7.147,.395,2.118,.117,2.15,m.cut);
    box(f,s*2.921,7.287,.397,2.011,.127,2.147,m.cut);
    box(f,s*2.92,7.467,.409,2.077,.103,2.143,m.lip);
    box(f,s*2.92,7.652,.381,2.165,.139,2.211,m.cut);
    for (const i of each(14)) k.bar(f,s*2.92+(i-6.5)*.137,8.047,1.391,.068,.121,.093,m.lip);
    box(f,s*2.918,8.176,.414,2.167,.148,2.232,m.cut);
    box(f,s*2.918,8.292,.424,2.331,.137,2.287,m.lip);
    box(f,s*2.918,8.413,.437,2.396,.111,2.329,m.granite);
    for (let i=0;i<5;i++) {
      box(f,s*2.922+(i-2)*.48,8.593,.673,.239,.281,2.061,m.cut);
    }
    box(f,s*2.916,8.759,.531,2.777,.143,2.574,m.granite);
    box(f,s*2.915,8.881,.517,2.921,.127,2.762,m.lip);
    turn(f,s*1.296,-.048,inset+.294,[[.288,0],[.288,.116],[.231,.169],[.196,.207],
      [.176,3.111],[.225,3.162],[.252,3.281],[.275,3.374]],m.shaft,14);
    box(f,s*1.296,3.382,inset+.291,.603,.161,.588,m.cut);
    box(f,s*.961,6.461,inset+.125,.254,2.609,.326,m.cut);
    box(f,s*1.024,6.506,inset+.297,.123,2.781,.137,m.lip);
    for (const y of [5.283,7.68]) box(f,s*.983,y,inset+.168,.347,.144,.53,m.cut);
  }
  box(f,0,3.472,inset+.143,3.119,.201,.614,m.cut);
  box(f,0,3.626,inset+.143,3.218,.101,.671,m.lip);
  box(f,0,3.977,inset+.061,3.42,.647,.562,m.granite);
  box(f,0,4.336,inset+.086,3.676,.176,.716,m.cut);
  for (const i of each(18)) box(f,(i-8.5)*.181,4.163,inset+.354,.09,.151,.116,m.lip);
  box(f,0,4.47,inset+.093,3.822,.143,.792,m.lip);
  slab(f,[[-1.34,4.528],[1.34,4.528],[1.085,5.184],[-1.085,5.184]],inset,.339,m.cut);
  box(f,0,5.184,inset+.174,2.591,.156,.51,m.lip);
  sash(k,f,0,5.247,7.69,1.614,inset-.304,null,2,2);
  box(f,0,7.755,inset+.078,2.255,.164,.467,m.granite);
  tympanum(k,f,0,7.868,inset+.057,1.312);
  hood(k,f);
  cartouche(k,f);
  plaques(k,f,river);
}
