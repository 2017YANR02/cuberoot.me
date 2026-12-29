import * as THREE from 'three';
import { avenueTree } from './space-shanghai-avenue';
import { front, sides, type Plan } from './space-shanghai-block';
import { floor, ground, halfTurn, quarter, signs, type Studio, type Frame } from './space-shanghai-hang-seng-kit';

// Ground-floor envelope in the plan axes. Preserve the service lane at
// Z -23.3, parking at X 50, the round forecourt walk and arc of the bank.
const roof = floor(3);
const perimeter: Plan = [
  [-33.28,-26.9],[-11.1,-26.9],[-11.1,-22.34],[22.3,-22.34],[22.3,-16.99],
  [29.92,-16.99],[29.92,-11.15],[50,-11.15],[50,22.28],[43.14,22.28],
  [43.14,33.51],[12.85,33.51],[12.85,27.69],[8.47,27.69],[8.47,33.18],
  [-8.47,33.18],[-8.47,27.3],[-12.43,27.3],[-12.43,27.18],[-18.05,27.18],
  [-18.05,22.31],[-22.32,22.31],[-22.32,6.51],[-33.28,6.51],
];

function porthole(k:Studio, f:Frame, x:number, width:number) {
  const {m}=k;
  const y=7.63,r=1.678,segments=28;
  const outline = new THREE.Shape();
  outline.moveTo(-width/2,3.94);outline.lineTo(width/2,3.94);
  outline.lineTo(width/2,roof-.16);outline.lineTo(-width/2,roof-.16);outline.closePath();
  const hole=new THREE.Path();hole.absarc(0,y,r,0,2*halfTurn,true);outline.holes.push(hole);
  f.add(m.stone,new THREE.ExtrudeGeometry(outline,{depth:.48,bevelEnabled:false,curveSegments:segments/2}),x,0,-.48);
  // Match the opening's subdivision through the full wall depth. The rolled
  // lip steps back to the glazing bead, then flares out towards the hall.
  const rim=(mat:THREE.Material,profile:[number,number][])=>{
    const path=profile.map(([inset,z])=>new THREE.Vector2(r-inset,z));
    f.add(mat,new THREE.LatheGeometry(path,segments).rotateX(quarter),x,y,0);
  };
  rim(m.metal,[[-.024,0],[-.024,.026],[.002,.044],[.048,.044],[.078,.012],[.078,-.048]]);
  rim(m.frame,[[.078,-.048],[.078,-.161],[.106,-.181],[.106,-.273]]);
  rim(m.metal,[[.106,-.273],[.078,-.294],[.028,-.466],[0,-.48]]);
  const radius=r-.094;
  f.add(m.glass,new THREE.CircleGeometry(radius,segments),x,y,-.235);
  f.bar(m.metal,[x-radius,y,-.206],[x+radius,y,-.206],.073);
  f.bar(m.metal,[x,y-radius,-.206],[x,y+radius,-.206],.073);
  f.box(m.coping,x,roof-.058,0,width,.237,.338);
}

// The V in front of the entrance glazing seats in the curved soffit.
// Its folded steel edges and recessed web share a single mitred profile.
function canopyBrace(k:Studio, f:Frame, arch:(x:number)=>number) {
  const {m}=k;
  const profile=[
    [-.124,.139],[-.124,.322],[-.093,.357],[-.058,.357],[-.058,.316],
    [.058,.316],[.058,.357],[.093,.357],[.124,.322],[.124,.139],
  ];
  for(const s of signs) {
    for(let i=0;i<profile.length;i++){
      const [a,z]=profile[i], [b,d]=profile[(i+1)%profile.length];
      const l=s*3.598+a, r=s*3.598+b;
      f.quad(i===4?m.frame:m.metal,
        [s*.366+a,6.2,z],[s*.366+b,6.2,d],
        [r,arch(r)-.27,d],[l,arch(l)-.27,z]);
    }
  }
  // Hide the cut ends inside the junction plate at the first transom.
  const plate=new THREE.Shape();
  plate.moveTo(-.064,5.12);
  plate.lineTo(.064,5.12);
  plate.lineTo(.616,6.44);
  plate.lineTo(-.616,6.44);
  plate.closePath();
  f.add(m.metal,new THREE.ExtrudeGeometry(plate,{
    depth:.26,bevelThickness:.018,bevelSize:.018,bevelSegments:1,
  }),0,0,.116);
}

