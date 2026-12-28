import inscriptions from './space-shanghai-inscriptions.json';
import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { lettering, onFace, removeCollinearCaps, wordmark, type Face, type Point } from './space-shanghai-block';
import { offset, oval, recess, signs, trace, type Telegraph } from './space-bund-telegraph-kit';
import { segment } from './space-bund-telegraph-craft';

// The carved Thai name ธนาคารกรุงเทพ uses the bank's blocky, loopless
// lettering. Dimensions are taken from the frontal close-up by Can Pac Swire.
function thaiName(k: Telegraph, face: Face) {
  const cell=.0884, left=-2.094;
  const letter = (start:number,points:Point[],hole?:Point[]) => {
    const pts = (points:Point[]) => points.map(([x,y]) => new THREE.Vector2(left+cell*(start+x),5.398-cell*y));
    const shape=new THREE.Shape(pts(points));
    if (hole) shape.holes.push(new THREE.Path(pts(hole)));
    onFace(k.g,face,new THREE.ExtrudeGeometry(shape,{bevelEnabled:false,depth:.079}).translate(0,0,.724),k.m.brass);
  };
  const a:Point[]=[[0,0],[3,0],[3,4],[2,4],[2,1],[1,1],[.83,1.27],[0,1.27]];
  const r:Point[]=[[0,0],[3,0],[3,1],[1,1],[1,1.47],[3,1.47],[3,4],[.79,4],[.79,3.06],[2,3.06],[2,2.47],[0,2.47]];
  letter(0,[[0,0],[3.78,0],[3.78,.89],[1,.89],[1,1.412],[3.78,1.412],[3.78,4],[0,4],[0,2.647],[.96,2.647],[.96,3.005],[2.77,3.005],[2.77,2.36],[0,2.36]]);
  letter(4.281,[[0,0],[1.51,0],[1.51,3],[1.966,3],[1.966,1.332],[3.1,1.332],[3.1,0],[4.156,0],
    [4.156,1.332],[5.61,1.332],[5.61,4],[3.088,4],[3.088,2.344],[2.899,2.344],[2.899,4],[.514,4],[.514,.84],[0,.84]],
    [[4.109,2.303],[4.109,3.021],[4.611,3.021],[4.611,2.303]]);
  letter(10.034,a);
  letter(13.337,[[0,0],[3.89,0],[3.89,4],[2.881,4],[2.881,.913],[1,.913],[1,3],[1.37,3],[1.37,1.239],[2.713,1.239],[2.713,2.148],[2.326,2.148],[2.326,4],[0,4]]);
  letter(17.518,a);
  letter(20.952,r);
  letter(24.308,[[0,0],[3,0],[3,4],[2,4],[2,1],[1,1],[1,4],[0,4]]);
  letter(27.924,r);
  letter(28.807,[[0,4.235],[2.112,4.235],[2.112,6.129],[1.096,6.129],[1.096,5.132],[0,5.132]]);
  letter(31.571,[[.86,0],[3.026,0],[3.026,4],[0,4],[0,2.354],[1,2.354],[1,3],[2,3],[2,.931],[.86,.931]]);
  letter(35.11,[[0,0],[1,0],[1,3],[1.877,3],[1.877,4],[0,4]]);
  letter(37.13,[[0,0],[1.587,0],[1.587,3],[1.972,3],[1.972,0],[4.355,0],[4.355,4],[3.356,4],
    [3.356,.949],[2.962,.949],[2.962,4],[.57,4],[.57,.898],[0,.898]]);
  letter(41.83,[[0,0],[1.41,0],[1.41,2.993],[1.82,2.993],[1.82,0],[4.153,0],[4.153,3],[4.54,3],[4.54,0],[5.537,0],[5.537,4],
    [3.163,4],[3.163,.96],[2.797,.96],[2.797,4],[.393,4],[.393,.953],[0,.953]]);
}

