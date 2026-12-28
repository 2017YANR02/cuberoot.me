import { type Face, type Plan } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { apron,deck,easternLimit,first,local,rail,rod,second,section,signs,street,
  type Basin,type Yard } from './space-shanghai-bund-yangpu-dock-kit';

// The original 2 m OSM footway stays at -0.64. The floating gate deck
// under it is recessed by a further 24 mm, with a half-step to the yard.
// The property line at the eastern end is shared with the retained crane.
const kink=1607.4;
const pitch=7/116.6;
const riverZ=(x:number)=>244.1+(x-kink)*(x<kink?-0.4/72.7:pitch);
const endAt=(d:number)=>(easternLimit(244.1+d)+.042*pitch*kink)/(1+.042*pitch);

function apronAndGates(k:Yard) {
  const {g,m}=k;
  const width=endAt(-2.06);
  const boundary:Plan=[[1595,46.25],[easternLimit(46.25),46.25],
    [width,riverZ(width)-2.06],[kink,242.04],[1595,riverZ(1595)-2.06]];
  g.extrude({points:boundary.map(local),holes:[first,second].map(d=>d.plan(.035).map(local))},
    apron-.792,.792,m.concrete.material);
  function plank(mat:Members,l:number,r:number,d:number,D:number,y:number) {
    const x0=l===0 ? endAt(d) : l,x1=r===0 ? endAt(d) : r;
    const x2=r===0 ? endAt(D) : r,x3=l===0 ? endAt(D) : l;
    const a=street(x0,y,riverZ(x0)+d),b=street(x1,y,riverZ(x1)+d);
    const c=street(x2,y,riverZ(x2)+D),e=street(x3,y,riverZ(x3)+D);
    mat.quad(a,e,c,b,x0,d,x1,D);
    const foot=([x,,z]:Vec3):Vec3=>[x,apron-.78,z];
    mat.quad(foot(a),a,b,foot(b));
    mat.quad(foot(c),c,e,foot(e));
    if(l===1595) mat.quad(foot(e),e,a,foot(a));
    if(!r)mat.quad(foot(b),b,c,foot(c));
  }
  for (const [l,r] of [[1595,kink],[kink,0]]) {
    plank(m.edge,l,r,-2.06,-1.116,-.134);
    plank(m.gate,l,r,-1.116,1.114,-.284);
    plank(m.edge,l,r,1.114,1.792,-.137);
    const right=r||endAt(1.724);
    const path:Face=(x,y,z=0)=>street(x,y,riverZ(x)+z);
    // The river-side curb is below the cross sightline to Pudong.
    section(m.iron,path,l+.004,right-.004,-.166,.053,1.37,1.706);
    section(m.gate,path,l+.012,right-.012,.052,.72,1.412,1.658);
    rod(m.steel,path,[l,.754,1.535],[right,.754,1.535],.287,.074);
    rod(m.iron,path,[l,1.002,1.536],[right,1.002,1.536],.074);
    const bays=Math.ceil((right-l)/2.06);
    for (let i=0;i<bays;i++) {
      const x=l+(i+.5)*(right-l)/bays;
      section(m.iron,path,x-.041,x+.041,-.136,1.002,1.349,1.54);
      rod(m.steel,path,[x,.075,1.186],[x,.555,1.394],.046);
    }
  }
  // Across the land-side caissons the low railing is continuous.
  for (const {at,r,s,depth} of [first,second]) {
    const cap=r===18?18.75:22.68;
    section(m.gate,at,-cap,cap,-depth,-.018,s-.023,s+.414);
    section(m.iron,at,-r,r,-depth+.072,-depth+.347,s-.096,s+.062);
    section(m.steel,at,-cap,cap,-.016,.054,s-.109,s+.275);
    rail(m.black,at,-cap+.036,cap-.036,.05,s+.102,true);
    for (const side of signs) {
      const x=side*(r-.183);
      section(m.edge,at,x-.196,x+.196,-depth,.12,s-.702,s+.351);
      section(m.rust,at,x-.153,x+.153,.124,.219,s-.562,s+.164);
      rod(m.iron,at,[x,-depth+.26,s-.785],[x,-.042,s-.785],.148,.16);
    }
  }
}