// The canopy has a shallow vaulted roof projecting ahead of the glass.
// Six individual door machines share a lintel, two open onto the foyer.
function portico(k: Studio) {
  const {m,root}=k;
  const f=root.sub(0,33.18);
  const spring=9.27, rise=2.543, arch=(x:number)=>15.87-rise*(x/spring)**2;
  const top=13.34;
  f.face(m.glass,-8.47,8.47,4.165,top,0);
  for(const s of signs) {
    const side=f.sub(s*8.47,0,-s*quarter);
    const l=s===1?-0.02:-5.88, r=s===1?5.49:.02;
    side.face(m.glass,l,r,ground,top,0);
    for(let i=0;i<=5;i++){
      const x=l+(r-l)*i/5;
      side.box(m.metal,x,top/2+.08,0,.118,top-.17,.143);
    }
    for(let j=0;j<=6;j++)side.box(m.metal,(l+r)/2,4.165+1.522*j,.014,r-l,.126,.218);
    const a=s>0?4.43:-8.47,b=s>0?8.47:-4.43;
    f.face(m.glass,a,b,ground,4.165,0);
    f.box(m.metal,6.45*s,2.18,0,.063,3.957,.094);
    for(const x of [5.546,6.54,7.508,8.47])f.box(m.metal,s*x,8.817,.01,.104,9.283,.216);
    for(const x of [2.673,5.37]) f.box(m.metal,x*s,(arch(x)+4.19)/2,.02,.083,arch(x)-4.19,.186);
    f.box(m.metal,6.368*s,2.14,-.126,.136,3.95,.31);
    k.shadow(s*5.228,31.618,.938,.938,ground);
  }
  canopyBrace(k,f,arch);
  f.box(m.metal,0,10,.02,.078,11.72,.153);
  for(let j=0;j<=6;j++) {
    const y=4.165+1.522*j;
    f.box(m.metal,0,y,.028,16.96,.111,.237);
    for(const s of signs)f.box(m.metal,s*6.916,y,.106,3.092,.156,.21);
  }
  // Trim the upper transom to the underside of the vault.
  const head=14.759;
  const halfSpan=spring*Math.sqrt((arch(0)-.28-(head-.051))/rise);
  f.box(m.metal,0,head,0,2*halfSpan,.102,.171);
  for(let i=0;i<24;i++) {
    const a=-spring+i*spring/12,b=a+spring/12,ya=arch(a),yb=arch(b);
    f.quad(m.slab,[a,ya,2.18],[b,yb,2.18],[b,yb,-9.45],[a,ya,-9.45]);
    f.quad(m.metal,[a,ya-.28,-9.45],[b,yb-.28,-9.45],[b,yb-.28,2.18],[a,ya-.28,2.18]);
    f.quad(m.coping,[a,ya-.28,2.18],[b,yb-.28,2.18],[b,yb,2.18],[a,ya,2.18]);
    f.bar(m.line,[a,ya-.241,2.204],[b,yb-.241,2.204],.056);
    const l=Math.max(a,-8.47),r=Math.min(b,8.47);
    if(r>l) {
      f.quad(m.glass,[l,top,0],[r,top,0],[r,arch(r)-.27,0],[l,arch(l)-.27,0]);
    }
    f.quad(m.plaster,[a,roof-.32,-9.38],[b,roof-.32,-9.38],[b,yb,-9.38],[a,ya,-9.38]);
    f.quad(m.reveal,[a,roof-.32,-9.45],[a,ya,-9.45],[b,yb,-9.45],[b,roof-.32,-9.45]);
    if(i%2===0) f.box(m.metal,a,ya-.316,-3.606,.122,.138,11.575);
  }
  for (const s of signs) {
    f.box(m.metal,s*8.47,13.504,-2.884,.17,.394,5.86);
    f.box(m.metal,s*9.254,arch(9.254)-.143,-3.63,.06,.292,11.609);
    f.box(m.reveal,s*8.443,12.792,-7.5,.106,1.543,3.91);
    f.box(m.metal,s*4.37,2.18,-.05,.203,3.938,.315);
  }
  f.box(m.metal,0,3.887,1.092,14.019,.65,2.774);
  f.box(m.frame,0,3.55,1.102,13.684,.063,2.63);
  f.box(m.metal,0,4.19,2.488,14.121,.072,.148);
  f.title(m.ink,'恒生银行大厦',-3.05,3.887,2.487,3.63,.471,.061);
  f.title(m.ink,'Hang Seng Bank Tower',1.87,3.887,2.486,5.74,.432,.061);
  for(let j=-4;j<=4;j++) {
    f.box(m.light,j*1.395,3.51,1.922,.176,.043,.174);
    f.box(m.metal,j*1.395+.674,3.509,1.105,.033,.044,2.609);
  }
  f.face(m.glass,-4.43,4.43,3.103,3.544,0);
  f.box(m.metal,0,2.981,.012,8.786,.375,.514);
  for(let i=0;i<5;i++)f.box(m.frame,0,2.844+i*.063,.278,8.775,.024,.033);
  for(let i=0;i<6;i++){
    const x=(i-2.5)*1.385;
    const open = i===2||i===3;
    f.box(m.metal,x,2.676,.03,1.376,.195,.309);
    f.box(m.ink,x,2.686,.209,.334,.149,.053);
    f.add(open?m.green:m.red,new THREE.CircleGeometry(.061,10),x,2.691,.242);
    for(const s of signs){
      if(open) {
        f.bar(m.white,[x,2.73,.245],[x+s*.034,2.698,.245],.011);
      }else {
        f.bar(m.white,[x+s*.03,2.721,.246],[x-s*.03,2.66,.246],.012);
      }
      if (open) continue;
      const u=x+s*.339;
      f.face(m.glass,u-.298,u+.298,ground+.046,2.56,.016);
      f.box(m.metal,u,ground+.085,0,.626,.105,.119);
      f.box(m.metal,x+s*.035,1.357,0,.063,2.29,.108);
      f.box(m.metal,x+s*.614,1.387,0,.07,2.336,.097);
      f.bar(m.metal,[x+s*.53,2.553,0],[x+s*.028,1.882,0],.093,4,.114);
      k.batch(m.metal).triangle(f.f(x+s*.045,1.916,.024),
        f.f(x+(s<0?-.045:.543),2.564,.024),f.f(x+(s<0?-.543:.045),2.564,.024));
      f.box(m.frame,x+s*.161,1.264,.068,.033,1.133,.066);
    }
  }
  for (let i=-3;i<=3;i++)if(i)f.box(m.metal,1.385*i,1.433,0,.098,2.462,.213);
  for (const s of signs) {
    f.face(m.glass,Math.min(s*4.15,s*4.44),Math.max(s*4.15,s*4.44),ground,2.79,.04);
    f.box(m.metal,s*2.075,1.399,-.286,.071,2.322,.087);
    f.face(m.glass,Math.min(s*1.554,s*2.61),Math.max(s*1.554,s*2.61),ground,2.524,-.207);
    f.drum(m.clay,5.228*s,6.874,-1.562,.469,13.353,.469,16);
  }
}