// Short gold strokes on the warrant scroll, kept upright relative to the
// tangent at each Thai cluster. The two upper marks and the lower vowel
// share the advance of their base consonant.
function warrant(k:Telegraph,f:Face) {
  const strokes:Record<string,Point[][]>={
    'โ':[[[3.45,-3],[.94,-3.23],[.23,-2.31],[1.88,-1.92],[1.88,5.29],[3.02,5.29],[3.02,4.28],[1.88,4.28]]],
    'ด':[[[3.99,5.5],[3.99,.89],[3,0],[.93,0],[0,1.02],[.591,5.321],[.934,5.3],[2.578,2.685],[2.578,1.805],[1.607,1.805],[1.607,2.875],[2.404,2.875]]],
    'ย':[[[1.84,1.39],[1.84,.017],[.36,.017],[.36,1.625],[1.164,2.553],[2.259,2.553]],
      [[1.327,2.56],[.446,3.608],[.446,5.283],[3.931,5.283],[3.931,0]]],
    'ไ':[[[.132,-3.123],[1.191,-2.085],[1.731,-3.186],[2.276,-3.012],[2.276,5.221],[3.292,5.221],[3.292,4.212],[2.276,4.212]]],
    '้':[[[3.915,-2.968],[3.513,-1.703],[1.396,-1.278],[1.396,-2.664],[2.284,-2.664],[2.284,-1.606]]],
    'ร':[[[3.872,.408],[1.023,.045],[.374,.564],[.374,1.407],[2.926,1.851],[3.193,2.353],[3.193,5.262],[2.073,5.262],[2.073,4.238],[3.192,4.238]]],
    'ั':[[[2.045,-1.487],[2.045,-2.661],[1.023,-2.661],[1.023,-1.466],[2.947,-1.402],[3.915,-2.182]]],
    'บ':[[[1.173,1.182],[.144,1.182],[.144,.106],[1.177,.106],[1.177,5.251],[3.913,5.251],[3.913,0]]],
    'พ':[[[1.028,1.107],[.062,1.107],[.062,.114],[1.037,.114],[1.037,5.279],[2.455,.538],[4.126,5.266],[4.126,0]]],
    'ะ':[[[1.801,1.372],[1.801,.345],[.713,.345],[.713,1.427],[2.997,1.427],[3.841,.432]],
      [[1.801,4.821],[1.801,3.753],[.713,3.753],[.713,4.904],[2.997,4.904],[3.841,3.935]]],
    'ม':[[[1.15,1.044],[.131,1.044],[.131,.119],[1.191,.119],[1.191,5.234],[.105,5.234],[.105,4.173],[1.813,4.108],[3.903,5.226],[3.903,0]]],
    'า':[[[.259,1.212],[1.058,.177],[2.706,.017],[3.603,.922],[3.603,5.5]]],
    'ช':[[[1.817,1.544],[.586,1.544],[.586,.484],[1.712,.066],[2.211,.83],[1.458,2.674],[1.458,5.299],[3.744,5.299],[3.744,1.217],[2.761,.801],[3.961,-.195]]],
    'น':[[[1.176,1.188],[.111,1.188],[.111,.065],[1.18,.065],[1.18,5.247],[2.123,4.112],[3.888,3.717],[3.888,.031]],
      [[3.692,3.791],[3.708,5.313],[2.682,5.313],[2.682,4.131]]],
    'ุ':[[[3.801,7.733],[3.801,6.422],[2.797,6.422],[2.797,7.279],[3.709,7.279]]],
    'ญ':[[[.39,1.018],[1.428,.056],[2.802,.056],[3.293,.977],[3.293,5.185],[4.298,5.185],[4.298,0]],
      [[.323,1.103],[1.29,1.352],[1.29,5.158],[2.143,5.158],[2.143,4.11],[1.29,4.11]],
      [[2.357,6.469],[2.357,7.273],[3.886,7.273],[4.159,6.266]]],
    'ต':[[[4,5.448],[4,.812],[3.218,.104],[2.112,.552],[1.161,.115],[.13,.738],[.571,5.259],[.941,5.19],[2.588,2.67],[2.588,1.766],[1.636,1.766],[1.636,2.768],[2.381,2.768]]],
  };
  const script='โดยได้รับพระบรมราชานุญาต'.match(/.[้ัุ]?/gu)!;
  script.forEach((cluster,i)=>{
    const a=(i+.5)/script.length-.5;
    const u=.945*a*(1+.09*(1-4*a*a)), slope=2.098*u/1.023;
    const scale=.0092/Math.hypot(1,slope);
    for(const mark of cluster) for(const row of strokes[mark]) {
      k.strip(f,row.map(([x,y])=>{
        const h=(2.59-y)*scale,w=(x-2)*scale;
        return [1.023*u+w-h*slope,-.687+1.049*u*u+h+w*slope];
      }),.154,.0067,k.m.brass);
    }
  });
}

