import type { Vec3 } from './space-state';
import { localFace } from './space-shanghai-block';
import { east, fronts, gate, hall, north, sides, south, yard, type Pier } from './space-shanghai-bund-qin-pier-kit';
import { ridge, roofLevel, wings } from './space-shanghai-bund-qin-pier-roof';

function frontage({m,box,parts,rod,post,rail,print,signLetter}:Pier) {
  // The broad glass awning crosses the two recessed service yards.
  // Gilt lettering sits on rails at the west recess, between two peaks.
  const z=-25.1, x=(fronts[0]+fronts[1])/2, y=5.092;
  const f=localFace(x,z-.14,Math.PI);
  const canopy = (a:number,b:number,v:number,d:number) => {
    parts(m.glass).quad([a,y,v],[a,y,d],[b,y,d],[b,y,v],0,0,b-a,d-v);
  };
  canopy(-43.8,43.8,z,-22.69);
  const gaps = [[-43.8,wings[0].x-wings[0].w],[wings[0].x+wings[0].w,wings[1].x-wings[1].w],
    [wings[1].x+wings[1].w,wings[2].x-wings[2].w],[wings[2].x+wings[2].w,43.8]];
  for (const [a,b] of gaps) canopy(a,b,-22.69,north);
  for (const u of wings) canopy(u.x-u.w,u.x+u.w,-22.69,u.z);
  for (let j=0;j<=4;j++) {
    const depth=z+(north-z)*j/4;
    for (const [a,b] of j===0?[[-43.83,43.83]]:gaps) {
      box(m.frame,(a+b)/2,y-.041,depth,b-a,.153,.124);
      if (j!==0) box(m.silver,(a+b)/2,y+.032,depth,b-a,.04,.082);
    }
  }
  for (let j=0;j<=64;j++) {
    const u=-43.8+87.6*j/64;
    const wing=wings.find(w=>Math.abs(w.x-u)<w.w);
    const back=wing?wing.z:north;
    rod(m.frame,[u,y-.09,z],[u,y-.09,back],.099,.205);
    if (wing) continue;
    if (j%5===0) box(m.warm,u,y-.239,z+4.408,.082,.047,5.725);
  }
  for (const u of [-43.4,-36.24,-23.36,x,-5.33,6.36,15.1,23.89,35.8,43.34]) {
    const v=z+.99;
    box(m.frame,u,2.503,v,.218,4.624,.235);
    box(m.frame,u,y-.347,(z+north)/2,.185,.31,north-z);
    box(m.stone,u,.506,v,.716,.598,.708);
    box(m.silver,u,.792,v,.533,.118,.517);
    for (const sign of sides) box(m.frame,u+sign*.108,2.74,v,.047,3.991,.339);
  }
  for (let i=-2;i<=2;i++) {
    const u=x+2.05*i;
    box(m.frame,u,5.985,z+.088,.059,1.894,.073);
    rod(m.frame,[u,6.779,z+.083],[u,y,z+1.706],.055);
  }
  for (const h of [5.352,6.064,6.414,6.76]) box(m.frame,x,h,z-.004,10.884,h<6 ? .018 : .026,.169);
  const pitch=1.346, cy=6.424, dep=.105;
  signLetter(f,m.brass,'秦',[-3.5*pitch,cy,0],1.158,1.199,dep);
  signLetter(f,m.brass,'皇',[-2.5*pitch,cy,0],1.158,1.199,dep);
  print(f,m.brass,'岛路游船码头',[pitch,cy,0],pitch*6,1.236,dep);
  print(f,m.brass,'Welcome To Qinhuangdao Road Pier',[0,5.488,0],10.696,.426,.074);
  // Concrete frontage, entrance rails, kerb furniture and stops.
  box(m.stone,0,yard-.135,-22.846,east*2,.27,19.772);
  box(m.floor,0,yard-.103,-31.699,88.684,.206,.178);
  for (let j=-14;j<=14;j++) {
    const u=3.064*j;
    if (fronts.some(c=>Math.abs(c-u)<2.4)) continue;
    post(m.black,u,-31.3,yard,yard+.118,.157,.144);
    post(m.frame,u,-31.3,yard+.114,yard+.759,.097,.073);
    post(m.silver,u,-31.3,yard+.565,yard+.679,.088);
  }
  const hydrant=x-11.26;
  post(m.black,hydrant,-30.732,yard,yard+.191,.18,.154);
  post(m.oxblood,hydrant,-30.732,.386,.96,.107,.126);
  post(m.vermilion,hydrant,-30.732,.926,1.09,.166,.049);
  rod(m.oxblood,[hydrant-.218,.787,-30.732],[hydrant+.218,.787,-30.732],.147,.147,8);
  for (const sign of sides) {
    rod(m.silver,[hydrant+sign*.177,.787,-30.732],[hydrant+sign*.241,.787,-30.732],.179,.179,8);
  }
  for (const u of [x-2.73,14.02]) {
    box(m.frame,u,.769,-30.92,1.19,1.109,.452);
    box(m.silver,u,1.335,-30.92,1.248,.082,.536);
    for (const s of sides) {
      box(s===1?m.blue:m.green,u+s*.283,.74,-31.154,.498,.834,.035);
      box(m.black,u+s*.283,1.059,-31.178,.312,.139,.034);
    }
  }
  for (const u of fronts) {
    for (const sign of sides) {
      const a=u+sign*2.132, b=u+sign*5.105;
      rail([a,yard,-22.676],[a,yard,-26.224],m.silver,1.045,1.51,false,false);
      rail([a,yard,-26.224],[b,yard,-26.224],m.silver,1.045,1.51,false);
    }
  }
}