function streetWing(k:Studio) {
  const {m,root}=k;
  // Street-side oculi continue into the atrium walls. The lower retail
  // glass is offset behind the columns so the colonnade remains open.
  for(const [x,z,w] of [[-15.24,27.21,5.62],[-10.45,27.33,3.96],[10.66,27.72,4.38]]) {
    const f=root.sub(x,z);
    porthole(k,f,0,w);
    f.box(m.coping,0,3.866,0,w,.239,.473);
    f.face(m.glass,-w/2,w/2,ground,3.8,-.362);
    for(const u of [-1,0,1])f.box(m.metal,u*w/4,2,-.349,.071,3.612,.082);
    f.box(m.metal,0,3.117,-.337,w,.077,.133);
  }
  const f=root.sub(0,33.51);
  f.box(m.stone,28,4.107,-.125,30.34,.614,.577);
  f.box(m.stone,28,10.926,-.154,30.32,2.514,.615);
  f.box(m.coping,28,roof-.044,.088,30.51,.235,.821);
  for(let i=0;i<9;i++){
    const c=12.85+(i+.5)*30.29/9;
    for(const s of signs) {
      f.face(m.shop,c+.508*s-.468,c+.508*s+.468,4.399,9.702,-.274,i*2+4+s*.5,0,1,1);
      f.box(m.reveal,c+s*1.334,7.061,-.194,.674,5.334,.392);
    }
    f.box(m.metal,c,7.071,-.245,.083,5.302,.21);
    f.box(m.coping,c,4.453,.116,2.153,.114,.367);
  }
  // Phase the shader's pane joints and the metal pressure caps together
  // between surveyed piers. Keep the glass behind the open colonnade.
  const piers=[13.35,20.669,27.98,35.31,42.636];
  const left=12.862,right=43.141,glassZ=-1.12;
  f.quad(m.reveal,[left,3.8,glassZ],[right,3.8,glassZ],[right,3.8,-.4135],[left,3.8,-.4135]);
  for(const [i,u] of piers.entries()) {
    f.box(m.stone,u,1.986,-.616,.927,3.971,1.158);
    f.box(m.reveal,u,.337,-.616,1.045,.437,1.261);
    if(i===piers.length-1)continue;
    const v=piers[i+1], pitch=(v-u)/5;
    const a=i===0?left:u, b=i===piers.length-2?right:v;
    f.face(m.shop,a,b,ground,3.8,glassZ,23+5*i+(a-u)/pitch,1,(b-a)/pitch,1);
    for(let j=1;j<5;j++){
      const x=u+j*pitch;
      f.bar(m.frame,[x,ground,glassZ],[x,3.8,glassZ],.105,4,.139);
      f.bar(m.metal,[x,ground,glassZ+.082],[x,3.8,glassZ+.082],.066,4,.073);
    }
    f.bar(m.metal,[u,3.117,glassZ+.035],[v,3.117,glassZ+.035],.127,4,.079);
    f.bar(m.frame,[u,.263,glassZ+.038],[v,.263,glassZ+.038],.176,4,.152);
  }
  f.badge(18.1,13.435,-.39,1.12);
  f.title(m.ink,'恒生',22.069,13.44,-.438,4.886,2.013,.106);
  for(const x of [17.74,20.936,23.38]){
    f.bar(m.frame,[x,roof,-1.38],[x,13.989,-.587],.098);
    f.bar(m.frame,[x,roof,-.542],[x,14.022,-.545],.124);
  }
  f.box(m.frame,21.061,13.352,-.651,7.991,.18,.21);
}