// The red and gold Garuda is carried clear of the bank sign on two stays.
// Feather fans, the blue waist, folded knees, raised hands and curved green
// warrant ribbon belong to this emblem, not to the diamond-shaped side marks.
function garuda(k: Telegraph, face: Face) {
  const {g,m,relief,strip} = k;
  const f:Face=(u,y,z=0)=>face(u,7.78+y,.767+z);
  const shape = (p:Point[],z:number,mat:THREE.Material,d=.041) => relief(f,p,z,d,mat);
  const yaw = -Math.atan2(f(1,0)[2]-f(0,0)[2],f(1,0)[0]-f(0,0)[0]);
  const jewel = (x:number,y:number,z:number,a:number,b:number,mat:THREE.Material) =>
    g.add(new THREE.SphereGeometry(1,8,5).scale(a,b,Math.min(.052,a*.77)).rotateY(yaw),mat,f(x,y,z));
  for(const s of signs) {
    g.beam(f(s*.744,-1.173,-.209),f(s*.334,-.061,-.014),.036,m.zinc);
    g.beam(f(s*.092,-1.125,-.119),f(s*.092,-.326,.122),.032,m.zinc);
    const half = (points:Point[]):Point[]=>points.map(([u,y])=>[s*u,y]);
    shape(half([[.083,.266],[.57,.49],[.936,.767],[.871,.524],[.62,.181],[.237,-.038],[.053,.004]]),-.051,m.bronze);
    for(let i=0;i<11;i++) {
      const t=i/10, dx=.145+.397*t, dy=.096+.341*t;
      const tipX=.236+.736*t+.112*Math.sin(Math.PI*t), tipY=-.013+.884*Math.pow(t,1.48);
      const feather:Point[]=[[dx-.036,dy+.028],[dx+.006,dy-.077],[tipX-.061,tipY-.019],[tipX-.012,tipY-.012],
        [tipX+.023,tipY+.025],[tipX+.022,tipY+.053],[tipX+.009,tipY+.067],[dx+.111,dy+.059]];
      shape(half(feather),-.025+.0048*i,m.bronze,.039);
      strip(f,half([[dx,dy-.039],[tipX-.022,tipY+.004],[tipX+.008,tipY+.041]]),.029+.0048*i,.017+.003*t,m.brass);
    }
    shape(half([[.126,.394],[.277,.416],[.519,.522],[.619,.676],[.556,.544],[.766,.622],[.576,.441],
      [.235,.291],[.122,.229]]),.073,m.enamel,.048);
    strip(f,half([[.19,.38],[.556,.516],[.625,.579]]),.133,.022,m.brass);
    jewel(s*.541,.508,.114,.031,.036,m.brass);
    jewel(s*.132,.357,.131,.081,.077,m.enamel);
    strip(f,half([[.537,.534],[.483,.62],[.438,.639]]),.114,.014,m.enamel);
    strip(f,half([[.542,.539],[.568,.597],[.562,.633]]),.112,.016,m.enamel);
    strip(f,half([[.232,.391],[.259,.31]]),.144,.021,m.brass);
    shape(half([[.054,-.036],[.353,-.021],[.427,-.082],[.382,-.183],[.114,-.306],[.044,-.23],[.279,-.121],[.125,-.139]]),.021,m.bronze,.066);
    jewel(s*.287,-.082,.041,.119,.068,m.bronze);
    strip(f,half([[.183,-.063],[.354,-.078],[.301,-.128],[.094,-.224]]),.098,.033,m.brass);
    strip(f,half([[.105,-.252],[.199,-.335],[.354,-.258],[.391,-.236]]),.118,.036,m.brass);
    strip(f,half([[.229,-.311],[.253,-.384],[.268,-.393]]),.119,.021,m.brass);
    strip(f,half([[.273,-.305],[.344,-.276],[.386,-.281]]),.119,.022,m.brass);
    strip(f,half([[.344,-.274],[.367,-.201],[.421,-.179]]),.121,.023,m.brass);
    shape(half([[.471,-.45],[.418,-.384],[.481,-.295],[.657,-.279],[.726,-.398],[.627,-.446],[.563,-.418]]),.039,m.tail);
    shape(half([[.009,-.229],[.157,-.225],[.208,-.436],[.143,-.53],[.118,-.514],[.054,-.571],[0,-.538]]),-.031,m.bronze);
    for(let i=0;i<4;i++) strip(f,half([[.019,-.313],[.028+.054*i,-.521+.017*i]]),.021,.017,m.brass);
    strip(f,half([[.44,-.354],[.538,-.293],[.666,-.282],[.711,-.382],[.593,-.426]]),.087,.023,m.brass);
    jewel(s*.561,-.371,.086,.023,.027,m.brass);
  }
  shape([[-.065,.483],[-.081,.411],[-.196,.39],[-.134,.19],[-.104,-.029],[.104,-.029],
    [.14,.19],[.196,.39],[.081,.411],[.065,.483]],.079,m.enamel,.084);
  jewel(0,.531,.169,.104,.114,m.enamel);
  for (const s of signs) {
    jewel(s*.043,.551,.215,.017,.013,m.iron);
    strip(f,[[s*.026,.566],[s*.074,.589],[s*.101,.583]],.226,.016,m.brass);
    strip(f,[[s*.099,.591],[s*.083,.538],[s*.103,.498]],.183,.021,m.brass);
    strip(f,[[s*.03,.621],[s*.088,.615],[s*.042,.677],[s*.014,.733]],.231,.02,m.brass);
    shape([[s*.012,-.46],[s*.066,-.34],[s*.102,-.423],[s*.079,-.523],[s*.009,-.551]],.057,m.bronze);
  }
  shape([[-.107,.585],[-.055,.66],[0,.877],[.055,.66],[.107,.585]],.163,m.brass,.052);
  for (let j=0;j<3;j++) {
    const w=.063-.016*j,y=.639+j*.052;
    strip(f,[[-w,y],[0,y+.013],[w,y]],.221,.018,m.brass);
  }
  strip(f,[[-.115,.592],[0,.633],[.115,.592]],.223,.022,m.brass);
  strip(f,[[-.144,.223],[0,.242],[.144,.223]],.173,.04,m.brass);
  strip(f,[[-.151,.408],[0,.351],[.151,.408]],.174,.027,m.brass);
  for (const s of signs) {
    strip(f,[[s*.014,.349],[s*.105,.329],[s*.154,.358]],.208,.013,m.brass);
    strip(f,[[s*.121,.111],[s*.047,.081],[0,.099]],.176,.011,m.brass);
  }
  shape([[-.031,.519],[0,.492],[.031,.519],[0,.548]],.216,m.brass);
  shape([[-.107,.047],[.107,.047],[.16,-.001],[.101,-.068],[-.101,-.068],[-.16,-.001]],.084,m.brass,.053);
  shape([[-.248,.003],[0,-.039],[.248,.003],[.083,-.118],[.118,-.375],[0,-.518],[-.118,-.375],[-.083,-.118]],.119,m.tail);
  strip(f,[[-.169,.007],[0,-.043],[.169,.007]],.172,.029,m.brass);
  strip(f,[[0,-.052],[0,-.458]],.173,.022,m.brass);
  for(const s of signs) for(let j=0;j<4;j++) {
    const y=-.091-.079*j;
    strip(f,[[0,y-.036],[s*.081,y+.022]],.172,.014,m.brass);
  }
  const arc=(dy:number)=>trace(16,t=>[(t-.5)*1.023,-.711+dy+1.049*Math.pow(t-.5,2)]);
  shape([...arc(.094),...arc(-.043).reverse()],.103,m.tail);
  for(const d of [-.043,.094]) strip(f,arc(d),.147,.018,m.brass);
  warrant(k,f);
  for(const s of signs) strip(f,[[s*.665,-.285],[s*.729,-.393]],.117,.037,m.enamel);
}