function yards({m,box,post,parts,print}:Pier) {
  for (const s of sides) {
    const centre=s<0?-14.645:15.175;
    // The grilles are visible above two tiers of clipped planting in the two setbacks.
    for (const j of sides) {
      const x=centre+4.32*j;
      box(m.stone,x,.412,-18.712,8.132,.39,2.772);
      box(m.green,x,1.022,-19.506,8.053,.88,1.1);
      box(m.green,x,1.256,-18.229,8.018,1.39,1.552);
      box(m.silver,x,.649,-15.691,7.445,.316,2.243);
      for (let i=-2;i<=2;i++) {
        const u=x+1.392*i;
        box(m.roof,u,1.58,-15.832,1.217,1.59,1.223);
        box(m.spandrel,u,1.693,-16.449,1.069,1.202,.067);
        for (let l=1;l<=9;l++) {
          const y=1.057+l*.118;
          parts(m.silver).quad([u-.524,y,-16.527],[u-.524,y+.047,-16.481],
            [u+.524,y+.047,-16.481],[u+.524,y,-16.527]);
        }
      }
      rodDuct(x,j);
    }
    function rodDuct(x:number,sign:number) {
      const path=x+sign*1.422;
      box(m.roof,path,3.591,-14.917,3.892,.908,3.531);
      box(m.roof,path,2.907,-16.103,3.734,.522,1.172);
      for (let j=0;j<4;j++) box(m.silver,path,3.573,-13.597-j*.821,3.924,.965,.066);
    }
    const x=centre-5.674;
    box(m.frame,x,2.314,-20.276,4.428,1.948,.223);
    box(m.paper,x,2.314,-20.403,4.113,1.691,.066);
    for (const j of sides) post(m.frame,x+j*1.766,-20.23,.205,1.61,.076);
    const face=localFace(x,-20.439,Math.PI);
    print(face,m.frame,'黄浦江游览',[0,2.778,.005],1.295,.204);
    parts(m.blue).quad(face(-1.71,1.803,.014),face(1.74,1.803,.014),face(1.74,1.953,.014),face(-1.71,1.953,.014));
    for (let i=0;i<8;i++) {
      const px=x-1.543+i*.437;
      box(m.aqua,px,2.163,-20.451,.345,.254,.022);
      box(m.frame,px,2.427,-20.451,.312,.036,.018);
    }
  }
}

function doors({m,box,rod,pane,print,signLetter}:Pier,x:number,z:number,w:number,i:number) {
  const ticket=i===0, opening=ticket?1.335:1.935;
  for (const sign of sides) {
    const a=x+sign*opening, b=x+sign*w;
    pane(m.clear,[a,z],[b,z],hall,4.934);
    if (!ticket) {
      const u=x+sign*(opening+.867);
      box(m.frame,u,.418,z-.162,1.694,.168,.118);
      box(m.frame,u,3.119,z-.162,1.69,.117,.118);
      box(m.frame,a,1.72,z-.162,.097,2.883,.127);
      pane(m.clear,[a,z-.169],[a+1.707*sign,z-.169],.435,3.12);
      rod(m.silver,[a+sign*.181,1.093,z-.315],[a+sign*.181,1.904,z-.315],.044,.044,8);
      for (const v of [1.159,1.832]) rod(m.silver,[a+sign*.181,v,z-.315],[a+sign*.181,v,z-.154],.041);
    }
    box(m.ash,(a+b)/2,1.334,z-.094,w-opening,.061,.048);
    for (let j=0;j<=3;j++) {
      const u=a+(b-a)*j/3;
      box(m.frame,u,2.631,z,.099,4.669,.192);
      box(m.walnut,u,2.632,z-.112,.055,4.641,.044);
    }
  }
  box(m.frame,x,3.157,z,2*w,.17,.272);
  pane(m.clear,[x-opening,z],[x+opening,z],3.219,4.968);
  box(m.frame,x,4.746,z,2*w,.101,.23);
  if (ticket) {
    box(m.walnut,x,.818,z,2*opening,1.06,.29);
    box(m.stone,x,1.343,z,2*opening+.094,.095,.68);
    box(m.silver,x,2.265,z,.098,1.818,.153);
    pane(m.clear,[x-opening,z],[x+opening,z],1.534,3.156);
    for (const s of sides) {
      box(m.black,x+s*.63,1.539,z+.293,.389,.288,.149);
      box(m.aqua,x+s*.63,1.541,z+.215,.316,.226,.019);
    }
  }
  const f=localFace(x,z-.219,Math.PI);
  box(i===1?m.amber:m.frame,x,3.766,z-.105,4.169,.832,.218);
  if (ticket) {
    print(f,m.opal,'购',[-.824,3.766,.014],.363,.356);
    signLetter(f,m.opal,'票',[-.417,3.766,.014],.356,.353,.024);
  } else print(f,m.opal,i===1?'入口':'出口',[-.62,3.767,.014],.803,.356);
  print(f,m.opal,['Tickets','Entrance','Exit'][i],[.536,3.768,.015],1.026,.216);
  if (!ticket) {
    const h=i===1 ? .18 : -.18;
    for (const s of sides) rod(m.opal,f(1.576+s*.163,3.76-h,.019),f(1.576,3.76+h,.019),.063);
  }
}

