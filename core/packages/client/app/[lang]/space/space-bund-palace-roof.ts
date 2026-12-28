import { length, localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import {
  annex, arc, axis, both, eastTower, line, north, rect, ridgeY, river, roofY, series, shell,
  shift, side, type Mat, type Studio,
} from './space-bund-palace-kit';
import { pediment, sash } from './space-bund-palace-elevations';

// Two different surviving pavilions frame the east terrace. The original
// third pavilion on the west corner is absent in recent street photographs.
const terraceEnd=30.57;
const name='THE SWATCH ART PEACE HOTEL';
const horizontal=(y: number): Face => (x,z,d=0) => north(x,y+d,-z);
const top=(points: Plan): Plan=>points.map(([x,z])=>[x,-z]);
const octagon=(x: number, z: number, a: number): Plan => series(8).map(i=>{
  const t=(i-.5)*Math.PI/4;
  return [x+Math.sin(t)*a/Math.cos(Math.PI/8),z+Math.cos(t)*a/Math.cos(Math.PI/8)];
});

// A course is a ruled band between successive rings. No coincident caps
// between the rolled copper sheets and no triangles collapsed at the pole.
function cap(k: Studio, outline: Plan, y: number, x: number, z: number, profile: Plan, mat: Mat, ribs = 0) {
  const at=(i: number, [r,h]: Point) => north(x+(outline[i][0]-x)*r,y+h,z+(outline[i][1]-z)*r);
  for (const [j,v] of profile.slice(1).entries()) {
    for (const i of series(outline.length)) {
      const next=(i+1)%outline.length;
      const a=at(i,profile[j]), b=at(next,profile[j]), c=at(next,v), d=at(i,v);
      k.quad(a,b,c,d,mat);
      if (ribs && !(i%ribs)) {
        // A narrow standing seam has two differently lit cheeks. Keep it
        // continuous as the skirt flares and rolls back under the cupola.
        const l=at((i+outline.length-1)%outline.length,profile[j]);
        const t=at((i+outline.length-1)%outline.length,v);
        const move=(p: Vec3,q: Vec3,w: number): Vec3 =>
          [p[0]+(q[0]-p[0])*w,p[1]+.007,p[2]+(q[2]-p[2])*w];
        const u=move(a,north(x,a[1],z),-.016), w=move(d,north(x,d[1],z),-.016);
        k.quad(move(a,l,.018),u,w,move(d,t,.018),mat);
        k.quad(u,move(a,b,.018),move(d,c,.018),w,mat);
      }
    }
  }
  const [r,h]=profile[profile.length-1];
  k.skin(horizontal(y+h),top(outline.map(([u,v])=>[x+(u-x)*r,z+(v-z)*r])),0,mat);
}

function cupola(k: Studio) {
  const { box, course, drum, m, skin }=k;
  const x=-3.12, z=-1.622;
  const ring=octagon(x,z,2.823);
  // The visible four faces continue the street bay. A regular octagon
  // here would leave a gap in the parapet at the oblique river corner.
  const base: Plan=[...eastTower.slice(1,-1),[-.06,-.36],[-.06,-2.94],[-1.86,-4.73],[-4.47,-4.73]];
  course(base,roofY,[[0,0],[0,.976],[.073,1.05],[.072,1.113],[-.731,1.132]],m.ivory);
  course(base,roofY,[[.006,.831],[.061,.872],[.061,.976],[.012,.99]],m.clay);
  for (const [i,p] of ring.entries()) {
    const q=ring[(i+1)%8],w=length(p,q),f=side(p,q);
    const l={ x:0,lo:29.736,hi:31.45,w:.842,rise:.408 };
    skin(f,rect(0,w,29.341,32.091),0,m.ivory,[line(l)],.215,false,m.carve);
    sash(k,f,l,-.21,1,i%4?m.glass[0]:m.glass[2],true);
    skin(f,line(l,.118),.113,m.carve,[line(l)],.113,true);
    box(f,0,29.687,.031,1.109,.096,.289,m.pale);
    skin(f,[[-.087,31.413],[-.154,31.927],[.154,31.927],[.087,31.413]],.191,m.carve,[],.203,true);
  }
  course(ring,32.026,[[.002,-.158],[.131,-.066],[.131,.054],[.265,.148],
    [.35,.184],[.35,.237],[.148,.261],[-.077,.287]],m.pale);
  // Flared skirt, cylindrical knuckle, then a low copper dome.
  // Separate the eight structural hips from the joints halfway along each
  // sheet. Their outlines soften towards the top of the copper bell.
  const bell=octagon(x,z,1).flatMap((p,i,a): Plan=>{
    const q=a[(i+1)%8];
    const mid=(u: number,v: number,c: number)=>c+((u+v)/2-c)*1.018;
    return [p,[mid(p[0],q[0],x),mid(p[1],q[1],z)]];
  });
  cap(k,bell,32.291,x,z,[[2.738,0],[2.713,.109],[2.392,.207],
    [2.136,.416],[1.902,.767],[1.73,1.267],[1.687,1.602],[1.778,1.667],
    [1.773,1.742],[1.679,1.793],[1.416,2.159],[1.091,2.45],[.636,2.691],[.29,2.734]],m.copper,1);
  drum(north,x,z,35.016,35.144,.341,m.copper,.226,8);
  drum(north,x,z,35.138,36.561,.027,m.iron,.013,6);
}

function southPavilion(k: Studio) {
  const { m, skin, box, drum, plane }=k;
  const local=(u: number,v: number): Point => {
    const [x,,z]=river(-3.042+u,0,v-3.212);
    return [x+axis,z-8.5];
  };
  const [cx,cz]=local(0,0);
  const plan: Plan=[local(-2.852,2.791),local(2.852,2.791),local(2.852,-2.791),local(-2.852,-2.791)];
  for (const [i,p] of plan.entries()) {
    const q=plan[(i+1)%4],f=side(p,q),w=length(p,q);
    const door={x:0,w:1.262,lo:28.431,hi:31.115,rise:.434};
    const windows=both.map(s=>arc(s*1.606,29.932,.418,.593,18,0,Math.PI*2).slice(0,-1));
    skin(f,rect(0,w,28.237,31.548),0,m.carve,[line(door),...windows],.202,false,m.rebate);
    sash(k,f,door,-.192,1,m.glass[i%2?0:2]);
    skin(f,line(door,.114),.141,m.pale,[line(door)],.141,true);
    for (const [j,s] of both.entries()) {
      const x=s*1.606;
      skin(f,arc(x,29.932,.511,.704,18,0,Math.PI*2).slice(0,-1),.09,m.pale,[windows[j]],.09,true);
      skin(f,windows[j],-.19,m.glass[j?0:1]);
      box(f,x,29.93,-.168,.041,1.171,.058,m.brass);
      box(f,x,30.048,-.156,.796,.052,.061,m.brass);
      box(f,s*.829,29.585,.049,.267,2.611,.323,m.clay);
      box(f,s*.829,30.948,.131,.434,.161,.32,m.pale);
      box(f,s*(w/2-.203),29.874,.105,.366,3.21,.192,m.carve);
    }
    drum(north,p[0],p[1],31.502,31.704,.312,m.pale,.298,8);
    drum(north,p[0],p[1],31.701,32.047,.254,m.pale,.074,8);
    pediment(k,f,0,31.023,.14,2.059,.621,'peak',m.pale);
  }
  k.course(plan,31.453,[[.035,-.18],[.14,-.095],[.141,.054],[.212,.107],[.201,.184],[-.31,.199]],m.pale);
  const outline: Plan=series(20).map(i=>{
    const a=(i-.5)*Math.PI/10;
    const r=(Math.cos(a)**6+Math.sin(a)**6)**(-1/6);
    return local(r*Math.sin(a)*2.845,r*Math.cos(a)*2.763);
  });
  cap(k,outline,31.622,cx,cz,[[1,0],[.994,.143],[.953,.451],[.879,.707],
    [.774,.954],[.657,1.114],[.52,1.227],[.276,1.312]],m.copper,2);
  const turret: Plan=[local(-.744,.744),local(.744,.744),local(.744,-.744),local(-.744,-.744)];
  for (const [i,p] of turret.entries()) {
    const f=side(p,turret[(i+1)%4]),l={x:0,w:.486,lo:33.195,hi:34.298,rise:.244};
    plane(f,0,32.896,34.52,0,1.488,m.carve);
    skin(f,line(l,.075),.064,m.pale,[line(l)],.071,true);
    for (const s of both) box(f,s*.623,33.707,.056,.197,1.675,.12,m.pale);
  }
  k.course(turret,34.45,[[0,-.157],[.105,-.066],[.176,.03],[.176,.131],[-.35,.137]],m.pale);
  cap(k,turret,34.58,cx,cz,[[.923,0],[.587,.134],[.319,.502],[.258,.697],[.123,.763]],m.copper,1);
  drum(north,cx,cz,35.33,35.661,.067,m.brass,.047,7);
  drum(north,cx,cz,35.519,35.725,.123,m.copper,.036,7);
}

// Photographs and the restoration drawing show the large arched attic
// window directly over the 1906 plaque, with a separate cross-gable behind.
function stairGable(k: Studio) {
  const { m, skin, box, quad, plane }=k;
  const front=shift(north,axis),rear=localFace(0,8.5-20.41,Math.PI);
  const half=4.83, top=34.39, eave=31.947;
  const shape: Plan=[[-half,roofY],[-half,eave],[0,top],[half,eave],[half,roofY]];
  const fan={x:0,w:3.779,lo:28.851,hi:30.868,rise:1.872};
  for (const f of [front,rear]) {
    skin(f,shape,0,m.clay,[line(fan,0,22)],.274,false,m.terra);
    skin(f,line(fan,0,22),-.249,m.glass[1]);
    skin(f,line(fan,.239,22),.131,m.terra,[line(fan,0,22)],.131,true);
    const r=fan.w/2;
    for(let i=-3;i<=3;++i) {
      const x=i*.49, h=fan.hi-fan.rise+Math.sqrt(r*r-x*x)-fan.lo;
      box(f,x,fan.lo+h/2,-.21,.063,h,.14,m.oak);
    }
    box(f,0,30.212,-.184,2.987,.095,.148,m.oak);
    box(f,0,28.577,.018,3.828,.519,.261,m.ivory);
    for (const s of both) {
      for (let j=0;j<2;++j) {
        const x=s*(3.117+j*1.053);
        box(f,x,29.998,.11,.453,3.952,.336,m.terra);
        plane(f,x,28.433,31.451,.292,.285,m.ivory);
        for (const y of [31.759,31.921]) box(f,x,y,.204,.583,.104,.423,m.terra);
      }
      const p: Plan=[[s*(half+.057),eave-.135],[s*(half+.057),eave+.081],
        [0,top+.082],[0,top-.138]];
      skin(f,p,.227,m.terra,[],.398,true);
      for (let j=0;j<7;++j) {
        const y=30.588+.46*j;
        const w=Math.min(half,half*(top-y)/(top-eave))-.1;
        const left=j<2?1.445:.028;
        plane(f,(w+left)*.5*s,y,y+.029,.014,w-left,m.rebate);
      }
    }
    box(f,0,28.199,.088,9.752,.129,.362,m.terra);
  }
  for (const s of both) {
    const low=front(half*s,eave), high=front(half*s,eave,-20.41);
    const b=front(half*s,28.192), c=front(half*s,28.192,-20.41);
    if (s>0) quad(b,c,high,low,m.ivory);
    else {
      // The roof bar opens off this flank. The door and service window
      // positions are inferred from the elevated street views.
      const f=side([axis-half,-20.41],[axis-half,0]);
      const exit={x:2.114,w:1.896,lo:28.277,hi:31.211,rise:.344};
      const upper=[-5.556,-2.538,6.563].map(x=>({x,w:1.461,lo:29.451,hi:31.089}));
      skin(f,rect(0,20.41,28.192,eave),0,m.ivory,[line(exit),...upper.map(a=>line(a))],.204,false,m.carve);
      const door=shift(f,exit.x);
      sash(k,f,exit,-.195,1,m.glass[2]);
      skin(f,line(exit,.117),.089,m.terra,[line(exit)],.089,true);
      for (const j of both) box(door,j*.126,29.365,-.083,.034,.746,.127,m.brass);
      for (const a of upper) {
        sash(k,f,a,-.194,1,m.glass[1],true);
        box(f,a.x,a.lo-.044,.055,a.w+.22,.092,.228,m.terra);
        box(f,a.x,a.hi+.054,.013,a.w+.24,.172,.203,m.clay);
      }
      for (const x of [-4.154,.529,3.67,8.048]) {
        box(f,x,30.363,.069,.184,.581,.162,m.iron);
        box(f,x,30.394,.143,.127,.404,.134,m.lamp);
      }
      for (const x of [-6.755,8.921]) box(f,x,30.131,.086,.086,3.739,.128,m.iron);
    }
    const A=front((half+.206)*s,eave-.021,.192),B=front(0,top+.076,.192);
    const C=front(0,top+.076,-20.63),D=front((half+.206)*s,eave-.021,-20.63);
    if (s<0) quad(A,B,C,D,m.copper);
    else quad(B,A,D,C,m.copper);
    // Standing seam pans on either side of the copper saddle.
    for (const i of series(18)) {
      const z=-.413-i*1.11;
      k.rod(front,[.021*s,top+.071,z],[s*(half+.172),eave+.007,z],.024,m.copper);
    }
  }
  box(front,0,top+.064,-10.151,.094,.111,20.828,m.copper);
}

function attic(k: Studio) {
  const { m, quad, box, skin, plane }=k;
  const l=axis+4.82,r=77.04,mid=-8.51;
  const eave=28.249, bottom=roofY;
  for (const s of both) {
    const z=mid+s*8.654;
    const A=north(l,eave,z),B=north(r,eave,z),C=north(r,ridgeY,mid),D=north(l,ridgeY,mid);
    if (s===1) quad(A,B,C,D,m.slate);
    else quad(B,A,D,C,m.slate);
    const f=localFace(-axis,8.5+z,s===1?0:Math.PI);
    for (const [j,u] of [41.744,45.022,49.032,53.016,57.541,62.201,66.841].entries()) {
      const h=shift(f,u*s,-.868);
      const w=1.122, lo=28.537, hi=30.132;
      const light={x:0,w:.688,lo:lo+.212,hi:hi-.051};
      skin(h,[[-w/2,lo],[-w/2,hi],[0,hi+.439],[w/2,hi],[w/2,lo]],0,m.clay,[line(light)],.106,false,m.terra);
      plane(h,0,light.lo,light.hi,-.093,.688,m.glass[(j+1)%3]);
      plane(h,0,light.lo,light.hi,-.075,.045,m.oak);
      plane(h,0,29.653,29.711,-.07,.688,m.oak);
      for (const t of both) {
        const a=h(t*w/2,lo),b=h(t*w/2,hi),c=h(t*w/2,hi,-3.211);
        const d=h(t*w/2,lo,-.065);
        if (t<0) quad(a,b,c,d,m.clay);
        else quad(b,a,d,c,m.clay);
        const v=[h(t*.701,hi-.036,.131),h(0,hi+.528,.131),h(0,hi+.528,-4.13),h(t*.701,hi-.036,-3.311)];
        if (t===1) quad(v[1],v[0],v[3],v[2],m.slate);
        else quad(v[0],v[1],v[2],v[3],m.slate);
      }
      skin(h,[[-.731,hi-.011],[0,hi+.559],[.731,hi-.011],[.658,hi-.091],
        [0,hi+.421],[-.658,hi-.091]],.199,m.terra,[],.127,true);
    }
  }
  const west=localFace(r-axis,8.5+mid,-Math.PI/2);
  skin(west,[[-8.654,bottom],[0,ridgeY],[8.654,bottom]],0,m.ivory);
  box(north,(l+r)/2,ridgeY,mid,r-l+.086,.148,.268,m.copper);
  for (const x of [57.947,64.201,75.177]) {
    box(north,x,31.143,-8.123,.914,3.971,1.051,m.clay);
    for (const y of [32.463,32.938,33.119]) box(north,x,y,-8.123,1.087,.104,1.227,m.carve);
    box(north,x,33.187,-8.123,.721,.043,.858,m.iron);
  }
  const tower=octagon(73.477,-.584,2.926);
  k.course(tower,roofY,[[0,-.086],[0,.616],[.111,.68],[.111,.787],[-.15,.823]],m.terra);
  cap(k,tower,roofY+.817,73.477,-.584,[[1,0],[.86,.21],[.42,.374],[.271,.497]],m.copper);
}

function parapet(k: Studio) {
  const { box, skin, m, text, rod }=k;
  const edge=(points: Plan) => {
    k.course(points,roofY,[[.015,-.14],[.015,.927],[-.323,.927],[-.323,-.021]],m.ivory,false);
    k.course(points,roofY,[[.008,.913],[.031,.913],[.031,1],[-.372,1],[-.372,.912],[-.311,.912]],m.terra,false);
    k.course(points,roofY,[[.008,-.172],[.155,-.146],[.155,-.012],[.006,.008]],m.terra,false);
  };
  edge([[-.59,0],[terraceEnd+.09,0]]);
  const rear=shell[shell.length-1];
  edge([[rear[0]+.23,rear[1]],shell[0],eastTower[0],eastTower[1]]);
  for (const x of [1.69,15.9,30.157]) box(north,x,28.741,.023,.644,.961,.126,m.clay);
  const signs = [[north,8.717,'斯沃琪和平饭店艺术中心',9.82,.623],
    [north,23.147,name,12.161,.382],[river,-.237,name,10.699,.422]] as const;
  for (const [f,x,str,w,h] of signs) {
    for (const y of [28.51,28.929]) box(f,x,y,.143,w+.247,.025,.042,m.brass);
    const n=Math.round(w/1.301);
    for (const i of series(n+1)) {
      const u=x-w/2+i*w/n;
      box(f,u,28.712,.11,.027,.461,.038,m.iron);
      rod(f,[u,28.491,.114],[u,28.34,.015],.028,m.iron);
    }
    text(f,str,x,28.727,.163,w,h,m.gold,.067);
  }
  skin(horizontal(roofY),top(shell),0,m.deck);
  skin(horizontal(18.85),top(annex),0,m.slate);
  k.course(annex,18.85,[[0,0],[0,.555],[.057,.609],[.057,.684],[-.285,.684],[-.285,0]],m.carve);
  for (const i of series(2)) {
    const x=79.143+i*2.36;
    box(north,x,19.403,-9.518,1.754,1.141,2.582,m.carve);
    for (const j of series(5)) box(north,x,19.087+j*.138,-8.217,1.38,.071,.055,m.iron);
  }
  k.flag(river(.985,28.271,-.567),6.765,2.48);
}

// This later low addition has a rounded outline in way/177998982. It is
// behind the hotel, below the sill of the second storey. Only the footprint
// survives in the street survey, so the service openings are approximate.
function southWing(k: Studio) {
  const {box,skin,m,course}=k;
  const back: Plan=[[55.01,-17.01],[71.27,-17.01],[71,-20.28],[69.34,-22.91],[66.34,-24.61],
    [62.86,-25.09],[59.96,-24.51],[56.9,-22.74],[55.14,-19.96]];
  const base=6.08;
  for (const [i,p] of back.entries()) {
    if (i===0) continue;
    const q=back[(i+1)%back.length];
    const f=side(p,q),w=length(p,q);
    const service=i===2||i===8;
    const a={x:0,w:service?1.939:1.667,lo:service?-.105:1.071,hi:3.46};
    skin(f,rect(0,w,-.53,base),0,m.ashlar,[line(a)],.161,false,m.carve);
    if (service) {
      k.plane(f,0,a.lo,a.hi,-.158,a.w,m.iron);
      for (const y of series(6)) k.plane(f,0,2.517+y*.126,2.578+y*.126,-.145,1.761,m.shadow);
      box(f,0,1.156,-.127,.038,2.443,.074,m.brass);
    } else {
      sash(k,f,a,-.155,2,m.glass[0],true);
      box(f,0,a.lo-.098,.037,a.w+.32,.149,.178,m.carve);
    }
    box(f,0,a.hi+.089,.034,a.w+.394,.179,.198,m.carve);
    box(f,0,4.35,.026,1.217,.559,.115,m.iron);
    for (const j of series(4)) k.plane(f,0,4.14+j*.114,4.21+j*.114,.092,1.072,m.shadow);
  }
  skin(horizontal(base),top(back),0,m.slate);
  course(back,base,[[.002,-.917],[.112,-.822],[.112,-.701],[.017,-.614],[.017,.427],
    [.137,.463],[.137,.553],[-.316,.553],[-.316,-.014]],m.carve);
  for (const x of [61.46,64.29]) {
    box(north,x,6.441,-20.574,1.558,.824,2.52,m.ashlar);
    box(north,x,6.877,-20.574,1.633,.09,2.593,m.carve);
    for (const z of [-19.994,-21.141]) k.drum(north,x,z,6.916,6.962,.552,m.iron,.552,12);
  }
}

export function roof(k: Studio) {
  parapet(k);
  southWing(k);
  cupola(k);
  southPavilion(k);
  stairGable(k);
  attic(k);
}
