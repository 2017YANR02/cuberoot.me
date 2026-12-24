import * as THREE from 'three';
import { localFace, onFace, type Face, type Point } from './space-shanghai-block';
import { arc, at, both, each, levels, north, pitch, rect, south, spring, stoop, type Studio } from './space-bund-red-hall-craft';
import { roundMould, windowWall } from './space-bund-red-hall-windows';

// Elliptical escutcheon with individually modelled leaves. The central
// cartouche on the river entrance and the side pavilion crests differ in
// scale and keep a shadow line between the relief and the brick.
function medallion(yard:Studio,f:Face,x:number,y:number,z:number,size:number) {
  const {m,ring,box,bead}=yard;
  const panel=at(f,x,z);
  ring(panel,0,y,.013,size*.187,size*.038,m.light,17,1.179);
  bead(panel,0,y,.011,size*.338,size*.413,size*.138,m.carve);
  for(const s of both) for(const k of each(5)) {
    const a=.527*(k-2),u=s*(.265+.163*Math.cos(a));
    const petal=new THREE.SphereGeometry(1,6,4).scale(size*.114,size*.043,size*.047)
      .rotateZ(s*a*.719).translate(size*u,y+size*.267*Math.sin(a),.047);
    onFace(yard.g,panel,petal,m.light);
  }
  box(panel,0,y-size*.24,.047,size*.331,size*.061,size*.075,m.light);
}

function balustrade(yard:Studio,f:Face,x:number,y:number,z:number,w:number,stone:boolean) {
  const {m,g,box}=yard;
  if(stone) {
    box(f,x,y+.091,z,w,.181,.299,m.carve);
    box(f,x,y+.772,z,w,.143,.286,m.carve);
    box(f,x,y+.864,z,w+.027,.052,.326,m.light);
    const n=Math.floor(w/.219);
    const profile=[[.094,.168],[.094,.226],[.066,.25],[.051,.362],[.072,.447],
      [.079,.537],[.049,.628],[.083,.678],[.086,.709]].map(([r,h])=>new THREE.Vector2(r,h));
    for(let i=0;i<n;i++) {
      const dx=w*((i+.5)/n-.5);
      g.add(new THREE.LatheGeometry(profile,6),m.light,f(x+dx,y,z));
    }
    return;
  }
  const n=Math.floor(w/.156);
  for(const level of [.093,.726,.947])box(f,x,y+level,z,w,.044,.052,m.rail);
  box(f,x,y+.985,z,w+.014,.038,.073,m.frame);
  for(let i=0;i<n;i++){
    const dx=w*((i+.5)/n-.5);
    box(f,x+dx,y+.514,z,.025,.857,.026,m.rail);
    if(i%3===1)box(f,x+dx,y+.79,z,.049,.078,.049,m.brass);
  }
}

function ionic(yard:Studio,f:Face,x:number,y:number,z:number,w:number) {
  const {m,box,ring,bead}=yard;
  for(const [dy,h,width,d,mat] of [
    [-.282,.039,.84,.209,m.ochre],[-.216,.078,.93,.255,m.carve],
    [-.094,.169,.91,.222,m.light],[.076,.131,1.064,.269,m.carve],
    [.171,.066,1.136,.314,m.light],[.243,.077,1.193,.338,m.carve],
  ] as const)box(f,x,y+dy*w,z+d*w*.5,w*width,h*w,d*w,mat);
  for(const s of both) {
    const u=x+s*.368*w;
    ring(f,u,y-.041*w,z+.277*w,.143*w,.035*w,m.light,13);
    ring(f,u,y-.041*w,z+.287*w,.077*w,.023*w,m.carve,10);
    bead(f,u,y-.038*w,z+.296*w,.088*w,.087*w,.063*w,m.light);
  }
  for(const j of [-1,0,1])bead(f,x+j*.111*w,y-.066*w,z+.221*w,.098*w,.163*w,.119*w,m.carve,6);
}