export function bronzeDoor(k: Telegraph,face: Face,w: number,top: number,main: boolean) {
  const {box,m,strip,plane,relief}=k;
  const z=-.374, h=top-.272;
  // At the main entrance the banking hall supplies the glazed overlight
  // and the two open leaves. Keep the original jambs, grille and threshold.
  if(!main) plane(face,0,top-h/2,z-.105,w,h,m.glass);
  const wave = (rise:number) => trace(18,t=>[w*(t-.5),3.197+rise+.089*Math.cos((t-.5)*Math.PI*2)]);
  relief(face,[...wave(.083),...wave(-.082).reverse()],z-.061,.088,m.iron);
  for(const s of signs) {
    box(face,s*(w/2-.061),top-h/2,z,.136,h,.211,m.iron);
    if(!main) {
      box(face,s*.052,1.762,z-.003,.096,2.993,.169,m.iron);
      box(face,s*.093,1.424,z+.151,.041,.572,.044,m.bronze);
      for(const y of [1.182,1.667]) box(face,s*.093,y,z+.113,.043,.044,.123,m.bronze);
    }
  }
  box(face,0,top-.069,z-.014,w,.151,.171,m.iron);
  if(!main) box(face,0,.361,z-.011,w,.183,.17,m.iron);
  // Three tiers per leaf and one curved overlight. These open castings
  // continue on the north door at the smaller opening width.
  const lotus = (x:number,y:number,width:number) => {
    const f=offset(face,x,z-.022);
    for (const s of signs) {
      const bloom:Point[] = [[0,-.015],[.084,.074],[.152,.221],[.179,.363],[.178,.519],[.147,.655],[.106,.719],
        [.052,.733],[.016,.705],[.014,.655],[.058,.547],[.038,.509],[0,.534]];
      strip(f,bloom.map(([u,v])=>[s*u*width/.761,y+v*.823]),.036,.021,m.iron);
      strip(f,[[0,y+.002],[s*width*.184,y+.014],[s*width*.127,y+.051],[0,y+.002]],.039,.015,m.iron);
      for (const a of [.071,.538]) strip(f,oval(s*width*.342,y+a,.061,.048,10),.033,.016,m.iron);
    }
  };
  for(const y of main?[3.392,4.03]:[.53,1.308,2.086,2.865,3.392,4.03]) box(face,0,y,z-.022,w-.103,.027,.041,m.iron);
  for(let i=-5;i<=5;i++) {
    const u=i*w*.0754;
    const lo=3.25+.089*Math.cos(u/w*Math.PI*2);
    box(face,u,(lo+4.244)/2,z-.029,.021,4.244-lo,.038,m.iron);
  }
  for (const y of [3.479,3.946]) box(face,0,y,z-.012,w-.114,.017,.031,m.iron);
  for(const s of signs) {
    lotus(s*w*.303,3.401,.583);
    if(main) continue;
    const u=s*w*.248;
    for (const y of [.591,1.37,2.149]) lotus(u,y,.833);
    for (const a of [-.298,-.193,0,.193,.298]) {
      const height = 2.773+.089*Math.cos((u+a)*Math.PI*2/w);
      box(face,u+a,.406+height/2,z-.032,.019,height,.031,m.iron);
    }
  }
  lotus(0,3.416,.599);
  if(!main) for (const y of [.576,1.202,1.357,1.98,2.137,2.762])
    box(face,0,y,z-.011,w-.115,.019,.026,m.iron);
  box(face,0,.197,.009,w+.176,.145,1.471,m.base);
  box(face,0,.261,.04,w+.152,.046,1.463,m.aged);
}

