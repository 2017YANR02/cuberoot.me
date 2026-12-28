import type { Plan, Point } from './space-shanghai-block';
import { back, both, bridgeNorth, bridgeSouth, bridgeX, pi, podium, west, type Westin } from './space-shanghai-bund-westin-kit';
import { heavenlyStairs } from './space-shanghai-bund-westin-stairs';
import type { Vec3 } from './space-state';

// The office side owns the common wall at x=32.75. Its 5 m wide opening
// has centre z=0. Continue the floor right through to that threshold.
function deck(front: number): Plan {
  return [[front,-20.5],[back,-20.5],[back,bridgeNorth],[bridgeX,bridgeNorth],
    [bridgeX,bridgeSouth],[back,bridgeSouth],[back,20.5],[front,20.5]];
}

function skylight(k: Westin, x0: number, x1: number, depth: number, eastRoom: boolean) {
  const {m,box}=k;
  const y=20.65;
  const nx=eastRoom?10:14,nz=16;
  const x=(i:number)=>x0+(x1-x0)*i/nx, z=(i:number)=>(i/nz-.5)*depth;
  m.glass.quad([x0,y+.304,z(0)],[x0,y+.304,z(nz)],[x1,y+.304,z(nz)],[x1,y+.304,z(0)]);
  for(let i=0;i<=nx;i++) {
    const rib=i%2===0;
    box(m.steel,x(i),y+.262,0,rib?.122:.061,rib?.267:.154,depth+.094);
    if (rib) {
      // Suspended bowstrings beneath the glass grid.
      const point=(j:number):Vec3=>[x(i),y+.14-.722*Math.sin(j*pi/8),z(2*j)];
      for(let j=0;j<8;j++) {
        const p=point(j), q=point(j+1);
        m.steel.quad(p,q,[q[0],q[1]+.047,q[2]],[p[0],p[1]+.047,p[2]]);
        if(j%2===1) m.bronze.strut(point(j),[x(i),y+.19,z(2*j)],.028);
      }
    }
  }
  for(let i=0;i<=nz;i++) {
    box(m.steel,(x0+x1)/2,y+.3,z(i),x1-x0+.156,.143,.068);
  }
  for(const s of both) {
    box(m.trim,(x0+x1)/2,y+.302,s*(depth/2+.122),x1-x0+.067,.781,.462);
    box(m.lamp,(x0+x1)/2,y-.052,s*(depth/2-.122),x1-x0-.012,.111,.104);
    box(m.trim,s<0?x0-.127:x1+.127,y+.291,0,.467,.814,depth+.941);
  }
}

function terrace(k: Westin) {
  const {m,box,slab,span,drum}=k;
  const glassCut:Plan=[[-10,-14],[12.8,-14],[12.8,14],[-10,14]];
  const crystalCut:Plan=[[14.9,-12.5],[29.1,-12.5],[29.1,12.5],[14.9,12.5]];
  slab(m.ivory,deck(-19.71),20.65,podium-20.65,[glassCut,crystalCut]);
  skylight(k,-10,12.8,28,false);
  skylight(k,14.9,29.1,25,true);
  for (const s of both) {
    box(m.stone,1.2,21.593,18.622*s,40.317,.818,.282);
    box(m.steel,1.2,22.013,18.632*s,40.511,.096,.389);
    // The side strips stand just inside the towers, out of the windows.
    for (const x of [-16.34,19.362]) {
      box(m.inset,x,21.693,16.512*s,4.151,.883,2.135);
      for(const dx of [-1.039,1.039]) {
        drum(m.bronze,x+dx,22.178,16.512*s,.678,.174,.686,12);
        drum(m.steel,x+dx,22.283,16.512*s,.547,.057,.561,12);
      }
    }
  }
  // No end wall, door or kickplate across the shared opening.
  span(m.stone,25.11,32.742,4.61,5.01,-2.741,2.741);
  for(const d of both) {
    box(m.ash,29.08,2.385,2.637*d,7.226,4.769,.218);
    box(m.gold,29.08,.246,2.499*d,7.193,.292,.107);
    box(m.lamp,29.08,4.411,2.465*d,7.198,.092,.119);
    box(m.trim,24.948,2.25,d*3.004,1.168,4.504,.967);
  }
  for(let j=0;j<5;j++) box(m.white,25.988+j*1.433,4.587,0,.179,.061,3.687);
}