// The projecting central three bays sit forward of the outer two on
// either side. Piers, balcony floors and timber doors are independent
// so that the inner wall is visible behind the complete arcade.
function gallery(yard:Studio) {
  const {m,box,rod,arch,skin,ring}=yard;
  const back=localFace(0,7.92,0);
  const doors=each(3).flatMap(k=>each(7).map(j=>{
    const entry=k===0&&j===3;
    return {
      x:(j-3)*pitch, bottom:levels[k]+.007, top:spring[k]+(entry?.335:.191),
      w:entry?2.521:1.63,rise:entry?.434:.249,kind:entry?'portal' as const:'hall' as const,
      paint:m.window[(j+k)%3===0?2:(k+j)%2],
    };
  }));
  windowWall(yard,back,rect(0,5.514,19.41,23.12),doors,m.depth,-.426);
  for(const k of each(3)) {
    const y=levels[k],line=spring[k],head=levels[k+1];
    const t=k===0?.291:.273;
    box(south,0,y-t/2,-2.319,23.104,t,4.265,k?m.ochre:m.paving);
    box(south,0,head-.278,-2.133,23.051,.062,3.911,m.carve);
    for(let i=-3;i<=3;i++){
      const centre=Math.abs(i)<2;
      const x=i*pitch,z=centre?0:-.623;
      const rise=k===0?.352:k===1?.873:.913;
      const rx=(pitch-(k===0?.982:centre?.806:.726))/2;
      const f=at(south,x,z);
      const outline:Point[]=[[-pitch/2,line],...arc(0,line,rx,rise),[pitch/2,line],[pitch/2,head],[-pitch/2,head]];
      const front=centre&&k===0?m.carve:m.brick;
      skin(f,outline,-.521,0,front);
      arch(f,0,line,-.086,rx,rise,.122,.141,centre&&k===0?m.light:m.red);
      roundMould(yard,f,0,line,.056,rx+.119,rise+.119,.033,centre&&k===0?m.carve:m.depth);
      const lock=line+rise;
      skin(f,[[-.096,lock-.039],[.096,lock-.039],[.167,lock+.247],[-.167,lock+.247]],
        .003,.159,centre?m.light:m.carve);
      box(f,0,lock+.223,.099,.384,.044,.161,m.carve);
      for(const s of both) {
        const u=s*(rx+.119);
        box(f,u,line-.052,.009,.258,.114,.186,m.carve);
        box(f,u,line+.018,.029,.331,.037,.194,m.light);
      }
      if(i!==0||k!==0) {
        if(k!==0||!centre)balustrade(yard,f,0,y,-.168,2*rx+.061,k===1);
      }
      if(i%2===0) {
        // Fixed downlight with a recessed black trim, just behind the arch.
        box(f,0,head-.327,-1.227,.267,.057,.251,m.rail);
        box(f,0,head-.369,-1.227,.163,.042,.151,m.gold);
      }
      if(k===0) {
        const s=centre?1:-1;
        box(f,s*.837,9.838,.062,.271,.202,.081,m.ochre);
        box(f,s*.837,9.81,.124,.126,.077,.046,m.light);
      }
    }
    for(const j of each(8)) {
      const x=(j-3.5)*pitch;
      const central=Math.abs(x)<5;
      const z=central?0:-.623;
      const corner=j===0||j===7;
      const w=k===0?.982:central?.806:.726;
      const depth=central&&Math.abs(x)>4?1.176:.572;
      const f=at(south,x,z);
      box(f,0,(line+y)/2,-depth*.5,w,line-y,depth,central&&k===0?m.carve:m.brick);
      if(!k) {
        box(f,0,y+.217,-depth*.5,w+.152,.558,depth+.298,central?m.ochre:m.red);
        box(f,0,y+.544,.025,w+.168,.107,.242,central?m.light:m.ochre);
        for(let i=0;i<7;i++){
          const h=(line-y-.661)/7;
          box(f,0,y+.611+h*(i+.5),.039,w+.022,h-.013,.105,central?m.carve:m.red);
        }
        if(central){
          box(f,0,8.606,.092,.429,.587,.099,m.ochre);
          box(f,0,8.686,.167,.327,.421,.131,m.carve);
          for(const side of both)ring(f,side*.145,8.643,.234,.064,.019,m.light,9);
        }
      } else if(!central) {
        box(f,0,y+.301,.022,w+.089,.603,.177,m.red);
        box(f,0,y+.656,.036,w+.141,.107,.221,m.carve);
        if(!corner)box(f,0,(line+y+.731)/2,.051,w*.75,line-y-.732,.102,m.red);
      }
    }
    for(const j of each(6)){
      const u=(j-2.5)*pitch;
      box(south,u,head-.341,-2.613,.206,.188,2.961,m.ochre);
    }
  }

  for(const j of [-1.5,-.5,.5,1.5]) {
    const x=j*pitch;
    const f=at(south,x);
    box(f,0,14.457,.063,.732,8.311,.236,m.carve);
    for(const side of both)box(f,.306*side,14.562,.179,.073,7.747,.054,m.light);
    // Two storeys of stone pilaster, with shallow carved vertical strips.
    for(const u of [-.179,-.06,.06,.179])box(f,u,14.702,.181,.033,7.343,.042,m.ochre);
    for(const [h,w,d,t,mat] of [
      [10.41,.967,.392,.177,m.ochre],[10.599,.882,.383,.226,m.carve],
      [10.767,.959,.436,.116,m.light],[10.903,.785,.321,.127,m.carve],
      [18.423,.824,.276,.08,m.light],
    ] as const)box(f,0,h,d*.457,w,t,d,mat);
    ionic(yard,f,0,18.736,.057,.854);
  }

  for(const j of [-1,0,1]) {
    box(south,pitch*j,10.331,.061,2.788,.28,.226,m.carve);
    box(south,pitch*j,10.523,.114,2.786,.104,.332,m.light);
  }
  // A triangular porch with an inset pediment, carved scrolls and a
  // central shield, set proud of the gallery's first stone stringcourse.
  skin(south,[[-1.723,9.994],[0,10.928],[1.723,9.994]],.071,.591,m.carve);
  skin(south,[[-1.231,10.103],[0,10.777],[1.231,10.103]],.587,.617,m.ochre);
  box(south,0,9.997,.398,3.589,.111,.596,m.ochre);
  box(south,0,10.088,.409,3.504,.076,.604,m.light);
  for(const s of both) {
    for(const [dy,w,d,mat] of [[.004,.193,.339,m.carve],[.112,.087,.364,m.light]] as const)
      rod(south,[0,10.961+dy,.569],[s*1.821,9.982+dy,.569],w,mat,d);
    ring(south,s*.594,10.227,.713,.133,.031,m.light,12);
    box(south,s*1.609,9.624,.296,.531,.485,.519,m.carve);
    ionic(yard,south,s*1.605,9.72,.433,.61);
  }
  medallion(yard,south,0,10.393,.766,1.04);
}