// Each sheet has a face, two inclined returns and a recessed lock.
// Split at an irregular surviving blue paint line, avoiding a second skin.
function piling(k:Yard,b:Basin,side:number) {
  const {m}=k, {at,r,n,s,depth}=b;
  const f:Face=(u,y,d=0)=>at(side*(r-d),y,side*u);
  const start=side===1?n:-s,end=side===1?s:-n;
  const pace=(end-start)/Math.round((s-n)/1.13);
  const beam=b===first ? -2.754 : -2.412;
  const fold=[0,.18,.34,.78,1];
  const lip=[.018,.018,.142,.142,.018];
  for (let i=0;i<Math.round((s-n)/pace);i++) {
    const u=start+i*pace;
    const chip=.49+.46*Math.sin(41.32*i+side);
    const paint=beam-1.12-4.28*chip;
    for (let j=0;j<4;j++) {
      const l=u+fold[j]*pace,h=u+fold[j+1]*pace;
      const a=lip[j],c=lip[j+1];
      const face=(mat:Members,y0:number,y1:number)=>
        mat.quad(f(h,y0,c),f(h,y1,c),f(l,y1,a),f(l,y0,a),h,y0,l,y1);
      face(j===0?m.iron:j===3||i%9===2?m.rust:m.piles,-depth+.174,paint);
      face(j===0?m.piles:j===3&&chip<.53?m.rust:m.blue,paint,beam+.017);
    }
  }
  section(m.edge,f,start,end,beam,-.119,-.04,.165,'x');
  section(m.piles,f,start+.008,end-.008,-.125,.012,-.097,.214);
  section(m.edge,f,start,end,-depth,-depth+.208,-.036,.372,'x');
  section(m.iron,f,start+.43,end-.43,-.444,-.282,.144,.207);
  for(let u=start+2.26;u<end-1.5;u+=5.81) {
    section(m.piles,f,u-.063,u+.063,beam+.026,-.147,.158,.188);
    section(m.black,f,u+.19,u+.581,-.844,-.639,.163,.193);
    rod(m.steel,f,[u,-.467,.259],[u,-.831,.259],.048);
  }
  // Remnant track along the coping. Leave the ends clear for the gates.
  const out=side===1 && b===second ? -.42 : -.782;
  section(m.piles,f,start+.62,end-.62,.002,.02,out-.086,out+.086);
  rod(m.iron,f,[start+.632,.046,out],[end-.632,.046,out],.071,.056);
  for (let i=0;i<19;i++) {
    const x=start+3.24+i*(end-start-6.48)/18;
    section(m.rust,f,x-.101,x+.101,.004,.037,out-.154,out+.154);
  }
  const spans:Plan=b===second?[[n+.18,s-.19]]:
    side===1?[[n+.18,32.44],[35.6,s-.2]]:[[n+.18,-29.12],[-24.2,32.44],[35.6,s-.2]];
  for (const [a,z] of spans) {
    const l=side===1?a:-z,h=side===1?z:-a;
    rail(m.iron,f,l,h,.004,-.225);
    // Mesh infill used as a guard on the worksite, independent of the
    // narrow, publicly accessible walkway across the dock gates.
    m.mesh.quad(f(l,.089,-.215),f(l,1.089,-.215),f(h,1.089,-.215),f(h,.089,-.215),l,0,h,1);
  }
}

