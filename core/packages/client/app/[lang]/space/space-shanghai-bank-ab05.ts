import { CylinderGeometry } from 'three';
import { block, front, length, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-marina-kit';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// East lock, at rest. Keep huishanEast's bridge, deck lights, traffic
// marks, water and eight boats. The free western elbow and short north
// finger are visible in these aerial tiles. bankN05 owns the upper rail.
// https://www.openstreetmap.org/way/656626149
// https://www.openstreetmap.org/way/656626152
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214188/439103
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214189/439103
// MYP / ECADI, plan and inner harbour pier photo 22 for timber, pointed
// guide caps, shore power and paired cleats. Lamp colours are estimates.
// https://www.gooood.cn/shanghai-north-bund-riverside-mountain-block-landscape-china-by-office-myp-inc-east-china-architectural-design-research-co-ltd.htm
// The two basins have the same red crossing in plan. Infer the side webs,
// pivot seats and actuator sections from the photographed companion bridge,
// fitting them outside the existing narrower 4.44 m east deck. No new deck
// spans the lock, and no new material projects below the existing girders.
// https://www.meet-in-shanghai.net/tc/guide/these-treasure-landmarks-of-the-north-bund-can-be-visited-all-day-936728/
// https://obj.shine.cn/files/2025/06/03/6dfe3ab3-f585-41e8-a382-dd0d27b80ef4_0.jpg
// https://www.shhk.gov.cn/xwzx/002014/20181121/d590bc17-b6c4-4368-a8dd-df4528cad708.html
const origin: Point = [906,185.86];
const local = ([x,z]:Point):Point => [x-origin[0],z-origin[1]];
const at = (x:number,y:number,z:number):Vec3 => [x-origin[0],y,z-origin[1]];
const sides = [-1,1] as const;

function lock(lots:Lot, material:MaterialFactory) {
  const {g,finish,group}=block('Huishan East lock and inner landing',origin,lots,material);
  const paint=(role:string,colour:number,metal:number,rough:number,light:number) =>
    new Members(g,finish(role,colour,metal,rough,light));
  const m={
    iron:paint('Dark rub rails',0x283339,.49,.52,.061),
    steel:paint('Brushed steel',0xa6b1b4,.63,.33,.155),
    red:paint('Oxide red webs',0xbb5039,.33,.439,.293),
    yellow:paint('Bearing ochre',0xe7a335,.38,.372,.469),
    teak:paint('Timber fingers',0xa87555,.054,.711,.122),
    path:paint('Fine red asphalt',0xac6049,.039,.801,.106),
    lamp:paint('Recessed warm lenses',0xffd187,.1,.33,3.14),
    honey:paint('Reflected light',0xf8b45e,.22,.383,.96),
    pearl:paint('Opal guide caps',0xeff5ee,.22,.28,1.28),
  };
  return {g,m,complete:()=>{
    for (const batch of Object.values(m)) batch.flush();
    return group();
  }};
}
type Kit = ReturnType<typeof lock>;
type Paint = Kit['m'];

// Centre line and deck levels at the existing three span breaks.
const crossing: Vec3[] = [
  [888.1,.035,185.62], [896.3,.814,185.73],
  [915.1,.814,185.99], [923.7,.035,186.11],
];
function bridgeFinish(m: Paint) {
  for (let i=1;i<crossing.length;i++) {
    const [x,y,z]=crossing[i-1], [end,high,far]=crossing[i], w=end-x;
    const f:Face=(u,h,d=0)=>at(x+u,y+h+(high-y)*u/w,z+d+(far-z)*u/w);
    // Leave the timber shoulders and both sets of steel posts visible.
    // A thin asphalt wearing course matches cycleway 656626152.
    box(m.path,[w-.037,.036,3.067],[w/2,-.011,0],f);
    for (const sign of sides) {
      box(m.steel,[w-.051,.027,.064],[w/2,-.004,sign*1.557],f);
      box(m.iron,[w-.065,.022,.036],[w/2,-.005,sign*1.816],f);
      box(m.steel,[w-.028,.235,.118],[w/2,1.111,sign*2.158],f);
      box(m.lamp,[w-.073,.178,.054],[w/2,1.028,sign*2.234],f);
      box(m.honey,[w-.111,.04,.058],[w/2,1.111,sign*2.093],f);
      // Leave the old amber strip at -.082 exposed along both leaves.
      const n=i===2 ? 10 : 5;
      for (let j=0;j<n;j++) {
        const u=(j+.5)*w/n, span=w/n;
        box(m.iron,[span-.049,.146,.131],[u,.132,sign*2.18],f);
        box(m.honey,[span-.139,.097,.04],[u,.139,sign*2.252],f);
        if (i!==2) {
          box(m.red,[span-.043,.173,.106],[u,-.224,sign*2.245],f);
          box(m.lamp,[span-.114,.089,.058],[u,-.238,sign*2.312],f);
        }
      }
    }
    // One control pedestal on the right of each approach, clear of
    // pedestrians. Estimate the hood and yellow cabinet from the paired
    // lock photo. Leave the navigation signal colours to huishanEast.
    if (i!==2) {
      const side=i===1 ? 1 : -1, u=i===1 ? w-2.981 : 2.981;
      const post:Face=(a,h,d=0)=>f(u+side*a,h-side*a*(high-y)/w,side*(2.629+d));
      box(m.iron,[.706,1.17,.584],[0,-.473,0],post);
      box(m.steel,[.689,.17,.553],[0,.127,0],post);
      box(m.yellow,[.525,1.057,.448],[0,.692,0],post);
      box(m.iron,[.023,.595,.322],[-.26,.739,0],post);
      box(m.steel,[.579,.078,.486],[0,1.231,0],post);
      box(m.iron,[.102,1.727,.099],[0,2.058,0],post);
      box(m.iron,[.269,.668,.296],[-.069,2.769,0],post);
      box(m.steel,[.055,.494,.246],[-.202,2.762,0],post);
      box(m.iron,[.442,.054,.372],[-.139,3.107,0],post);
    }
  }
}

// Each curved side girder is constructed in a right-handed frame. Rise
// towards its outer pivot, with a real seam between the two moving leaves.
function leaf({g,m}:Kit, direction:number) {
  const f:Face=(u,y,z=0)=>at(905.95+direction*u,.814+y,185.8635+direction*(z+.26*u/18.8));
  for (const sign of sides) {
    const d=sign*2.487;
    const p=(t:number, h:number, side:number) =>
      f(.034+10.586*t,.032+2.604*t*t+h*(.369+.346*t),d+.123*side);
    const steps=12;
    // Sweep the flanges with shared end sections. Independently rotated
    // little bars would overlap along the inside of this tight curve.
    const strip=(material:Members,centre:number,height:number,reach:number)=>{
      const section=(i:number)=>{
        const t=i===0 ? .003 : i===steps ? .997 : i/steps;
        const y=.032+2.604*t*t+centre*(.369+.346*t);
        const u=.034+10.586*t, l=d+sign*.093, r=d+sign*reach;
        return [f(u,y-height/2,l),f(u,y-height/2,r),f(u,y+height/2,r),f(u,y+height/2,l)];
      };
      let a=section(0);
      for (let j=1;j<=steps;j++) {
        const b=section(j);
        for (let k=0;k<3;k++) {
          if (sign>0) material.quad(a[k],b[k],b[k+1],a[k+1]);
          else material.quad(a[k],a[k+1],b[k+1],b[k]);
        }
        if (j===1) {
          if (sign>0) material.quad(a[0],a[1],a[2],a[3]);
          else material.quad(a[0],a[3],a[2],a[1]);
        }
        if (j===steps) {
          if (sign>0) material.quad(b[0],b[3],b[2],b[1]);
          else material.quad(b[0],b[1],b[2],b[3]);
        }
        a=b;
      }
    };
    strip(m.red,.066,.069,.205);
    strip(m.red,.953,.069,.205);
    strip(m.lamp,.585,.203,.173);
    for (let i=0;i<steps;i++) {
      const a=i/steps, b=(i+1)/steps;
      const l=p(a,0,-1), L=p(a,1,-1), r=p(b,0,-1), R=p(b,1,-1);
      const s=p(a,0,1), S=p(a,1,1), t=p(b,0,1), T=p(b,1,1);
      m.red.quad(l,L,R,r); m.red.quad(s,t,T,S);
      m.red.quad(L,S,T,R); m.red.quad(l,r,t,s);
      if (i===0) m.red.quad(l,s,S,L);
      if (i===steps-1) m.red.quad(r,R,T,t);
      m.red.strut(p(b,.029,sign*1.27),p(b,.972,sign*1.27),.077,4,.042);
    }
    // Cross-ties sit on the original outside stringer, above its lamps.
    for (let j=0;j<8;j++) {
      const x=.314+j*1.106, t=(x-.034)/10.586;
      box(m.red,[.124,.155,.536],[x,.031,sign*2.345],f);
      if (j>1) {
        m.red.strut(f(x,.063,d),p(t,.156,0),.122,4,.172);
        m.red.strut(f(x-1.11,.067,d),p(t,.149,0),.084,4,.12);
      }
    }
    box(m.red,[8.434,.104,.321],[4.256,.047,d],f);

    // Four compact seats stay entirely on solid land outside the 15.7 m
    // lock. Their feet extend 10 cm into the site's -1 m foundation.
    box(m.iron,[2.568,1.345,.694],[9.987,-.598,sign*2.566],f);
    box(m.steel,[2.588,.204,.721],[9.987,.076,sign*2.566],f);
    box(m.yellow,[2.419,.211,.623],[9.987,.231,sign*2.566],f);
    box(m.honey,[2.288,.129,.069],[9.987,.195,sign*2.886],f);
    const hub=(u:number,h:number,r:number,depth:number,z:number,material:Members) =>
      g.add(new CylinderGeometry(r,r,depth,12).rotateX(Math.PI/2),material.material,f(u,h,sign*z));
    const pivot=9.013, level=2.228;
    for (const foot of [8.976,10.613]) {
      m.yellow.strut(f(foot,.303,sign*2.706),f(pivot,level,sign*2.706),.23,4,.315);
    }
    for (const height of [.62,.93,1.241]) {
      const u=10.613-(height-.303)*.85;
      m.yellow.strut(f(9.01,height,sign*2.706),f(u,height,sign*2.706),.079,4,.119);
    }
    hub(pivot,level,.37,.663,2.519,m.yellow);
    hub(pivot,level,.259,.073,2.864,m.iron);
    hub(pivot,level,.141,.077,2.897,m.steel);
    const foot=f(11.032,.321,sign*2.733), rod=f(10.801,1.798,sign*2.733);
    m.iron.strut(foot,rod,.29,8);
    m.steel.strut(rod,f(10.378,2.754,sign*2.733),.158,8);
    hub(10.378,2.754,.224,.57,2.537,m.yellow);
    hub(10.378,2.754,.136,.079,2.841,m.iron);
    for (let k=0;k<6;k++) {
      const angle=k*Math.PI/3;
      hub(pivot+Math.cos(angle)*.211,level+Math.sin(angle)*.211,.032,.038,2.914,m.steel);
    }
  }
}

function guide({g,m}:Kit, f:Face, u:number, d:number) {
  const drum=(finish:Members,r:number,base:number,top:number,tip=r)=>
    g.add(new CylinderGeometry(tip,r,top-base,10),finish.material,f(u,(top+base)/2,d));
  // Capped piles enter the bed, with separate sliding bush and deck socket.
  box(m.iron,[.574,.112,.574],[u,.626,d],f);
  drum(m.steel,.185,-1.746,2.618,.17);
  drum(m.iron,.264,.662,.935);
  drum(m.steel,.276,.862,.944);
  drum(m.iron,.192,2.515,2.622);
  drum(m.pearl,.181,2.599,2.918,.018);
}

function pedestal(m:Paint,f:Face,u:number,d:number) {
  box(m.iron,[.46,.119,.395],[u,.64,d],f);
  box(m.steel,[.359,1.022,.331],[u,1.161,d],f);
  box(m.iron,[.414,.087,.389],[u,1.677,d],f);
  box(m.pearl,[.384,.145,.347],[u,1.778,d],f);
  box(m.iron,[.46,.053,.399],[u,1.863,d],f);
  for (const sign of sides) {
    box(m.iron,[.267,.469,.045],[u,1.217,d+sign*.175],f);
    for (const y of [1.109,1.311]) {
      m.steel.strut(f(u,y,d+sign*.188),f(u,y+.031,d+sign*.257),.123,8);
      m.iron.strut(f(u,y+.023,d+sign*.245),f(u,y+.03,d+sign*.273),.076,8);
    }
  }
}

function cleat(m:Paint,f:Face,x:number,z:number,rope:boolean) {
  box(m.iron,[.442,.063,.188],[x,.617,z],f);
  for (const side of sides) {
    m.steel.strut(f(x+side*.089,.64,z),f(x+side*.134,.756,z),.061);
  }
  box(m.steel,[.54,.06,.067],[x,.764,z],f);
  if (!rope) return;
  // A slack loop returns to the same cleat. The bight is bedded on
  // the timber, entirely inboard of the rubbing strip.
  const coil: Vec3[]=[f(x-.097,.687,z)];
  for (let j=0;j<=16;j++) {
    const t=-Math.PI/2 + j*Math.PI/4;
    coil.push(f(x+.334+(.195+j*.0034)*Math.cos(t),.608+j*.0017,z-.245-.129*Math.sin(t)));
  }
  coil.push(f(x+.115,.678,z));
  m.steel.chain(coil,.032,4);
}

// Three edges of the original water polygon, including the unoccupied
// elbow on its west side. The existing coping projects .462 m into the
// water, with a further .049 m lip. Leave a slot behind the sliding deck.
const inner:Plan=[[872,137.7],[867.4,150.5],[888.6,157.6]];
const north:Plan=[[913.8,116],[886.1,123.5]];
function pier(site:Kit,a:Point,b:Point,start:number,end:number) {
  const w=length(a,b), f=front(local(a),local(b)), {m}=site;
  const cut:Face=(x,y,d=0)=>f(x+(x<0?end:-start)*d,y,d);
  box(m.iron,[w-.065,.519,1.911],[0,.155,1.668],cut);
  box(m.teak,[w-.042,.207,2.039],[0,.491,1.686],cut);
  box(m.iron,[w-.094,.198,.113],[0,.389,2.736],cut);
  box(m.steel,[w-.111,.052,.081],[0,.569,2.728],cut);
  box(m.steel,[w-.093,.062,.088],[0,.566,.645],cut);
  const l=-w/2+end*2.8+.377, r=w/2-start*2.8-.377;
  const bays=Math.max(1,Math.round((r-l)/8.24)), span=(r-l)/bays;
  const seams=Math.floor((r-l)/.461);
  for (let i=0;i<=seams;i++) {
    // Seams slope into the boards on both sides. No hidden bottom face.
    const u=l+(r-l)*i/seams;
    const near=f(u,.599,.704), far=f(u,.599,2.656);
    m.iron.quad(f(u-.012,.593,.704),f(u-.012,.593,2.656),far,near);
    m.iron.quad(near,far,f(u+.012,.593,2.656),f(u+.012,.593,.704));
  }
  for (let j=0;j<bays;j++) {
    const u=l+span*(j+.5);
    // Keep the hinge of the northern finger free of light fixtures.
    if (a!==north[0] || j!==1) box(m.lamp,[span-.628,.073,.062],[u,.485,2.788],f);
    box(m.iron,[.187,.432,.186],[u-span*.44,.316,2.764],f);
    box(m.steel,[.206,.097,.223],[u-span*.44,.548,2.764],f);
    guide(site,f,u-span*.237,1.109);
    if (j%2===0) pedestal(m,f,u+span*.226,1.057);
    cleat(m,f,u-.4,2.424,j%2===0);
  }
}

function northFinger(site:Kit) {
  const {m}=site;
  const f=front(local(north[0]),local(north[1]));
  // The single narrow finger near the north shore projects into the
  // empty side of the basin, ending 17 m short of the lock approach.
  const u=1.16, end=19.17, start=2.798, run=end-start;
  const mid=(start+end)/2;
  box(m.iron,[1.364,.461,run],[u,.121,mid],f);
  box(m.teak,[1.431,.279,run+.019],[u,.447,mid-.006],f);
  for (const side of sides) {
    box(m.steel,[.061,.079,run-.064],[u+side*.718,.543,mid],f);
    box(m.iron,[.092,.163,run-.022],[u+side*.704,.394,mid],f);
    box(m.steel,[.198,.294,.477],[u+side*.451,.442,2.737],f);
    box(m.steel,[.192,.036,.483],[u+side*.451,.6,2.737],f);
  }
  for (let i=1;i<36;i++) {
    const z=start+i*run/36;
    const a=f(u-.667,.592,z), b=f(u+.667,.592,z);
    m.iron.quad(f(u-.667,.585,z+.011),f(u+.667,.585,z+.011),b,a);
    m.iron.quad(a,b,f(u+.667,.585,z-.011),f(u-.667,.585,z-.011));
  }
  box(m.iron,[1.481,.318,.137],[u,.406,end+.027],f);
  box(m.lamp,[1.262,.079,.06],[u,.494,end+.101],f);
  // An isolated pile at the tip leaves the central walking strip clear.
  guide(site,f,u+.355,end-.48);
  for (const d of [5.27,10.78,15.91]) cleat(m,f,u-.469,d,false);
}

export const bankAB05: ShanghaiSite = {
  key:'bankAB05', ways:[], requires:[1322937147],
  build(lots,material) {
    const site=lock(lots,material);
    bridgeFinish(site.m);
    for (const direction of sides) leaf(site,direction);
    const [a,b,c]=inner;
    const u=b[0]-a[0], v=b[1]-a[1], x=c[0]-b[0], z=c[1]-b[1];
    const mitre=(v*x-u*z)/(length(a,b)*length(b,c)+u*x+v*z);
    pier(site,a,b,0,mitre);
    pier(site,b,c,mitre,0);
    pier(site,north[0],north[1],.48,.49);
    northFinger(site);
    return site.complete();
  },
};