function pavilion(yard:Studio,s:number) {
  const {m,box,skin,arch,rod}=yard;
  const f=at(south,s*15.079,-.166);
  const w=7.641;
  const holes=both.map(j=>({x:1.13*j,bottom:6.514,top:9.11,w:1.358,rise:.217,kind:'keystone' as const}));
  const high=[11.373,15.901].flatMap((y,k)=>[-1,0,1].map(j=>({
    x:.891*j,bottom:y,top:y+(k===0?2.777:2.154),w:j===0?1.026:.596,kind:'framed' as const,paint:m.window[k?1:3],
  })));
  windowWall(yard,f,rect(0,5.346,19.616,w),[...holes,...high],m.brick);
  for(const sign of both) {
    const x=sign*2.981;
    box(f,x,14.849,.069,.836,8.777,.227,m.red);
    for(const u of [-.226,0,.226])box(f,x+u,14.499,.183,.058,7.507,.039,m.depth);
    box(f,x,11.005,.146,.967,.877,.293,m.red);
    ionic(yard,f,x,18.363,.187,1.015);
    for(const j of each(10))box(f,x,5.585+j*.464,.06,.809,.427,.184,m.red);
    for(const y of [11.292,14.307,15.643,18.147])
      box(f,sign*1.384,y-.169,.149,.301,.364,.234,m.carve);
  }
  for(const [y,h,d,mat] of [
    [10.993,.128,.308,m.carve],[11.27,.123,.363,m.light],[14.234,.124,.234,m.light],
    [14.838,.703,.174,m.carve],[15.417,.143,.309,m.light],[15.771,.091,.251,m.ochre],
    [18.283,.221,.249,m.light],[18.531,.125,.301,m.ochre],[18.632,.062,.316,m.light],
  ] as const)box(f,0,y,d/2,3.526,h,d,mat);
  for(const j of each(11)){
    const x=(j-5)*.277;
    for(const sign of both) {
      const p=sign*.149;
      rod(f,[x-.149,14.833+p,.211],[x+.149,14.833-p,.211],.044,m.light,.069);
    }
  }
  for(const x of [-1.115,-.817,.817,1.115])box(f,x,14.622,.183,.066,.468,.141,m.ochre);
  // Segmental pediment over a recessed cartouche, flanked by low returns.
  const base=20.073;
  box(f,0,19.437,.189,3.526,1.417,.469,m.red);
  box(f,0,19.448,.451,2.451,.907,.089,m.carve);
  medallion(yard,f,0,19.468,.506,1.831);
  skin(f,[...arc(0,base,2.1,.831),[2.1,base-.169],[-2.1,base-.169]],.122,.486,m.red);
  arch(f,0,base,.292,2.06,.799,.178,.331,m.carve);
  arch(f,0,base,.384,2.238,.977,.088,.336,m.light);
  roundMould(yard,f,0,base,.608,2.227,.966,.052,m.ochre);
  for(const side of both){
    box(f,side*2.467,base+.155,.218,1.224,.394,.271,m.ochre);
    box(f,side*2.467,base+.388,.196,1.307,.083,.439,m.light);
  }
}