function coolingPlant(k: Studio) {
  const {m,root}=k;
  // Two parallel cooling banks under the roof parapet, shaft housings,
  // a steel header on each line and paired satellite dishes.
  root.box(m.stone,26.36,13.39,2.58,6.716,2.633,31.452);
  root.box(m.coping,26.369,14.74,2.575,6.874,.154,31.657);
  for(let j=0;j<10;j++) {
    const z=-10.423+j*3.046;
    root.box(m.grille,29.746,13.531,z,.136,1.46,1.45);
    root.box(m.metal,26.343,14.845,z,6.687,.084,.123);
  }
  for(const x of [34.396,44.338]) {
    root.box(m.grille,x,12.57,5.35,4.783,1.053,29.342);
    root.bar(m.metal,[x-2.641,12.958,-9.382],[x-2.641,12.958,19.75],.234,8);
    for(let i=0;i<8;i++) {
      const z=-7.075+i*3.62;
      root.drum(m.metal,x,13.734,z,1.423,1.626,1.27,10);
      root.drum(m.frame,x,14.572,z,1.159,.076,1.167,10);
      root.drum(m.reveal,x,14.622,z,.216,.096,.211,8);
      for(let a=0;a<3;a++)root.bar(m.slab,[x,14.622,z],[x+1.095*Math.cos(a*2.094),14.622,z+1.095*Math.sin(a*2.094)],.104);
      root.bar(m.metal,[x-2.679,12.941,z],[x-1.224,13.771,z],.197,6);
    }
  }
  for (const [x,z,r] of [[17.14,26.14,1.085],[21.4,28.856,1.531],[26.34,27.828,1.475]]) {
    root.drum(m.frame,x,13.11,z,.582,1.97,.262,8);
    const shell=new THREE.LatheGeometry([[.03,-.412],[.572,-.287],[1,.01],[1.017,-.037],[.58,-.371],[.029,-.498]]
      .map(([a,b])=>new THREE.Vector2(r*a,r*b)),16).rotateZ(.461);
    root.add(m.coping,shell,x,14.379,z);
    root.bar(m.metal,[x+.091,14.119,z],[x-.657,15.41,z],.063);
  }
  for(let i=0;i<4;i++) {
    const x= -30.221 + (i%2)*4.25,z=-21.329+Math.floor(i/2)*6.23;
    root.box(m.grille,x,12.862,z,2.849,1.563,5.338);
    root.box(m.metal,x,13.694,z,2.996,.123,5.374);
  }
}