function sideMark(k: Telegraph,face: Face) {
  const {m,relief,g}=k;
  const f:Face=(u,v,z=0)=>face(u,v+3.211,.138+z);
  const ring=new THREE.Shape();
  ring.moveTo(0,.784).lineTo(-.381,.247).bezierCurveTo(-.789,-.301,-.318,-.481,0,-.771)
    .bezierCurveTo(.318,-.481,.789,-.301,.381,.247).closePath();
  const opening=new THREE.Path();
  opening.moveTo(0,.594).lineTo(-.334,.132).bezierCurveTo(-.582,-.244,-.21,-.414,0,-.616)
    .bezierCurveTo(.21,-.414,.582,-.244,.334,.132).closePath();
  ring.holes.push(opening);
  onFace(g,f,new THREE.ExtrudeGeometry(ring,{depth:.086,bevelEnabled:false,curveSegments:7}),m.brass);
  for(const s of signs) {
    const mirror=(p:Point[]):Point[]=>p.map(([x,y])=>[s*(x-.002),y]);
    relief(f,mirror([[-.382,.262],[0,-.214],[0,-.646],[-.101,-.46],[-.103,-.24],[-.421,.151]]),-.012,.107,m.bronze);
    k.strip(f,mirror([[-.387,.222],[-.05,-.236],[-.046,-.544]]),.101,.043,m.brass);
  }
  for(const y of [-.634,.648]) g.beam(f(0,y,-.173),f(0,y,.017),.041,m.bronze);
}

