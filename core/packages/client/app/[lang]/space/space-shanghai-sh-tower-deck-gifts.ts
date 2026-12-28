import { type Face, type Plan, planPoint } from './space-shanghai-block';
import { sectionPoint } from './space-shanghai-tower-layout';
import type { Vec3 } from './space-state';
import { degree, lower, radial, type DeckKit } from './space-shanghai-sh-tower-deck-kit';

// The 118th-floor branch occupies a short section of the inner curve. The
// display frontage, canopy and shelves all share the original lift drum.
const angle = 22.5;
function point(u:number, h:number, d:number):Vec3 {
  const a=angle*degree-u/18.1, r=17.897+d;
  return [r*Math.cos(a),lower+h,r*Math.sin(a)];
}
const curve:Face=(u,h,d=0)=>point(u,h,d);
function shelf(k: DeckKit, radius:number, out:number, y:number, h:number, w:number, finish:typeof k.m.steel) {
  const sample = (r:number): Plan => Array.from({length:15},(_,j)=>planPoint(curve,w*(j/14-.5),r));
  const contour = sample(radius).reverse().concat(sample(out));
  k.g.extrude({points:contour},lower+y,h,finish);
}

// A miniature on the brass plinth uses the full tower's own twist profile.
function miniature(k: DeckKit, u:number, d:number, y:number, h:number) {
  const {member,box,m}=k;
  const f:Face=(x,p,z=0)=>point(u+x,y+p,d+z);
  const glass=member(m.blue), trim=member(m.brass);
  box(f,m.brass,.117,.014,.102,0,.007);
  const knot=(i:number,j:number): Vec3=>{
    const y=[0,143,274,394,525,601][j];
    const [x,z]=sectionPoint(i*12,y);
    const scale=h/632;
    return f(x*scale,.014+(y+(j===5?i*2.6:0))*scale,z*scale);
  };
  for (let i=0;i<12;i++) {
    const j=(i+1)%12;
    for(let l=0;l<5;l++)glass.quad(knot(i,l),knot(i,l+1),knot(j,l+1),knot(j,l));
    trim.triangle(knot(j,5),knot(i,5),f(0,.014+h*.961));
  }
}

function souvenirs(k: DeckKit) {
  const {m,box,member}=k;
  const colors=[m.porcelain,m.blue,m.mauve,m.red,m.yellow,m.pier,m.leather];
  for (let i=0;i<6;i++) {
    const u=(i-2.5)*.947;
    box(curve,m.walnut,.013,1.57,.019,u+.459,1.635,.087);
    box(curve,m.oak,.926,.726,.35,u,.488,.241);
    box(curve,m.brass,.142,.021,.043,u,.781,.431);
    for(let j=0;j<3;j++) {
      const y=.91+j*.465;
      if (j===1&&(i===2||i===3)) {
        for(let a=0;a<4;a++)miniature(k,u+(a-1.5)*.197,.304,y,.377);
        continue;
      }
      for(let n=0;n<5;n++){
        const x=u+(n-2)*.172, h=[.27,.192,.283,.319,.244,.221][(n+j+i)%6];
        const c=colors[(2*i+j+Math.floor(n/2))%colors.length];
        box(curve,c,.145,h,.078,x,y+h/2,.212);
        box(curve,m.porcelain,.112,.056,.008,x,y+h-.052,.253);
        if ((i+j+n)%3===0) {
          const P=curve(x,y+h-.103,.258);
          member(m.brass).strut(P,curve(x,y+.027,.259),.021);
        }
      }
    }
  }
}

function aisleStand(k: DeckKit) {
  const {m,cylinder,box}=k;
  const f=radial(19.456,22.5);
  const shelf:Face=(u,y,v=0)=>f(u,lower+y,v);
  cylinder(shelf,m.brass,0,.0415,0,.494,.487,.083,24);
  cylinder(shelf,m.walnut,0,.464,0,.221,.22,.801,18);
  for(const [i,y] of [.122,.509,.894].entries()){
    const radius=.529-i*.034;
    cylinder(shelf,m.porcelain,0,y-.027,0,radius,radius,.054,28);
    if(i===2){
      // Scale souvenirs of the same tower in two sizes.
      for(const [u,h] of [[-.218,.418],[0,.562],[.218,.418]]) {
        const loc=shelf(u,0,0);
        const offset=(angle*degree-Math.atan2(loc[2],loc[0]))*18.1;
        miniature(k,offset,Math.hypot(loc[0],loc[2])-17.897,y,h);
      }
      continue;
    }
    const row=[m.blue,m.mauve,m.leather,m.porcelain,m.yellow,m.oak];
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6,s=.366-i*.026,u=s*Math.cos(a),d=s*Math.sin(a);
      const af:Face=(x,h,z=0)=>shelf(u+z*Math.cos(a)+x*Math.sin(a),y+h,d+z*Math.sin(a)-x*Math.cos(a));
      box(af,row[(j+2*i)%row.length],.142,.223,.136,0,.1115);
      box(af,m.brass,.136,.014,.009,0,.168,.072);
      box(af,m.porcelain,.076,.055,.008,0,.063,.072);
    }
  }
  // The gallery has no new false wall. Keep both lanes around the stand.
}

export function deckGifts(k: DeckKit) {
  const {m,member}=k;
  shelf(k,-.072,.068,.061,2.78,5.92,m.oak);
  shelf(k,.012,.387,0,.061,5.71,m.shadow);
  shelf(k,.052,.491,.057,.071,5.81,m.walnut);
  for(let i=0;i<3;i++) {
    const y=.91+i*.465;
    shelf(k,.061,.493,y-.04,.04,5.84,m.porcelain);
    shelf(k,.463,.478,y-.061,.022,5.816,m.cove);
  }
  shelf(k,.052,.61,2.344,.328,5.972,m.porcelain);
  shelf(k,.073,.595,2.318,.028,5.94,m.cove);
  shelf(k,-.05,.864,2.674,.113,6.056,m.shadow);
  k.sign(curve,m.walnut,'Shanghai Tower Collection',[0,2.513,.619],3.783,.156);
  for(let j=-3;j<=3;j++){
    const u=j*.808;
    member(m.steel).strut(curve(u,2.772,.363),curve(u,4.535,.363),.032,6);
    member(m.shadow).strut(curve(u,2.69,.796),curve(u,2.533,.749),.071,8);
    member(m.cove).strut(curve(u,2.533,.749),curve(u,2.511,.743),.063,8);
    // Close the bottom lens in the plane of the angled track light.
    const rim=(i:number)=>{
      const a=i*Math.PI/4, v=.0304*Math.sin(a);
      return curve(u+.0306*Math.cos(a),2.511-v*.006/.022,.743+v);
    };
    for(let n=0;n<8;n++) member(m.cove).triangle(curve(u,2.511,.743),rim(n),rim(n+1));
  }
  souvenirs(k);
  aisleStand(k);
}