function guard(k: Westin,p: Point,q: Point,h: number,plinth: boolean) {
  const {m}=k;
  const pt=(a:Point,y:number):Vec3=>[a[0],y+h,a[1]];
  if (plinth) {
    m.ivory.strut(pt(p,-.11),pt(q,-.11),.31,4,.628);
    const span=Math.hypot(q[0]-p[0],q[1]-p[1]);
    const u=.16*(q[1]-p[1])/span, v=.16*(p[0]-q[0])/span;
    const sign=(u*p[0]+v*p[1])>0?-1:1;
    const edge=(a:Point,dh:number):Vec3=>[a[0]+u*sign,h+dh,a[1]+v*sign];
    const [a,b]=sign>0?[p,q]:[q,p];
    m.gold.quad(edge(a,.162),edge(a,.207),edge(b,.207),edge(b,.162));
    m.lamp.quad(edge(a,-.41),edge(a,-.356),edge(b,-.356),edge(b,-.41));
  }
  m.glass.quad(pt(p,.12),pt(p,1.099),pt(q,1.099),pt(q,.12));
  m.steel.strut(pt(p,.046),pt(p,1.131),.057);
  m.steel.strut(pt(p,1.116),pt(q,1.116),.072);
}

function galleries(k:Westin) {
  const {m,slab,box,drum}=k;
  const arc=(d:number,s:number,i:number):Point=>{
    const a=i*pi/8;
    return [(d<0?-8.2:11)+d*1.8*Math.cos(a),s*(12.2+1.8*Math.sin(a))];
  };
  const quarter=(d:number,s:number)=>Array.from({length:5},(_,i)=>arc(d,s,i));
  const cut:Plan=[...quarter(-1,-1), ...quarter(1,-1).reverse(),
    ...quarter(1,1), ...quarter(-1,1).reverse()];
  for (let j=1;j<=3;j++) {
    const y=j*5;
    const f=j===1?-12.51:-19.69;
    slab(m.ivory,deck(f),y-.414,.414,[cut]);
    if (j===1) for (let a=0;a<16;a++)
      guard(k,[f,-19.2+2.4*a],[f,-19.2+2.4*(a+1)],y,false);
    for (const s of both) {
      for(const d of both) for(let i=0;i<4;i++) guard(k,arc(d,s,i),arc(d,s,i+1),y,true);
      for(let i=0;i<8;i++)
        guard(k,[-8.2+i*2.4,14*s],[-8.2+(i+1)*2.4,14*s],y,true);
      // The uppermost pair of curved runs finish on the third return.
      const openings=j===3?[2.22,4.79,7.32,9.758,12.2]:[2.22,4.106,6.083,7.98,10.02,12.2];
      for(let i=0;i<openings.length-1;i++) {
        if (j!==3 && i===3) continue;
        guard(k,[-10,openings[i]*s],[-10,openings[i+1]*s],y,true);
      }
      for (const x of [-7.56,1.434,10.424]) {
        box(m.ash,x,y-.578,17.467*s,8.717,.254,5.214);
        for(const u of [-3,0,3]) box(m.lamp,x+u,y-.742,16.469*s,.173,.088,.183);
      }
    }
    guard(k,[12.8,-12.21],[12.8,12.21],y,false);
  }
  for(let i=-9;i<=9;i++) box(m.steel,-19.618,13.61,i*1.969,.131,14.024,.084);
  for(const s of both) {
    for(const x of [-9.608,12.32]) {
      drum(m.trim,x,10.317,13.932*s,.903,20.692,.959,20);
      drum(m.gold,x,20.352,13.932*s,1.187,.638,.91,18);
    }
    for(const x of [-3.35,6.03,17.984]) {
      drum(m.trim,x,10.339,17.609*s,.541,20.721,.567,14);
      drum(m.bronze,x,.183,17.609*s,.61,.367,.635,14);
    }
    // The flat entrance ceiling and folded lanterns span the cross lobby.
    box(m.ash,-16.119,6.546,9.974*s,7.299,.196,19.95);
    for(const z of [4.878,14.629]) {
      drum(m.trim,-17.33,3.094,z*s,.581,6.223,.634,18);
      drum(m.gold,-17.33,6.297,z*s,1.047,.414,.597,16);
      drum(m.lilac,-17.33,6.451,z*s,.913,.096,.907,18);
      for(let i=0;i<10;i++) {
        const a=i*pi/5;
        m.bronze.strut([-17.33+.619*Math.cos(a),6.107,z*s+.619*Math.sin(a)],
          [-17.33+1.179*Math.cos(a),6.467,z*s+1.179*Math.sin(a)],.042);
      }
    }
    // Upper windows open directly onto the gallery overlooking the drive.
    k.sheet(m.glass,west,Math.min(18.87*s,0),Math.max(18.87*s,0),6.65,20.65,19.632);
    box(m.steel,-19.65,13.593,18.788*s,.14,14.046,.189);
  }
}