function dock(k:Yard,b:Basin) {
  const {m}=k, {at,r,n,s,depth}=b;
  for(const side of signs)piling(k,b,side);
  section(m.edge,at,-r-.03,r+.03,-depth,.007,n-.052,n+.091);
  rail(m.iron,at,-r-.214,r+.214,0,n-.219);
  section(m.iron,at,-r+.14,r-.14,-.644,-.491,n+.08,n+.186);
  // Quarter-length pours. No duplicate vertical faces at the joints.
  const blocks=b===first ? 4 : 5;
  for(let j=0;j<blocks;j++) {
    const a=n+(s-n)*j/blocks,c=n+(s-n)*(j+1)/blocks;
    deck(m.floor,at,-r,r,-depth,a,c);
    if(j)deck(m.piles,at,-r+.324,r-.324,-depth+.021,a-.046,a+.046);
  }
  for(const e of signs) {
    const x=e*(r-.686);
    section(m.iron,at,x-.19,x+.19,-depth-.053,-depth+.036,n+.56,s-.507);
    for(let z=n+7;z<s-2;z+=15.17)
      section(m.piles,at,x-.24,x+.24,-depth+.031,-depth+.058,z-.324,z+.324);
  }
}

function eastDock(k:Yard) {
  const {m}=k,{at,r,n,s,depth}=second;
  // The 2024 aerial shows standing water along only part of the
  // eastern wall. A separate basin surface keeps the river out.
  const wet:Plan=[[1.7,63],[4.8,62],[7.1,60.32],[10.5,61],[15.3,57.62],[21.62,55.28],
    [21.62,s-.11],[1.68,s-.11],[-.97,86.1],[.67,84.6],[-.39,78.8],[1.14,72.36]];
  k.g.extrude({points:wet.map(([x,z])=>{
    const [u,,v]=at(x,0,z);return [u,v];
  })},apron-depth-.005,.147,m.water.material);
  // Repeated triangular shores on the east wall. The sloping legs and
  // low sleepers stop short of the water at the river end.
  for (let z=n+5.18;z<53;z+=5.4) {
    section(m.piles,at,r-4.9,r-.127,-depth,-depth+.198,z-.262,z+.262);
    rod(m.steel,at,[r-4.62,-depth+.172,z],[r-.177,-2.764,z],.28,.322);
    rod(m.blue,at,[r-.38,-depth+.175,z],[r-.38,-2.625,z],.26,.282);
    rod(m.iron,at,[r-4.631,-depth+.276,z],[r-.444,-5.681,z],.083);
    section(m.rust,at,r-.43,r-.106,-2.932,-2.521,z-.346,z+.346);
  }
  for (const z of [66.8,76.4,85.9]) {
    section(m.piles,at,-18.8,3.68,-depth,-depth+.248,z-.612,z+.612);
    for (let j=0;j<5;j++) {
      const x=-17.64+j*4.92;
      section(m.rust,at,x-.561,x+.561,-depth+.241,-depth+.778,z-.477,z+.477);
      section(m.iron,at,x-.672,x+.672,-depth+.767,-depth+.884,z-.608,z+.608);
    }
  }
}

// Tie-down posts, cast-iron covers and the bare service rails on the
// common quay are much lower than the archaeologists' access bridge.
function bollards(k:Yard) {
  const {m}=k;
  for(const [side,b] of [[1,first],[-1,second]] as const) {
    const {at,n,s,r}=b;
    for(let z=n+7.64;z<s-4;z+=16.34) {
      if (b===first&&Math.abs(z-34)<4.5)continue;
      const x=side*(r+1.65);
      section(m.rust,at,x-.422,x+.422,-.042,.073,z-.479,z+.479);
      section(m.iron,at,x-.311,x+.311,.056,.149,z-.326,z+.326);
      m.iron.strut(at(x,.13,z),at(x,.498,z),.362,8);
      section(m.piles,at,x-.304,x+.306,.466,.571,z-.206,z+.206);
      section(m.edge,at,x-.84,x+.84,.001,.012,z+1.87,z+3.316);
      section(m.iron,at,x-.58,x+.58,.01,.027,z+2.066,z+3.124);
      section(m.piles,at,x-.52,x+.52,.022,.043,z+2.119,z+3.079);
    }
  }
}

export function dockYards(k:Yard) {
  apronAndGates(k);
  dock(k,first);
  dock(k,second);
  eastDock(k);
  bollards(k);
}
