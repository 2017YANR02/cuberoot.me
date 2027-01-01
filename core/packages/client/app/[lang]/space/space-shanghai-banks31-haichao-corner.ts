import { counterclockwise, front, sides, type Face } from './space-shanghai-block';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { haichaoCorner } from './space-shanghai-banks31-haichao-plan';
import { box, post, top } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// At the intersection the cream canopy and the silver vertical bay
// are visible above the traffic island. Both run past the main roof.
const { key, tower, base, podium, crown } = haichaoCorner;
const eaves = crown - 5.32, floors = 26;
const signs = [-1,1] as const;
function bay(k:StreetBlock, f:Face, mid:number, w:number, deep:boolean) {
  const { m }=k;
  const near=deep?.759:.313, far=deep?1.46:.527;
  const side=w*.5, l=mid-side, r=mid+side;
  // A projecting centre pane, a pair of splayed returns and a side
  // strip on each side. Facets share the same storey coordinates.
  const outline = [[l,near],[mid-.31*w,near],[mid-.226*w,far],[mid+.226*w,far],
    [mid+.31*w,near],[r,near]];
  for(let j=1;j<outline.length;j++){
    const [a,da]=outline[j-1], [b,db]=outline[j];
    const glass=deep ? m.glass : m.door;
    glass.quad(f(b,podium,db),f(b,eaves,db),f(a,eaves,da),f(a,podium,da),0,0,(b-a)*.716,floors);
    for(let row=0;row<=floors;row++){
      const y=podium+(eaves-podium)*row/floors, h=row===0?.59:.682;
      const band=row===6||row===18 ? m.copper : m.stone;
      const depthA=da+.113, depthB=db+.113;
      band.quad(f(b,y,depthB),f(b,y+h,depthB),f(a,y+h,depthA),f(a,y,depthA));
      // The ledges return to the window strip. No paper-thin bands
      // survive at the upper silhouette when approaching from above.
      const lip=y+h;
      band.quad(f(b,lip,depthB),f(b,lip,db-.016),f(a,lip,da-.016),f(a,lip,depthA));
      m.iron.quad(f(a,y,depthA),f(a,y,da-.012),f(b,y,db-.012),f(b,y,depthB));
    }
  }
  for(const x of [l,r]) jamb(m.stone,f,x,podium-.023,eaves+.763,.124,near+.116,.015);
  if (!deep) return;
  for(let row=1;row<floors;row++) {
    const y=podium+(eaves-podium)*row/floors;
    const x=mid+Math.sign(mid)*w*.392;
    if(row%5===2)continue;
    box(m.plant,x,y+.782,near+.26,.768,.481,.514,f);
  }
}

function shaft(k: StreetBlock, f: Face, w:number, feature:boolean) {
  const { m }=k;
  const half=w*.5, slot=feature?1.81:.67;
  const width=(half-slot-1.05)/2;
  for(const sign of signs) {
    for (const i of [.5,1.5]) bay(k,f,sign*(slot+.16+i*width),width-.174,feature);
    jamb(m.trim,f,sign*(half-.455),podium,eaves+.66,.827,1.01);
    if(feature)jamb(m.stone,f,sign*(slot+width+.174),podium,eaves+.62,.228,.999);
  }
  if (!feature) {
    sheet(m.plant,f,podium,eaves,-.565,.565,.146,0,0,1,26);
    return;
  }
  const up=crown+.26;
  box(m.roof,0,(up+podium)/2,.923,3.516,up-podium,1.949,f);
  for(const sign of signs) {
    const a=sign===1?1.106:-1.786, b=sign===1?1.786:-1.106;
    const d=sign===1?2.573:1.893, u=sign===1?1.893:2.573;
    m.trim.quad(f(a,podium,d),f(b,podium,u),f(b,up,u),f(a,up,d));
    jamb(m.iron,f,sign*1.831,podium,eaves+.31,.116,1.364,.145);
  }
  jamb(m.trim,f,0,podium,up,2.214,2.576,1.831);
  top(m.roof,-1.14,1.14,1.78,2.58,up,f);
  for(let i=0;i<=floors+1;i++) {
    const y=podium+(eaves-podium)*i/floors;
    box(m.roof,0,y,2.584,2.2,.063,.083,f);
    if(i%6===3)sheet(m.glass,f,y+.53,y+1.35,-.61,.61,2.607,0,0,2,1);
  }
}

function retail(k: StreetBlock, f: Face, w: number, corner: boolean) {
  const { m }=k, span=w/2, n=Math.max(1,Math.round(w/4.871)), module=w/n;
  sheet(m.glass,f,.213,podium-1.36,-span+.05,span-.05,.096,0,0,n*2,4);
  for(const y of [4.23,8.377,12.482])
    box(m.trim,0,y,.297,w-.025,.284,.512,f);
  box(m.stone,0,podium-1.69,.317,w,.687,.68,f);
  const sign=corner?m.iron:m.bronze;
  box(sign,0,4.095,.356,w-.051,.931,.494,f);
  box(m.lamp,0,3.645,.632,w-.071,.038,.079,f);
  for(let j=0;j<n;j++) {
    const x=module*(j+.5-n/2);
    if(j)jamb(m.stone,f,x-module/2,.052,podium-.256,.439,.554);
    jamb(m.iron,f,x,.195,podium-1.233,.08,.157);
    sheet(m.plant,f,4.68,11.999,x-.44,x+.44,.186,0,0,1,3);
    for(const d of signs) box(m.bronze,x+d*.168,1.277,.266,.054,1.076,.094,f);
  }
  box(m.stone,0,-.193,.164,w+.135,.508,.603,f);
  post(m.trim,-span,.5*podium,.12,.432,podium+.068,12,.432,f);
  box(m.stone,0,podium-.6,.213,w+.124,1.33,.824,f);
}