function exterior(k:Studio) {
  const {root,m,slab}=k;
  // The stepped plant court is a low building in its own right.
  // Keep its roof continuous over the hall but open over the vaulted bay.
  slab(m.slab,perimeter.map(([x,z])=>z===33.18?[x*1.009,27.773]:[x,z]),roof-.281,.281);
  const envelope=k.plan(perimeter);
  sides(envelope,(a,b,i,w)=>{
    if ((i>=10&&i<=18)||w<.19) return;
    const f=k.at(front(a,b));
    const step = i===19;
    const count=Math.max(1,Math.round(w/3.274)),pitch=w/count;
    f.box(m.stone,0,3.934,-.167,w,.642,.421);
    f.box(m.stone,0,10.826,-.172,w,2.681,.443);
    f.box(m.coping,0,roof+.037,-.05,w-.021,.247,.729);
    const parking=i===7||i===8||i===9;
    for(let j=0;j<count;j++) {
      const x=-w/2+(j+.5)*pitch;
      f.face(m.shop,x-.345*pitch,x+.345*pitch,4.233,9.54,-.278,j+i*5,1,2,1);
      f.box(m.metal,x,6.91,-.282,.072,5.374,.105);
      for(const s of signs)f.box(m.stone,x+s*.42*pitch,6.87,-.154,.162*pitch,5.36,.42);
      if (!parking && !step) {
        f.face(m.shop,x-pitch/2,x+pitch/2,ground,3.642,-.171,j*2,1,2,1);
        f.box(m.frame,x-pitch/2+.066,1.893,-.116,.132,3.6,.194);
      }
    }
    if(parking||step)f.box(m.stone,0,1.862,-.217,w,3.714,.408);
    if(i>=6&&i<10)f.box(m.stone,0,12.627,-.162,w,1.042,.329);
    if(i===7)for(let j=0;j<4;j++)f.box(m.grille,(j-1.5)*7.201,1.899,.041,5.525,2.572,.132);
  });
  const wall=root.sub(12.85,30.6,quarter);
  wall.box(m.stone,0,6.137,0,5.83,12.14,.29);
  root.box(m.plaster,0,12.288,26.069,17.01,.14,3.558);
  portico(k);
  streetWing(k);
  coolingPlant(k);
}