// The east elevation of Heavenlies is a deep, irregular timber grille.
// The lower level is open to The Stage and to the passage to the offices.
function screen(k:Westin) {
  const {m,box,rect,sheet}=k;
  for(const s of both) {
    box(m.ash,13.235,2.485,s*6.587,.822,4.964,.735);
    box(m.ash,13.235,2.487,s*11.245,.841,4.988,.758);
  }
  for (const z of [-12.63,-10.83,-8.33,-6.6,-5.34,-1.65,1.65,5.34,6.6,8.33,10.83,12.63])
    box(m.ash,13.073,12.594,z,.342,15.873,.296);
  for (const h of [4.64,5.214,6.091,9.483,10.14,11.595,14.62,15.356,16.166,18.939,20.381])
    box(m.ash,13.069,h,0,.397,.431,25.473);
  for (const s of both) {
    for (const [z,w] of [[3.476,3.57],[7.55,1.718],[9.641,2.45],[11.704,1.712]]) {
      for (const h of [7.424,12.789,17.983]) {
        box(m.ash,13.07,h,s*z,.326,.24,w);
        if ((h>10) !== (w>2)) box(m.ivory,13.27,h+.467,s*z,.083,.804,w-.136);
      }
    }
    box(m.ash,13.047,12.312,7.11*s,.45,.261,10.57);
    for(let i=0;i<6;i++) {
      const z=s*(3.78+2.941*i);
      rect(m.walnut,west,z,9.582,-23.9,2.906,9.386,.228);
      sheet(m.shop,west,z-1.277,z+1.277,6.273,13.31,-23.749,i,3,2,2);
    }
  }
  for(const h of [4.431,9.267,14.403,19.963]) {
    box(m.lamp,13.288,h,0,.344,.084,25.236);
    box(m.walnut,13.427,h+.096,0,.513,.141,25.581);
  }
}

export function hotelAtrium(k: Westin) {
  const { m, box, slab } = k;
  slab(m.marble,deck(-19.71),-.209,.209);
  box(m.black,4.558,.009,0,16.743,.032,25.118);
  for (const d of both) {
    box(m.gold,4.55,.031,12.377*d,16.301,.012,.043);
    box(m.gold,4.55+d*8.122,.031,0,.047,.012,24.662);
    box(m.cloth,-14.411,.004,d*2.979,10.48,.016,.146);
    for (const x of [-17.53,-11.51]) box(m.cloth,x,.002,10.88*d,.102,.019,15.474);
    for (const z of [4.75,8.944,13.138,17.332])
      box(m.cloth,-14.52,.013,z*d,6.043,.008,.087);
  }
  galleries(k);
  terrace(k);
  screen(k);
  heavenlyStairs(k);
}