export function redArcade(yard:Studio) {
  const {m,box,skin,rod}=yard;
  gallery(yard);
  for(const s of both) {
    pavilion(yard,s);
    // The core sits beyond the reveals on both sides. Keep the full
    // depth of these returns visible from the arcade, including its ends.
    const end=localFace(s*11.246,9.681,s*Math.PI/2);
    const returns=each(3).map(k=>({
      x:-.126*s,bottom:levels[k]+.009,top:spring[k]+.19,w:1.439,rise:.31,
      kind:'hall' as const,paint:m.window[k===1?1:2],
    }));
    windowWall(yard,end,rect(0,5.563,19.591,3.843),returns,m.brick,-.281);
    for(const [k,door] of returns.entries()){
      const line=door.top-door.rise;
      const y=levels[k];
      yard.arch(end,door.x,line,-.019,.721,door.rise,.117,.147,m.red);
      box(end,door.x,door.top+.092,.146,.202,.211,.114,m.carve);
      for(const t of both) {
        box(end,door.x+t*.797,(line+y)/2,.046,.149,line-y,.169,m.red);
        box(end,door.x+t*.797,line-.051,.076,.205,.102,.177,m.carve);
        box(end,door.x+t*.118,y+1.204,-.116,.044,.411,.043,m.brass);
        for(const dy of [1.029,1.369])box(end,door.x+t*.118,y+dy,-.169,.047,.052,.108,m.gutter);
      }
      box(end,0,y+.11,.112,3.814,.206,.137,m.ochre);
      box(end,door.x,y+.07,.128,1.471,.151,.112,m.trim);
    }
    for(const k of each(2)){
      const x=s*(1.631+3.261*(k+1));
      box(south,x,14.684,-.621,3.294,.254,.582,m.red);
    }
    for(const i of [1,2]) {
      const x=s*(5.893+i*2.777);
      box(south,x,10.361,-.668,2.917,.347,.407,m.red);
    }
  }
  // North courtyard, including two slightly projecting end pavilions.
  const rear=each(3).flatMap(k=>each(11).map(i=>{
    const centre=i===5;
    const y=levels[k]+(centre&&k===0?.015:.681);
    return {
      x:(i-5)*3.124,bottom:y,top:spring[k]+(k===1?.67:.185),
      w:centre?1.889:1.313,rise:k===1?.49:.221,
      kind:centre&&k===0?'door' as const:k===2?'shutter' as const:'keystone' as const,
    };
  }));
  windowWall(yard,north,rect(0,5.337,19.816,37.796),rear,m.brick);
  for(const s of both){
    for(const u of [10.764,14.341,18.434])box(north,s*u,12.247,.079,.354,13.732,.164,m.red);
    const u=s*12.496;
    box(north,u,19.861,.065,3.831,.117,.256,m.light);
    skin(north,[[u-1.911,19.97],[u,20.859],[u+1.911,19.97]],.009,.169,m.red);
    rod(north,[u,20.859,.149],[u+s*1.971,19.94,.149],.116,m.carve,.199);
    rod(north,[u,20.859,.149],[u-s*1.971,19.94,.149],.116,m.carve,.199);
  }
  box(north,0,stoop-.122,.339,2.591,.256,.825,m.carve);
  box(north,0,9.693,.166,2.823,.216,.497,m.light);
  medallion(yard,north,0,9.813,.412,.922);
}