function cornerEntrance(k:StreetBlock,f:Face,w:number) {
  const {m}=k;
  // Cantilever carried by two round posts, with a recessed entry in
  // three bays below the rounded silver band.
  const width=w*.825, half=width/2;
  // The doors are square to the corner, not parallel to either storefront.
  // Close the triangular recess behind each jamb and under the sill.
  box(m.stone,0,-.194,-.264,width+.35,.545,2.332,f);
  box(m.iron,0,5.223,-.403,width+.239,.477,2.341,f);
  for(const s of signs) {
    box(m.trim,s*(half-.045),2.548,-.252,.204,4.99,2.024,f);
    box(m.stone,s*half,-.141,1.28,.736,.673,.739,f);
    box(m.bronze,s*.227,1.526,.822,.05,.864,.052,f);
  }
  box(m.iron,0,4.096,-.66,width+.187,.156,2.849,f);
  sheet(m.door,f,.065,4.07,-half,half,.731,0,0,7,1);
  box(m.iron,0,4.582,.867,width+.214,.887,.28,f);
  box(m.lamp,0,4.079,.948,width-.262,.058,.134,f);
  for(const sign of signs) {
    post(m.bronze,sign*half,2.734,1.28,.234,5.732,14,.234,f);
    for(const i of [1.026,2.031])jamb(m.bronze,f,sign*i,.093,4.21,.096,.816,.717);
  }
  jamb(m.bronze,f,0,.093,4.197,.116,.86,.717);
  box(m.glass,0,5.466,1.844,width+1.436,.175,3.374,f);
  for(let i=-4;i<=4;i++)box(m.iron,i*(width+1.256)/8,5.399,1.847,.126,.181,3.456,f);
  for(const z of [1,1.84,2.673,3.5])box(m.iron,0,5.411,z,width+1.642,.199,.097,f);
  for(const s of signs) {
    // Extend the two outer brackets back into the angled curtain wall.
    box(m.iron,s*half,5.407,-.54,.21,.252,3.66,f);
    box(m.trim,s*w/2,9.665,-.897,.121,1.314,2.976,f);
  }
  for(let i=-5;i<5;i++){
    const h=9.026, a=w*i/10, b=w*(i+1)/10;
    const z=(x:number)=>1.43-(x*x/(w*w))*3.449;
    m.trim.quad(f(b,h,z(b)),f(b,h+1.292,z(b)),f(a,h+1.292,z(a)),f(a,h,z(a)));
    m.roof.quad(f(a,h,z(a)),f(a,h,-2.28),f(b,h,-2.28),f(b,h,z(b)));
    m.trim.quad(f(a,h+1.292,z(a)),f(b,h+1.292,z(b)),f(b,h+1.292,-2.28),f(a,h+1.292,-2.28));
  }
}

export const haichaoExchange:ShanghaiSite = {
  key, ways:[tower,base],
  build(lots,material,font) {
    const k=streetBlock(key,[-539,4479],lots,material,font,0xd2bfa0,'apartment','cladding');
    const {m}=k;
    const high=counterclockwise(k.outline(tower)), hall=counterclockwise(k.outline(base));
    k.footing(high,eaves+.226);
    k.slab(high,eaves+.224,.619,m.roof);
    k.footing(hall,podium-.07);
    k.slab(hall,podium-.071,.154,m.roof);
    // The west edge has a collinear vertex at the meeting of the two
    // lots. Combine it for the long bands, preserve the surveyed footprint.
    const ring=high.filter((_,i)=>i!==3);
    sides(ring,(a,b,i,w)=>{
      const f=front(a,b);
      shaft(k,f,w,i===0 || i===2);
      if(i===0) {
        for(const x of [-12.7,-6.72,6.72,12.7]){
          box(m.stone,x,eaves+2.83,-.346,1.558,4.35,1.407,f);
          box(m.stone,x,eaves+2.83,-26.834,1.553,4.35,1.431,f);
        }
        for(const z of [0,-27.72])box(m.trim,0,crown-.313,z,w+4.678,.631,5.262,f);
        for(const x of [-14.65,14.65])box(m.stone,x,crown-.357,-13.86,3.041,.71,22.83,f);
        box(m.roof,0,eaves+2.53,-13.764,17.693,3.43,12.685,f);
        for(const stair of [-4.55,4.55])box(m.plant,stair,crown-.588,-13.764,5.97,.656,6.23,f);
      }
      if(i===3)retail(k,f,w,false);
    });
    sides(hall,(a,b,i,w)=>{
      if(i>6)return;
      retail(k,front(a,b),w,i<4);
    });
    const a=hall[1], b=hall[3];
    const chord=front(a,b);
    // The outer vertex is 2.16 m in front of this chord. Keep the
    // portals and columns at the outside face, never inside the plinth.
    const dx=b[0]-a[0], dz=b[1]-a[1], span=Math.hypot(dx,dz);
    const offset=((hall[2][0]-a[0])*dz-(hall[2][1]-a[1])*dx)/span;
    cornerEntrance(k,(u,y,d=0)=>chord(u,y,d+offset),span*.692);
    return k.complete();
  },
};