export function pierFront(k:Pier) {
  const {m,box,pane,rod,parts} = k;
  frontage(k);
  yards(k);
  box(m.floor,0,hall-.177,(north+south)/2,2*east,.354,south-north);
  let last=-east;
  wings.forEach(({x,w,z},i)=>{
    const a=x-w;
    box(m.spandrel,(a+last)/2,2.729,north,a-last,4.921,.305);
    box(m.floor,x,hall-.052,(north+z)/2,2*w,.104,north-z);
    for (const sign of sides) {
      const u=x+sign*w;
      pane(m.clear,[u,z],[u,north],hall,5.113);
      for (let j=0;j<=6;j++) {
        const p=z+(north-z)*j/6;
        box(m.frame,u,2.686,p,.203,4.815,.125);
        box(m.ash,u-sign*.11,2.691,p,.043,4.78,.083);
      }
      for (const y of [.382,3.449,4.984]) box(m.frame,u,y,(north+z)/2,.157,.147,north-z);
    }
    doors(k,x,z,w,i);
    last=x+w;
  });
  box(m.spandrel,(last+east)/2,2.729,north,east-last,4.921,.315);
  for (const s of sides) {
    const x=s*(east-.124);
    box(m.plaster,x,2.724,.091,.248,4.956,south-north);
    const peak:Vec3=[x,ridge-.118,0], a:Vec3=[x,roofLevel(north)-.101,north], b:Vec3=[x,roofLevel(south)-.101,south];
    parts(m.frame).triangle(s===1?a:b,peak,s===1?b:a);
    const back=([x,y,z]:Vec3):Vec3=>[x-.104*s,y,z];
    parts(m.plaster).triangle(back(s===1?b:a),back(peak),back(s===1?a:b));
    for (let j=-7;j<=7;j++) {
      const z=1.622*j;
      rod(m.frame,[x-s*.147,.294,z],[x-s*.147,roofLevel(z)-.133,z],.135,.118);
    }
  }
  // South windows are continuous below the stair header. The two glazed
  // leaves alongside it are real openings onto the service walk.
  box(m.stone,0,yard-.136,14.676,east*2,.272,3.072);
  for (const [a,b] of [[-east,-15.97],[-12.93,gate-4.863],[gate+4.863,28.31],[31.37,east]]) {
    const n=Math.ceil((b-a)/1.748);
    pane(m.clear,[a,south],[b,south],hall,5.128);
    for (let j=0;j<=n;j++) {
      const x=a+(b-a)*j/n;
      box(m.frame,x,2.686,south,.105,4.922,.23);
      box(m.silver,x,2.645,south+.125,.049,4.513,.032);
    }
    for (const h of [.411,3.543,4.932]) box(m.frame,(a+b)/2,h,south,b-a,.143,.251);
    box(m.ash,(a+b)/2,1.351,south-.122,b-a,.052,.034);
  }
  for (const x of [-14.45,29.84]) {
    pane(m.clear,[x-1.528,south],[x+1.528,south],3.21,5.129);
    box(m.frame,x,3.217,south,3.09,.197,.288);
    box(m.blue,x,3.487,south-.109,1.358,.39,.2);
    k.print(localFace(x,south-.225,Math.PI),m.opal,'出口',[0,3.498,.005],.494,.191);
  }
  for (const [lo,hi] of [[-east,gate-4.788],[gate+4.788,east]]) {
    box(m.frame,(lo+hi)/2,5.083,south,hi-lo,.229,.287);
    box(m.warm,(lo+hi)/2,4.956,south+.119,hi-lo,.026,.057);
  }
}