// Actual small plaque headers are surface inscriptions. Extrude only the
// channel letters above the entrance, where the metal returns are visible.
function inscription(k:Telegraph,f:Face,font:Font,text:string,x:number,y:number,z:number,w:number,h:number,deep=false) {
  const shapes=font.generateShapes(text,1);
  const geo=deep?new THREE.ExtrudeGeometry(shapes,{depth:.076,curveSegments:3,bevelEnabled:false}):new THREE.ShapeGeometry(shapes,h>.042?2:1);
  if(geo instanceof THREE.ExtrudeGeometry) removeCollinearCaps(geo);
  geo.center().computeBoundingBox();
  const size=geo.boundingBox!.getSize(new THREE.Vector3());
  geo.scale(w/size.x,h/size.y,1);
  if(geo instanceof THREE.ShapeGeometry && geo.index) {
    // At 22 mm cap height the ends of a curve can line up precisely with a
    // straight stroke. Cull sub-weld slivers in the plane before rotation.
    const p=geo.getAttribute('position'),tri=geo.index.array,keep:number[]=[];
    for(let j=0;j<tri.length;j+=3) {
      const a=tri[j],b=tri[j+1],c=tri[j+2];
      const u=p.getX(b)-p.getX(a),v=p.getY(b)-p.getY(a);
      const r=p.getX(c)-p.getX(a),s=p.getY(c)-p.getY(a);
      const longest=Math.max(Math.hypot(u,v),Math.hypot(r,s),Math.hypot(u-r,v-s));
      if(u*s-v*r>Math.max(1e-7,1e-5*longest)) keep.push(a,b,c);
    }
    geo.clearGroups();
    geo.setIndex(keep);
  }
  onFace(k.g,f,geo.translate(x,y,z),deep?k.m.brass:k.m.iron);
}