function forecourt(k:Studio){
  const {root,m,slab}=k;
  const y=ground;
  slab(m.paving,[[-9.25,33.18],[9.27,33.18],[9.27,47.95],[-9.25,47.42]],0,y);
  slab(m.paving,[[-36.235,11.01],[-22.298,6.51],[-22.298,22.3],[-18.05,22.3],[-18.05,27.18],
    [-12.43,27.18],[-12.43,27.3],[-8.47,27.3],[-8.47,33.18],[-9.25,33.18],[-9.25,46.81],
    [-25.08,43.15],[-36.235,31.194]],0,y-.022);
  // End the paving at the surveyed kerbs of the east service road.
  slab(m.paving,[[8.47,27.69],[12.85,27.69],[12.85,33.515],[33.297,33.515],
    [33.297,35.406],[19.88,35.219],[19.88,39.547],[33.297,39.716],[33.297,46.584],
    [9.27,46.584],[9.27,33.18],[8.47,33.18]],0,y-.026);
  // Radial compass in dark and pale stone, exactly on the entry axis.
  const center=40.28;
  for(let i=0;i<8;i++) {
    const a=i*quarter/2,b=a+quarter/4,r=(i%2)?2.17:3.467;
    const p=root.f(Math.sin(a)*r,y+.014,center+Math.cos(a)*r);
    const c=root.f(0,y+.014,center),u=root.f(Math.sin(b)*1.303,y+.014,center+Math.cos(b)*1.303);
    const v=root.f(Math.sin(a-quarter/4)*1.303,y+.014,center+Math.cos(a-quarter/4)*1.303);
    k.batch(m.inlay).triangle(c,p,u);
    k.batch(m.coping).triangle(c,v,p);
  }
  for(const s of signs) {
    root.box(m.inlay,s*6.314,y+.009,40.48,.071,.016,14.51);
    root.box(m.inlay,s*5.946,y+.009,40.48,.043,.016,14.51);
    root.box(m.inlay,s*6.244,y+.008,center,5.294,.013,.063);
    root.box(m.inlay,0,y+.008,center+s*5.227,.093,.013,3.479);
    for (const z of [34.9,40.18,45.768]) {
      root.box(m.inlay,6.314*s,.529,z,1.128,.681,1.106);
      root.drum(m.frame,6.314*s,.944,z,.647,.254,.732,10);
      for(let j=0;j<10;j++) {
        const t=j*2.4,r=.185+.394*(j%3)/3;
        const x=s*6.314+r*Math.sin(t),d=z+r*Math.cos(t);
        root.add(m.green,new THREE.IcosahedronGeometry(.26).scale(1,.77,1),x,1.071,d);
        root.add(j%3?m.red:m.white,new THREE.OctahedronGeometry(.118),x,1.252+.054*Math.sin(t),d);
      }
    }
    for(const z of [38.01,44.275]){
      root.box(m.reveal,s*8.347,.404,z,1.642,.41,6.112);
      root.box(m.green,s*8.347,.746,z,1.383,.457,5.863);
      // Use the same branch atlas as the neighbouring plane trees.
      for(let i=0;i<26;i++){
        const d=z+(i-12.5)*.219;
        for (let j=-2;j<=2;j++){
          const leaf=root.sub(s*8.347+j*.298,d+.057*Math.sin(j*2.461+i),i*2.42+j*.759);
          const h=1.183+.051*Math.cos(i*1.832+j);
          k.batch(m.foliage).quad(leaf.f(-.271,.534),leaf.f(-.271,h,.31),
            leaf.f(.271,h,.31),leaf.f(.271,.534),.002,.995,.445,.005);
        }
      }
    }
  }
  const post=root.sub(-8.328,40.857);
  post.box(m.metal,0,1.922,0,1.236,3.534,.54);
  post.box(m.white,0,2.3,.275,.767,2.288,.057);
  post.badge(0,3.057,.326,.284);
  [...'恒生银行'].forEach((c,i)=>post.title(m.ink,c,0,2.524-i*.344,.313,.33,.301,.027));
  const court=root.sub(-22.52,33.58);
  court.drum(m.reveal,0,.264,0,4.266,.159,4.181,36);
  court.drum(m.coping,0,.404,0,3.763,.143,3.741,36);
  court.drum(m.inlay,0,.525,0,3.365,.12,3.314,36);
  for (let i=0;i<19;i++) {
    const x=(i-9)*.314, depth=2*Math.sqrt(3.027**2-x**2);
    court.box(m.slab,x,.598,0,.176,.031,depth);
  }
  for (const r of [4.766,5.214,8.507,9.079]) {
    const a=new THREE.RingGeometry(r-.07,r+.07,36,1,halfTurn,.5*halfTurn);
    court.add(m.inlay,a.rotateX(-quarter),0,.196,0);
  }
  for(const [i,[x,z,h]] of [[-28.36,22.86,5.96],[-18,42.851,6.92],[17.53,41.358,6.311],[27.383,42.162,7.047]].entries()){
    root.drum(m.inlay,x,.277,z,1.452,.222,1.452,12);
    root.drum(m.green,x,.41,z,1.332,.133,1.241,12);
    avenueTree(k.g,[...root.f(x,.411,z),2.01,h-2.01,h*.33,h*.36,i*.937,2,4672+i],m.reveal,m.foliage);
  }
}

export function podium(k:Studio){
  exterior(k);
  forecourt(k);
}
