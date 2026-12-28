import * as THREE from 'three';
import { localFace, roundedPlan, type Face } from './space-shanghai-block';
import { orient, pair, seq, type Mat } from './space-shanghai-bund-hyatt-kit';
import type { Vec3 } from './space-state';
import { quarter, type Suite } from './space-shanghai-hyatt-sky-suite-craft';

// Continuous drape from one dropped side of the bed to the other. The
// little rucks at the turn-down die out before the opposite hem.
function linen(s: Suite, bed: Face) {
  const {m,g}=s;
  const p:number[]=[],uv:number[]=[],indices:number[]=[];
  const xs=[-1.087,-1.084,-1.075,-1.061,-1.039,-1.016,-.976,-.935,
    ...seq(25).map(i=>(i-12)*.072),.935,.976,1.016,1.039,1.061,1.075,1.084,1.087];
  const zs=[.601,.624,.666,.779,...seq(20).map(i=>.818+.063*i),
    2.078,2.135,2.185,2.227,2.252,2.267,2.275];
  const gully=(x:number)=>.019*Math.sin(x*14+.54)+.013*Math.sin(x*21);
  const point=(i:number,j:number)=>{
    const x=xs[i], z=zs[j], edge=Math.max(0,(Math.abs(x)-.908)/.179), toe=Math.max(0,(z-2.03)/.245);
    const fold=Math.max(0,.808-z), line=Math.sin(z*19+gully(x)*20)+.58*Math.sin(z*12);
    const fall=.374*Math.max(edge**5,toe**6)+.089*Math.min(edge**5,toe**6);
    const h=.701+.008*Math.cos(x*4-z*5)+.014*Math.sin(11*x+1.43*z)
      +.018*line*edge+.04*Math.cos(37*x+z*5)*Math.exp(-4*(z-.6))
      +.012*Math.cos(21*x-.365)*toe-fall-.42*fold;
    const u=x+.012*line*edge**3-.016*x*toe**3;
    const v=z+.52*fold*gully(x)+.008*Math.sin(x*25)*toe**2-.029*edge**2*toe**2;
    return bed(u,h,v);
  };
  for(const j of seq(zs.length))for(const i of seq(xs.length)) {
    const k=p.length/3;
    p.push(...point(i,j));uv.push(1,0);
    if(i>0&&j>0) {
      const n=k-xs.length;
      indices.push(n-1,k-1,k,n-1,k,n);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();g.add(geo,m.ivory);
  const hem=(a:Vec3,b:Vec3)=>g.beam(a,b,.009,m.ivory,.008,true);
  for(const i of [0,xs.length-1])for(const j of seq(zs.length-1))hem(point(i,j),point(i,j+1));
  for(const i of seq(xs.length-1))hem(point(i,zs.length-1),point(i+1,zs.length-1));
  s.soft(bed,0,.754,.842,2.103,.139,.347,.068,m.ivory,.041);
  s.soft(bed,0,.746,1.017,2.053,.081,.039,.017,m.ivory);
}

// A plump envelope with a sewn edge. Individual sections tilt around
// their own seam, keeping each pillow clear of the reading controls.
function pillow(s: Suite, at: Face, w:number,d:number,thickness:number,tilt:number,cover: Mat){
  const {g,m}=s, nx=24;
  const pos:number[]=[],ix:number[]=[],uv:number[]=[];
  const cos=Math.cos(tilt),sin=Math.sin(tilt);
  const rings=[[.68,-.98],[.875,-.78],[.975,-.391],[1,0],[.974,.428],[.854,.804],[.582,.991]];
  for(const [j,[r,h]] of rings.entries()) {
    const ring=roundedPlan(localFace(0,0,0),w*r/2,d*r/2,4.81,nx);
    const seam:Vec3[]=[];
    for(const i of seq(nx)) {
      const [x,z]=ring[i], crease=.009*Math.sin(7*i+z)*r**2;
      const y=h*thickness/2+crease+.006*Math.sin(x*14);
      const loc=at(x,y*cos-z*sin,z*cos+y*sin);
      seam.push(loc);pos.push(...loc);uv.push(1,0);
      if(j>0) {
        const a=j*nx+i,b=j*nx+(i+1)%nx;
        ix.push(a-nx,a,b-nx,b-nx,a,b);
      }
    }
    if(!h) {
      const line=new THREE.CatmullRomCurve3(seam.map(p=>new THREE.Vector3(...p)),true);
      g.add(new THREE.TubeGeometry(line,nx*2,.0036,5,true),m.ivory);
    }
  }
  for (const dir of pair){
    const t=dir<0?0:nx*(rings.length-1);
    const centre=pos.length/3, y=thickness*.532*dir;
    pos.push(...at(0,y*cos,y*sin)); uv.push(1,0);
    for(const i of seq(nx)) {
      const next=(i+1)%nx;
      ix.push(centre,t+(dir>0?next:i),t+(dir>0?i:next));
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(ix);geo.computeVertexNormals();g.add(geo,cover);
}

function alarm(s: Suite, at: Face) {
  const {box,soft,ink,screen,m}=s;
  soft(at,0,.061,0,.221,.121,.115,.026,ink);
  box(at,0,.065,.057,.193,.081,.012,screen);
  const strokes=['abcdef','abc','afgcd','bc'];
  for (const [i,code] of strokes.entries()){
    const x=(i-1.5)*.036+(i<2?-.006:.006);
    for(const [j,id] of ['a','g','d'].entries())
      if(code.includes(id))box(at,x,.086-.022*j,.064,.021,.003,.002,m.opal);
    for(const [j,id] of ['f','b','e','c'].entries())
      if(code.includes(id))box(at,x+(j%2?.012:-.012),j<2?.075:.053,.064,.003,.017,.002,m.opal);
  }
  for(const y of [.056,.074])box(at,0,y,.064,.004,.004,.003,m.opal);
}

function nightstand(s: Suite, bed: Face, sign: number) {
  const {m,box,drum,brass,shape,lamp,controls}=s;
  const x=sign*1.381, table=orient(bed,x,.492);
  shape(table,[[0,.239,.232],[.073,.24,.233],[.126,.276,.25],
    [.488,.276,.251],[.517,.279,.263]],m.wood,3.51,24);
  shape(table,[[.518,.286,.267],[.54,.298,.273]],brass,3.58);
  shape(table,[[.541,.297,.272],[.573,.296,.271]],m.marble,3.58);
  box(table,0,.391,.254,.318,.012,.013,brass);
  box(table,0,.438,.263,.092,.012,.026,brass);
  controls(orient(bed,x,.094,0,.858),4);
  const light=orient(table,sign*.091,-.086);
  drum(light,0,.587,0,.112,.027,m.bronze,.112,16);
  drum(light,0,.632,0,.063,.071,brass,.039,14);
  drum(light,0,.83,0,.018,.384,m.bronze);
  drum(light,0,1.061,0,.163,.333,m.opal,.142,32);
  for(const i of seq(18)){
    const l=orient(light,0,0,i*Math.PI/9);
    s.g.beam(l(.162,.9),l(.142,1.224),.004,s.silk);
  }
  for(const d of pair) {
    const r=d>0?.145:.166;
    drum(light,0,1.06+d*.166,0,r,.012,brass,r,32);
  }
  drum(light,0,1.252,0,.022,.044,brass);
  lamp(light(0,1.055,.175),.349);
  lamp(light(0,.92,-.149),.155);
  if(sign>0)alarm(s,orient(table,-.065,.132,-.063,.574));
  else {
    s.soft(table,.025,.604,.127,.217,.06,.118,.019,s.ink);
    box(table,.065,.64,.13,.085,.012,.083,m.wood);
    for(const i of seq(3))for(const j of seq(3))box(table,.046+.019*i,.648,.11+j*.02,.013,.006,.012,m.pale);
    s.soft(table,-.041,.655,.136,.044,.041,.149,.014,s.ink);
  }
}

// A broad scalloped lounge follows a shallow circular arc in plan. Loft
// the cushions and back across separate paths, with a narrower bronze toe.
function seat(s: Suite, at: Face, span: number, depth: number, cover: Mat, high: number, curve: number){
  const {quad,g,m}=s;
  type Profile=[x:number,y:number][];
  const r=(u:number,z:number,h:number)=>{
    const t=u*curve, radius=span/curve;
    return at((radius-z)*Math.sin(t),h,radius-(radius-z)*Math.cos(t));
  };
  const tube=(profile:Profile, mat:Mat, start:number,end:number, n:number, ridge=-1)=>{
    const p=(i:number,j:number):Vec3=>{
      const [z,y]=profile[j%profile.length];
      const t=i/n, u=start+(end-start)*t;
      const bulge=Math.sin(t*Math.PI);
      return r(u,z*depth*(.947+.053*bulge),y+.014*bulge);
    };
    for(const j of seq(profile.length))for(const i of seq(n)){
      quad(mat,p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j));
      if(j===ridge)g.beam(p(i,j),p(i+1,j),.012,m.ivory,.012,true);
    }
    for(const d of pair){
      const i=d>0?n:0;
      for(let k=1;k<profile.length-1;k+=2){
        const a=p(i,0),b=p(i,k),c=p(i,k+1),e=p(i,k+2);
        if(d>0)quad(mat,a,b,c,e);else quad(mat,a,e,c,b);
      }
    }
  };
  tube([[-.357,.008],[-.357,.166],[.33,.165],[.33,.008]],m.wood,-.454,.454,12);
  tube([[-.486,.153],[-.481,.323],[-.397,.369],[.414,.369],[.489,.316],[.494,.214],[.464,.152],[.386,.129]],cover,-.5,.5,16);
  const count=span>1.6?2:1;
  for(const i of seq(count)){
    const a=-.474+i*.948/count,b=a+.948/count;
    tube([[-.313,.328],[-.32,.415],[-.271,.456],[.37,.479],[.451,.46],[.485,.416],[.459,.363],[.375,.326]],
      cover,a+.006,b-.006,14,4);
  }
  tube([[-.496,.263],[-.538,high-.101],[-.502,high-.02],[-.425,high],
    [-.322,high-.026],[-.279,high-.096],[-.237,.436],[-.273,.312]],cover,-.504,.504,22,3);
}

// Two seating groups look through the same curve. The lower armless
// chaise sits off the central sightline to the Bund.
export function bedroom(s: Suite) {
  const { f,m,box,soft,brass,drum,shape,lamp,down }=s;
  const bed=orient(f,-.395,-.591);
  box(bed,0,.587,.049,3.289,1.135,.114,m.wood);
  soft(bed,0,.84,.108,2.137,1.062,.167,.083,m.wood);
  for (const d of pair) {
    soft(bed,d*.505,.887,.164,.994,.864,.092,.043,s.ink);
    box(bed,d*1.104,.765,.114,.017,1.062,.058,brass);
    nightstand(s,bed,d);
  }
  box(bed,0,1.39,.072,3.274,.049,.099,brass);
  box(bed,0,1.409,.113,3.248,.016,.021,m.opal);
  box(bed,0,.085,1.229,1.891,.169,2.054,m.wood);
  soft(bed,0,.23,1.205,2.013,.21,2.134,.071,s.ink);
  soft(bed,0,.452,1.197,2.009,.267,2.112,.075,m.ivory);
  linen(s,bed);
  for(const d of pair) {
    pillow(s,orient(bed,d*.493,.408,d*.018,.879),.967,.631,.207,-.812,m.ivory);
    pillow(s,orient(bed,d*.476,.584,-d*.031,.852),.894,.493,.211,-.492,m.ivory);
    lamp(bed(d*.799,1.568,.229),.228);
  }
  const art=orient(bed,0,.046,0,2.21);
  box(art,0,0,0,1.719,.889,.065,brass);
  box(art,0,0,.037,1.667,.839,.024,m.ivory);
  // Slender metal reeds and crescent leaves over the linen print.
  for(const i of seq(19)) {
    const x=(i-9)*.076, h=.236+.077*Math.cos(i*3.137)+.051*Math.sin(i*1.46);
    const stem=(j:number)=>art(x-.107*Math.sin(j*.26+.29*i),-.337+(h+.337)*j/5,.054+.001*i);
    for(const j of seq(5))s.g.beam(stem(j),stem(j+1),.0085,i%3===0?brass:m.bronze,.005);
    const leaf=stem(5);
    s.g.beam(leaf,[leaf[0]+.042,leaf[1]+.047,leaf[2]+.009],.032,i%2?m.rose:brass,.006);
  }
  const bench=orient(f,-.695,3.631,-3.072);
  seat(s,bench,1.558,.817,m.linen,.713,.851);
  pillow(s,orient(bench,.463,-.118,.286,.604),.481,.412,.181,-1.043,m.rose);
  const table=orient(f,-1.737,3.566);
  drum(table,0,.025,0,.196,.043,m.bronze,.193,22);
  drum(table,0,.278,0,.061,.511,brass,.038,18);
  shape(table,[[.524,.241,.241],[.543,.275,.275],[.565,.275,.275]],s.ink,2,28);
  s.vase(table,-.035,.012,.566,4);
  down(f,-1.395,.803);
  down(f,.573,.799);
  down(f,-.404,2.485);
}

function club(s:Suite,at:Face) {
  const {m,box,brass,g}=s;
  seat(s,at,.889,.811,m.rose,.774,1.73);
  for(const d of pair){
    const rest=orient(at,d*.35,.098,-d*.13);
    s.soft(rest,0,.511,0,.119,.274,.52,.058,m.rose,.041);
    box(rest,0,.341,.014,.029,.11,.297,m.wood);
    g.beam(rest(0,.549,-.206),rest(0,.631,.23),.019,brass,.019,true);
  }
}

export function lounge(s: Suite) {
  const {f,g,m,box,drum,shape,brass,down,ink,lamp}=s;
  const media=orient(f,1.384,.941,-quarter);
  box(media,0,1.54,0,1.627,3.116,.198,m.wood);
  s.wallPanels(orient(media,0,.107),1.622,4,3.066,m.oak);
  s.wallPanels(orient(media,0,-.105,Math.PI),1.612,3,3.066,m.oak);
  box(media,0,1.368,.174,1.461,.844,.068,ink);
  box(media,0,1.363,.211,1.399,.787,.013,s.screen);
  box(media,0,.961,.219,.118,.012,.012,brass);
  box(media,0,.49,.283,1.733,.078,.364,m.wood);
  box(media,0,.53,.284,1.729,.012,.363,brass);
  box(media,0,.449,.362,1.623,.014,.035,m.opal);
  for (const d of pair)lamp(media(d*.446,.329,.369),.08);
  for(const j of seq(3))box(media,-.481,.561+j*.038,.302,.361,.036,.21,j===1?m.oak:m.ivory);
  const chaise=orient(f,4.183,.902,quarter);
  seat(s,chaise,2.181,.936,m.linen,.813,.792);
  for(const d of pair) {
    const corner=orient(chaise,d*.939,.122,d*.277);
    s.soft(corner,0,.468,0,.229,.436,.753,.092,m.linen,.067);
    pillow(s,orient(chaise,d*.656,-.064,-d*.184,.621),.507,.492,.212,-.91,d<0?m.rose:m.ivory);
  }
  const coffee=orient(f,2.848,.918,-.088);
  shape(coffee,[[0,.277,.277],[.02,.301,.301],[.191,.243,.243],[.356,.131,.131]],m.bronze,2,24);
  drum(coffee,0,.37,0,.424,.041,brass,.427,36);
  drum(coffee,0,.401,0,.427,.031,ink,.427,36);
  const fruit=orient(coffee,.037,.028,0,.42);
  shape(fruit,[[0,.107,.107],[.03,.148,.148],[.079,.197,.197]],m.marble,2,24);
  for(const i of seq(6)){
    const t=i*1.047, u=.103*Math.cos(t),v=.103*Math.sin(t);
    s.oval(fruit,u,.119,v,.05,.059,.05,i%3?m.crimson:s.peach,1);
    g.beam(fruit(u,.159,v),fruit(u+.008,.188,v),.006,m.wood);
    if(i%2)s.oval(fruit,u+.024,.183,v,.022,.006,.012,m.leaf);
  }
  s.oval(fruit,0,.151,0,.052,.053,.052,s.peach,1);
  const remote=orient(coffee,-.22,-.142,-.397,.427);
  box(remote,0,0,0,.051,.018,.183,ink);
  for(const j of seq(5))box(remote,0,.01,.05-j*.024,.031,.007,.01,j?m.pale:m.crimson);
  const reading=orient(f,4.067,-1.907);
  drum(reading,0,.027,0,.159,.048,m.bronze,.164,24);
  drum(reading,0,.773,0,.019,1.483,brass);
  drum(reading,0,1.556,0,.216,.413,m.opal,.19,28);
  for(const y of [1.35,1.764])drum(reading,0,y,0,y>1.6?.196:.221,.013,brass,y>1.6?.196:.221,28);
  lamp(reading(0,1.56,.247),.381);
  const tea=orient(f,2.537,3.344,-.48);
  drum(tea,0,.027,0,.219,.05,ink,.21,20);
  drum(tea,0,.358,0,.067,.658,brass,.037,20);
  drum(tea,0,.669,0,.369,.035,m.bronze,.383,32);
  drum(tea,0,.708,0,.385,.044,m.marble,.385,32);
  for(const d of pair){
    club(s,orient(tea,d*.813,-.014,d*1.723));
    s.cup(tea,d*.215,-d*.026,.73,.193*d);
  }
  s.vase(tea,-.049,.159,.731,1);
  down(f,2.89,.986);
  down(f,2.536,2.417);
  down(f,3.333,-.718);
}