export function bankEntry(k: Telegraph,font: Font) {
  const {east,box,m,turning,relief,g,strip}=k;
  const f=offset(east,0,recess);
  for(const s of signs) {
    const u=s*1.614;
    box(f,u,.489,.311,.698,.529,.791,m.aged);
    turning(f,u,.659,.313,[[.346,0],[.337,.122],[.281,.167],[.237,3.787],[.283,3.822],[.319,3.898]],m.shaft,16);
    box(f,u,4.598,.307,.671,.135,.743,m.trim);
    for(const x of [3.927,6.53]) box(f,s*x,2.591,.013,.549,4.37,.177,m.wall);
    sideMark(k,offset(east,s*7.789));
    const c=offset(east,s*8.391);
    g.beam(c(0,3.735,.056),c(0,3.921,.354),.059,m.zinc);
    g.beam(c(-s*.141,3.85,.438),c(s*.126,4,.31),.137,m.trim,.153);
    g.beam(c(s*.114,3.993,.315),c(s*.161,4.019,.293),.116,m.iron,.127);
    // Paired plaques between the tall windows. The street number and road
    // inscription occupy the small upper plaque on the north side.
    const p=offset(f,3.927*s,.118);
    box(p,0,2.009,.017,.504,.543,.077,m.trim);
    if(s>0) {
      box(p,0,2.567,.016,.427,.365,.072,m.trim);
      lettering(g,p,font,'7',[0,2.603,.061],.163,.141,m.iron,.014);
      inscription(k,p,font,'中山东一路',0,2.469,.064,.316,.049);
      inscription(k,p,font,'优秀历史建筑',0,2.201,.067,.356,.046);
      inscription(k,p,font,'HERITAGE ARCHITECTURE',0,2.148,.067,.357,.022);
      inscription(k,p,font,'中山东一路7号',0,2.094,.067,.234,.024);
      // Abridged metalwork-scale text from the 1994 heritage plaque.
      inscription(k,p,font,'大北电报公司',0,2.023,.066,.204,.028);
      inscription(k,p,font,'1906-1907年',0,1.983,.066,.159,.023);
      inscription(k,p,font,'The Great Northern Telegraph Corporation.',0,1.924,.066,.451,.019);
      inscription(k,p,font,'Built in 1906-1907.',0,1.887,.066,.199,.017);
      inscription(k,p,font,'上海市人民政府',0,1.829,.066,.172,.022);
      inscription(k,p,font,'1994年2月15日公布',0,1.791,.066,.207,.018);
      box(p,0,1.474,.022,.498,.472,.085,m.wall);
    } else {
      strip(p,[[0,2.234],[-.043,2.168],[-.031,2.136],[0,2.112],[.031,2.136],[.043,2.168],[0,2.234]],.067,.009,m.iron);
      strip(p,[[-.031,2.182],[0,2.142],[.031,2.182]],.067,.008,m.iron);
      inscription(k,p,font,'盘谷银行(中国)有限公司',0,2.037,.069,.439,.038);
      inscription(k,p,font,'上海分行',0,1.977,.069,.137,.032);
      inscription(k,p,font,'Bangkok Bank (China) Company Limited',0,1.913,.066,.443,.021);
      inscription(k,p,font,'Shanghai Branch',0,1.872,.066,.18,.019);
      box(p,0,1.503,.022,.485,.313,.085,m.wall);
      inscription(k,p,font,'盘谷银行',0,1.544,.077,.177,.041);
      inscription(k,p,font,'Bangkok Bank',0,1.453,.077,.273,.032);
    }
  }
  // Stepped name band and raised segmental porch with exposed soffit teeth.
  box(f,0,5.174,.228,13.835,1.018,.746,m.wall);
  box(f,0,5.178,.308,4.525,1.047,.847,m.trim);
  box(f,0,4.667,.257,13.811,.079,.711,m.aged);
  for(const s of signs) box(f,s*4.536,4.615,.403,4.14,.022,.043,m.lamp);
  [...inscriptions.bundBangkokCarving].forEach((letter,i)=>inscription(k,f,font,letter,-6.144+i*1.067,5.167,.634,.55,.552,true));
  thaiName(k,f);
  wordmark(g,f,font,'Bangkok Bank',[4.55,5.159,.59],4.319,.569,m.brass,{depth:.087,weight:.023,spacing:.056,curveSegments:3});
  const arc = (h:number,w:number) => {
    const height=segment(w,5.711+h,h);
    return trace(24,t=>[(t-.5)*w,height((t-.5)*w)]);
  };
  relief(f,arc(.978,4.526),-.07,.213,m.aged);
  relief(f,[...arc(1.075,4.56),...arc(.727,4.269).reverse()],.053,.773,m.wall);
  relief(f,[...arc(1.08,4.575),...arc(.97,4.526).reverse()],.709,.18,m.trim);
  relief(f,[...arc(.813,4.382),...arc(.738,4.259).reverse()],.704,.143,m.aged);
  const ledge=segment(4.26,6.438,.727);
  for(let j=-8;j<=8;j++) {
    const x=j*.231, y=ledge(x);
    box(f,x,y-.029,.609,.105,.086,.195,m.trim);
  }
  for(const s of signs) {
    box(f,s*1.756,5.733,.501,.992,.078,.863,m.trim);
    box(f,s*1.763,5.805,.563,.923,.063,.681,m.aged);
    box(f,s*1.205,6.459,.53,.196,.161,.158,m.zinc);
    strip(f,[[s*1.21,6.469],[s*1.117,6.531]],.616,.047,m.lamp);
  }
  garuda(k,f);
}

