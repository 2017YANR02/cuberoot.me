import * as THREE from 'three';
import { ribbon, type Face, type Plan } from './space-shanghai-block';
import { both, shift, span, type NewsKit } from './space-bund-news-kit';

type Material = THREE.Material;
type Section = [x: number, y: number, z: number, width: number, depth: number];

// Horizontal elliptical sections describe both the load-bearing scrolls and
// the taper of the torso. The changing centre gives each figure its own lean.
function carved(k: NewsKit, f: Face, shape: Section[], m: Material, n = 9) {
  const xyz: number[] = [], uv: number[] = [], faces: number[] = [];
  shape.forEach(([x,y,z,a,b],j)=>{
    for (let i=0;i<n;i++) {
      const t=2*Math.PI*i/n;
      xyz.push(x+a*Math.sin(t),y,z+b*Math.cos(t));
      uv.push(i/n,j/(shape.length-1));
      if (!j) continue;
      const p=j*n+i,q=j*n+(i+1)%n;
      faces.push(p-n,q-n,p,p,q-n,q);
    }
  });
  for(let i=1;i<n-1;i++){
    const top=(shape.length-1)*n;
    faces.push(0,i+1,i,top,top+i,top+i+1);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  k.place(f,geo,m);
}

// A continuous tapered limb for each section of the arm. Rings perpendicular
// to the centreline preserve the profile as the hand turns back under the beam.
function arm(k: NewsKit, f: Face, path: [number,number,number,number][], m: Material, n=6) {
  const xyz: number[] = [], uv: number[] = [], faces: number[] = [];
  const centres=path.map(([x,y,z])=>new THREE.Vector3(x,y,z));
  let ref=new THREE.Vector3(0,0,1);
  path.forEach(([, , ,radius],j)=>{
    const axis=centres[Math.min(j+1,path.length-1)].clone().sub(centres[Math.max(0,j-1)]).normalize();
    const a=axis.clone().cross(ref).normalize();
    const b=axis.clone().cross(a);
    ref=b.clone().negate();
    for(let i=0;i<n;i++){
      const t=2*Math.PI*i/n;
      const p=centres[j].clone().addScaledVector(a,radius*Math.cos(t)).addScaledVector(b,radius*Math.sin(t));
      xyz.push(...p.toArray());uv.push(i/n,j/path.length);
      if(!j) continue;
      const u=j*n+i,v=j*n+(i+1)%n;
      faces.push(u-n,v-n,u,u,v-n,v);
    }
  });
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(faces);geo.computeVertexNormals();
  k.place(f,geo,m);
}

function scroll(k:NewsKit, f:Face) {
  const {m,box,rod,oval,place}=k;
  // Side silhouette of the classical S-shaped console. A large spiral at
  // the hip reverses into a roll and palm at the lower end of the term.
  box(f,0,26.432,.129,.649,2.728,.192,m.sandstone);
  box(f,0,26.367,.221,.529,2.444,.112,m.statue);
  for(const dir of both) {
    const profile:Plan=[[.096,25.266],[.213,25.272],[.381,25.459],[.395,25.635],[.428,25.967],
      [.693,26.524],[.813,26.953],[.786,27.233],[.612,27.395],[.258,27.408],[.084,27.237]];
    const outline=new THREE.Shape(profile.map(([d,y])=>new THREE.Vector2(-d,y)));
    const body=new THREE.ExtrudeGeometry(outline,{depth:.131,bevelEnabled:false});
    place(f,body.rotateY(Math.PI/2).translate(dir*.238-.065,0,0),m.statue);
    const spiral=(width:number)=>span(22).map(i=>{
      const angle=i*.456,r=.262-i*.011+width;
      return f(dir*.317,27.004+r*Math.sin(angle),.525+r*Math.cos(angle));
    });
    ribbon(k.g,spiral(.018*dir),spiral(-.018*dir),m.trim);
    const roll=new THREE.CylinderGeometry(.122,.115,.292,10).rotateZ(Math.PI/2);
    place(f,roll.translate(dir*.143,25.619,.398),m.trim);
    oval(f,dir*.225,25.62,.39,.061,.141,.149,m.trim,0,6,4);
    oval(f,dir*.061,25.39,.333,.094,.148,.076,m.trim,-dir*.477,6,3);
    for(const n of [1,2]){
      const x=.079*dir*n;
      rod(f,[0,25.736,.407],[x,25.81-n*.014,.417],.033,m.sandstone);
      rod(f,[x,25.81-n*.014,.417],[0,25.943-.034*n,.433],.034,m.sandstone);
    }
    rod(f,[dir*.147,25.71,.375],[dir*.223,26.66,.697],.037,m.sandstone);
  }
  box(f,0,25.129,.229,.422,.142,.196,m.trim);
  for(const i of span(4)) box(f,(i-1.5)*.092,25.026,.178,.066,.071,.124,m.statue);
  carved(k,f,[[0,25.256,.221,.129,.062],[0,25.465,.204,.204,.146],[0,25.641,.264,.209,.162],
    [0,25.794,.231,.164,.146],[0,26.343,.341,.211,.251],[0,26.921,.424,.267,.365],
    [0,27.246,.404,.294,.373],[0,27.398,.397,.288,.242]],m.statue,8);
  // Decreasing bead course runs against the inclined portion of the scroll.
  const spine=(x:number)=>span(35).map(i=>{
    const t=i/34;
    return f(x*(1+.67*t),25.879+1.23*t,.404+.481*t-.063*t*t-(i%2===0?.009:-.017));
  });
  ribbon(k.g,spine(-.042),spine(.042),m.trim);
  for(const s of both) {
    const border=(dx:number)=>span(5).map(i=>{
      const t=i/4;
      return f(s*(.042+.029*t+dx),25.879+1.23*t,.404+.481*t-.063*t*t);
    });
    ribbon(k.g,border(-s*.006),border(s*.012),m.sandstone);
  }
  oval(f,0,27.125,.762,.144,.118,.076,m.trim,.074,8,4);
  for(const s of both) rod(f,[s*.095,27.131,.786],[s*.278,27.254,.734],.057,m.trim);

}

export function atlant(k: NewsKit, f: Face, turn: number, lean: number) {
  const {m,box,oval}=k;
  const a=m.statue;
  scroll(k,f);
  const h=.041*lean;
  carved(k,f,[[0,27.128,.46,.261,.261],[0,27.278,.481,.326,.239],[h*.32,27.456,.486,.286,.225],
    [h*.51,27.574,.485,.271,.253],[h*.67,27.661,.493,.282,.251],[h*.79,27.755,.489,.336,.246],
    [h,27.83,.494,.362,.225],[h,27.94,.489,.393,.239],[h,28.064,.481,.403,.207],
    [h,28.151,.477,.364,.193],[h,28.219,.455,.173,.133],[h,28.351,.471,.137,.151]],a,12);
  for(const s of both) {
    oval(f,h+s*.158,28.026,.609,.201,.117,.124,a,-s*.17,8,4);
    oval(f,h+s*.071,27.777,.666,.105,.097,.081,a,-s*.094,7,3);
    oval(f,h+s*.076,27.686,.64,.117,.078,.113,a,s*.17,6,3);
    oval(f,h+s*.184,27.803,.574,.139,.122,.121,a,-s*.409,6,4);
    oval(f,s*.168,27.344,.641,.213,.091,.106,m.trim,.417*s,7,3);
    oval(f,s*.264,27.344,.555,.095,.138,.128,m.trim,-s*.153,6,3);
    const raised=s*turn>0;
    const e=raised ? .423 : .672;
    const elbow=raised ? 28.508 : 28.355;
    const end=s*(raised ? .318 : .248);
    const shoulder = h+s*.293;
    arm(k,f,[
      [shoulder,28.046,.476,.132],[.66*shoulder+.34*s*e,28.025+.34*(elbow-28.025),.525,.149],
      [.33*shoulder+.67*s*e,28.025+.67*(elbow-28.025),.579,.116],
      [s*e,elbow,.613,.082],
    ],a,7);
    oval(f,s*e,elbow,.613,.086,.089,.088,a,0,6,4);
    arm(k,f,[
      [s*e,elbow,.613,.082],[.685*s*e+.315*end,elbow+.36*(28.484-elbow),.516,.097],
      [.246*s*e+.754*end,elbow+.718*(28.484-elbow),.373,.077],[end,28.516,.306,.056],
    ],a,7);
    oval(f,end,28.558,.322,.096,.096,.119,a,turn*.453,6,3);
    box(f,end,28.701,.503,.22,.209,.356,m.sandstone);
  }
  oval(f,0,27.297,.702,.111,.102,.081,m.trim,turn*.21,6,3);
  const face=shift(f,h+turn*.031,.532);
  // The supporting heads face down, with paired curls running into the
  // temple, eye sockets beneath the brow and a tapered beard at the chin.
  carved(k,face,[[turn*.061,28.062,.134,.041,.046],[turn*.053,28.113,.11,.096,.084],
    [turn*.047,28.171,.116,.123,.096],[turn*.041,28.248,.08,.146,.118],
    [turn*.026,28.299,.071,.138,.121],[0,28.368,.053,.149,.141],
    [-turn*.047,28.449,.046,.131,.121],[-turn*.063,28.492,.028,.078,.066]],a,10);
  for(const s of both) {
    oval(face,.062*s+turn*.039,28.299-.018*s*turn,.164,.078,.027,.049,a,s*.134-turn*.23,6,3);
    oval(face,.063*s+turn*.039,28.217-.016*s*turn,.159,.069,.037,.038,a,-s*.358-turn*.177,6,3);
    oval(face,.044*s+turn*.045,28.166-.012*s*turn,.187,.059,.019,.031,a,-s*.43-turn*.212,6,3);
    for(const j of span(3)) oval(face,s*(.146-j*.034)-.019*turn,28.306+.074*j,.083+j*.026,
      .054,.078,.068,a,.271*turn,6,3);
  }
  oval(face,turn*.055,28.239,.198,.029,.062,.038,m.trim,-turn*.183,6,4);
  for(const i of [-1,0,1]) oval(face,i*.065-.042*turn,28.433+.026*(1-i*i),.127,.071,.072,.061,a,.294*turn,6,3);

}

type Gesture = [elbowX: number, elbowY: number, wristX: number, wristY: number];
type Pose = [x: number, y: number, height: number, lean: number, layer: number,
  left: Gesture, right: Gesture, pose?: 'bend' | 'sit' | 'walk' | 'child'];

// These tablets are barely a hand's breadth deep. Cross-sections of the
// drapery go back to the marble instead of closing behind it. The middle
// folds follow the displaced knee and shoulder, making the shadows turn.
function drapery(k: NewsKit, f: Face, sections: Section[], folds: number) {
  const xyz:number[]=[],uv:number[]=[],faces:number[]=[];
  const n=folds ? 14 : 9;
  sections.forEach(([x,y,z,w,h],j)=>{
    for(let i=0;i<=n;i++){
      const t=Math.PI*(i/n-.5);
      const crease=folds*Math.max(0,1.24-y*1.58)*Math.cos(t*10+j*.51);
      xyz.push(x+Math.sin(t)*w,y,z+Math.cos(t)*(h+crease)-.067*Math.pow(Math.sin(t),8));
      uv.push(i/n,j/(sections.length-1));
      if(i && j){
        const a=j*(n+1)+i;
        faces.push(a-n-2,a-n-1,a-1,a-1,a-n-1,a);
      }
    }
  });
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(faces);
  g.computeVertexNormals();
  k.place(f,g,k.m.marble);
}

function allegory(k: NewsKit, f: Face, pose: Pose) {
  const [u,v,h,lean,layer,left,right,gesture]=pose;
  const {oval,m}=k;
  const local: Face=(x,y,d=0)=>f(u+h*x,v+h*y,d+layer*.018);
  const d=m.marble;
  const bent=gesture==='bend', seated=gesture==='sit';
  const w=bent ? .202 : seated ? .149 : .103, knee=seated ? .188 : -.016*lean;
  const hip=seated ? .375 : .492, neck=bent ? .731 : .81;
  const shoulder=lean*.087;
  const chin=lean*(bent ? .126 : .113);
  const walk=gesture==='walk' || gesture==='child';
  if(bent || walk) {
    for(const s of both){
      const foot=bent ? (s===1 ? .311 : -.163) : s*.083-.053;
      const offset=bent ? s*.102 : s*.052;
      arm(k,local,[[s*.061,hip,.034,.064],[offset,.281,.044,.053],
        [foot,.059,.049,.032]],d,6);
      oval(local,foot-.02,.04,.057,.057,.023,.034,d,.201*s,5,3);
    }
  } else {
    drapery(k,local,[[knee*.36,.014,-.017,w*1.202,.079],[knee*.72,.061,-.021,w*1.117,.097],
      [knee,.256,-.016,w,.088],[0,hip-.018,-.011,w*.894,.072],
      [shoulder*.18,hip+.059,-.012,w*.862,.102]],.027);
    oval(local,knee*.41-.026,.031,.053,.083,.019,.029,d,.078,5,3);
  }
  if(seated){
    arm(k,local,[[.011,hip,.057,.088],[.151,.295,.077,.065],[.003,.076,.072,.047]],d,6);
    oval(local,.037,.043,.077,.092,.027,.033,d,-.229,5,3);
  }
  drapery(k,local,[
    [0,hip-.084,-.011,.093,.063],[0,hip,-.013,.112,.098],
    [shoulder*.44,hip+.084,-.011,.089,.088],[shoulder*.81,neck-.067,-.018,.119,.105],
    [shoulder,neck+.002,-.013,.104,.09],[chin,neck+.046,.009,.044,.065],
    [chin,neck+.089,.011,.031,.061]],0);
  const headY=neck+.099;
  oval(local,chin,headY-.052,.049,.036,.061,.036,d,-lean*.091,6,3);
  oval(local,chin,headY,.058,.064,.078,.051,d,-lean*.194,8,5);
  oval(local,chin-.009*lean,headY+.045,.053,.071,.051,.056,d,-lean*.218,7,4);
  oval(local,chin+.024*lean,headY-.008,.105,.012,.019,.014,d,-lean*.288,5,3);
  for(const s of both){
    const [ex,ey,hx,hy]=s<0 ? left : right;
    const sx=shoulder+s*.081, sy=neck-.019;
    arm(k,local,[[sx,sy,.041,.047],[(sx+ex)/2,(sy+ey)/2,.062,.038],[ex,ey,.076,.028]],d,6);
    oval(local,ex,ey,.076,.028,.03,.027,d,0,5,3);
    arm(k,local,[[ex,ey,.076,.027],[ex*.62+hx*.38,ey*.62+hy*.38,.087,.032],
      [hx,hy,.099,.021]],d,6);
    oval(local,hx,hy,.102,.034,.021,.019,d,Math.atan2(hy-ey,hx-ex),5,3);
  }
}

export function reliefPanels(k: NewsKit) {
  const {m,east,box,type,oval,shape}=k;
  const base=shift(east,0,-.896);
  const art: Pose[] = [
    [-1.191,.033,1.151,.25,0,[-.142,.591,-.12,.398],[.136,.706,.204,.573]],
    [-.732,.051,1.142,-.64,0,[-.131,.674,-.074,.441],[.126,.731,.097,.626]],
    [-.995,.028,1.156,-.29,1,[-.122,.672,-.201,.668],[.181,.691,.248,.811]],
    [-.706,.003,.837,2.082,3,[.069,.552,.276,.409],[.381,.627,.293,.736],'sit'],
    [-.104,.026,1.152,-.22,1,[-.239,.748,-.113,.701],[.121,.666,.015,.626]],
    [.39,.018,1.147,-.124,2,[-.184,.789,-.351,.826],[.094,.604,.231,.643],'walk'],
    [.902,.086,.608,-.32,0,[-.233,.772,-.157,.924],[.203,.808,.19,.977],'child'],
    [1.181,.01,1.176,.025,2,[-.145,.677,-.149,.847],[.168,.877,.037,.973],'walk'],
  ];
  const writing: Pose[] = [
    [-.536,.026,1.106,-.11,0,[-.133,.644,-.129,.418],[.083,.702,.114,.62]],
    [-.073,.036,1.137,.092,0,[-.135,.701,-.162,.434],[.127,.655,.181,.529]],
    [.127,.073,1.104,.094,0,[-.119,.641,-.097,.542],[.121,.65,.127,.483]],
    [.397,.054,1.12,-.441,1,[-.128,.615,-.158,.534],[.103,.674,.141,.563]],
    [-.366,.013,1.097,.987,2,[-.137,.748,-.018,.613],[.189,.713,.136,.629]],
    [.326,.01,.864,1.154,3,[-.086,.458,.137,.42],[.28,.628,.19,.47],'sit'],
  ];
  const printing: Pose[] = [
    [-.065,.31,.874,.56,0,[-.143,.674,-.061,.723],[.227,.761,.241,.644]],
    [.145,.056,1.151,.36,1,[-.123,.723,-.071,.683],[.143,.661,.149,.513]],
    [-.352,.051,.959,-2.268,2,[-.241,.482,-.229,.36],[-.098,.526,-.125,.342],'bend'],
    [.376,.026,1.148,-.052,2,[-.13,.706,-.209,.616],[.126,.673,.013,.573]],
    [.553,.031,.714,-1.392,3,[-.302,.675,-.436,.696],[.025,.666,-.249,.614],'child'],
  ];
  for (const [x,width,inscription,figures] of [
    [-2.861,1.41,'JOVRNALISM',writing],[0,2.844,'ART SCIENCE LITTERATVRE COMMERCE TRVTH',art],
    [2.861,1.41,'PRINTING',printing],
  ] as const) {
    const f=shift(base,x);
    box(f,0,5.513,0,width,1.503,.39,m.marble);
    box(f,0,4.878,.021,width,.212,.121,m.marble);
    box(f,0,4.988,.045,width,.019,.14,m.marble);
    type(f,inscription,0,4.886,.026,width*(x===0?.956:.806),.121,m.cove);
    figures.forEach(pose=>allegory(k,(u,y,z)=>f(u,4.973+y,z),pose));
  }
  // Globe and dial, wing, open book, shield and wheel of the printing press.
  oval(base,-.837,5.194,.042,.155,.143,.061,m.marble,0,8,4);
  oval(base,-.46,5.353,.141,.069,.074,.044,m.marble);
  oval(base,1.047,6.076,.124,.084,.083,.029,m.marble,.369);
  oval(base,-1.177,5.75,.112,.061,.058,.034,m.marble);
  shape(base,[[-.173,5.657],[.076,5.72],[.061,5.767],[-.18,5.701]],.037,.148,m.marble);
  shape(base,[[.397,5.837],[.627,5.935],[.731,5.968],[.721,5.903],[.674,5.888],
    [.697,5.854],[.576,5.716],[.503,5.644],[.423,5.681]],.049,.029,m.marble);
  shape(base,[[3.001,5.677],[3.173,5.631],[3.364,5.484],[3.274,5.459],[3.077,5.546],
    [2.991,5.582]],.059,.153,m.marble);
  shape(base,[[2.169,5.234],[2.261,5.289],[2.446,5.347],[2.646,5.361],[2.676,5.484],
    [2.491,5.477],[2.305,5.429],[2.169,5.371]],.049,.128,m.marble);
  shape(base,[[-2.645,5.244],[-2.429,5.297],[-2.314,5.397],[-2.327,5.419],
    [-2.446,5.348],[-2.68,5.321]],.044,.134,m.marble);
}