export function hedges(k:Telegraph) {
  const {g,east,box,m}=k;
  // A clipped hedge has a dense core, with just the outer shoots breaking
  // the silhouette. Construct folded pairs of leaves along the top and sides.
  let seed=178408810;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const hedge = (f:Face,w:number,shoots:number) => {
    box(f,0,.344,0,w,.539,.684,m.base);
    box(f,0,.596,0,w+.053,.074,.761,m.aged);
    box(f,0,.961,.003,w-.083,.669,.626,m.hedge);
    const vertices:number[]=[],uv:number[]=[];
    for (let i=0;i<shoots;i++) {
      const x=(random()-.5)*(w-.115),top=i%5<3;
      const y=top?1.291+random()*.049:.647+random()*.647;
      const d=top?(random()-.5)*.609:.308+random()*.036;
      const a=(top?1.237:.291)+random()*.834-.41;
      const t=random()*Math.PI,r=.031+random()*.05;
      const sin=Math.sin(t)*r,cos=Math.cos(t)*r;
      for(const [u,v] of [[-1,0],[0,-1],[1,0],[-1,0],[1,0],[0,1]]) {
        const l=u*sin+.46*v*cos,fold=.014*Math.abs(v);
        vertices.push(...f(x+u*cos-.46*v*sin,y+l*Math.cos(a)-fold*Math.sin(a),d-l*Math.sin(a)-fold*Math.cos(a)));
        uv.push(.5+.5*u,.5+.5*v);
      }
    }
    const foliage=new THREE.BufferGeometry();
    foliage.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    foliage.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    foliage.computeVertexNormals();
    g.add(foliage,m.leaves);
  };
  for(const s of signs) {
    hedge(offset(east,s*4.227,.263),4.615,544);
    hedge(offset(east,s*k.wing,.462),4.166,544);
  }
  const south=k.flank(-1);
  hedge(offset(south,-3.856,.411),5.683,196);
  hedge(offset(south,-k.depth/2,.167),7.113,212);
  hedge(offset(south,-k.depth+3.887,.411),5.226,157);
}
