import inscriptions from './space-shanghai-inscriptions.json';
import { rightToLeft, frame, offset, type P, type V, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { roof } from './space-shanghai-yu-roof';
import { rock, shrub } from './space-shanghai-yu-flora';

const pair = [-1,1] as const;
const heading = ([x,z]:P,[a,b]:P) => Math.atan2(b-z,a-x);
const gap = ([x,z]:P,[a,b]:P) => Math.hypot(b-z,a-x);

// All three sweeps follow the same bisectors, including the inside of the
// tight turns. A cross-section at a corner belongs to both adjacent bays.
function passage(k: YuKit, path:P[], half:number, eave:number, rise:number, deck:number) {
  const section=path.map(([x,z],i)=>{
    const a=heading(path[Math.max(i-1,0)],path[Math.max(1,i)]);
    const b=heading(path[Math.min(path.length-2,i)],path[Math.min(path.length-1,i+1)]);
    const dx=Math.cos(a)+Math.cos(b), dz=Math.sin(a)+Math.sin(b);
    const c=1/(1+Math.cos(a-b));
    return (s:number,y:number):V=>[x-c*dz*s,y,z+c*dx*s];
  });
  const platform:P[]=[];
  for (const s of pair) {
    const edge:P[]=section.map(p=>{const [x,,z]=p((half-.33)*s,0);return [x,z];});
    platform.push(...(s===1?edge.reverse():edge));
  }
  k.slab('granite',platform,deck-.212,.177);
  k.slab('stone',platform,deck-.037,.037);
  for (let i=1;i<section.length;i++) {
    const p=section[i-1], q=section[i];
    const mid=(t:number,d:number,y:number):V=>{
      const a=p(d,y), b=q(d,y);
      return [a[0]+(b[0]-a[0])*t,y,a[2]+(b[2]-a[2])*t];
    };
    const n=Math.ceil(gap(path[i-1],path[i])/.24);
    k.beam('tileEdge',p(0,eave+rise-.046),q(0,eave+rise-.046),.162,4,.153);
    k.quad('ebony',p(-half,eave-.14),p(half,eave-.14),q(half,eave-.14),q(-half,eave-.14));
    for(const s of pair) {
      const y=eave+rise*.28;
      k.quad('tile',p(s*half,eave),q(s*half,eave),q(s*half*.53,y),p(s*half*.53,y));
      k.quad('tile',p(s*half*.53,y),q(s*half*.53,y),q(0,eave+rise-.09),p(0,eave+rise-.09));
      k.beam('tileEdge',p(s*half,eave-.077),q(s*half,eave-.077),.109,4,.167);
      k.beam('wood',p(s*(half-.51),eave-.229),q(s*(half-.51),eave-.229),.18,4,.213);
      for (let j=0;j<n;j++) {
        const t=j/n;
        k.line(j===0?'tileLight':'tileEdge',[mid(t,s*half,eave),mid(t,s*half*.53,y),mid(t,0,eave+rise-.092)],j?.033:.112);
      }
    }
    for (const j of [i===1?i-1:-1,i===section.length-1?i:-1]) {
      if(j<0) continue;
      const pt=section[j];
      for (const s of pair) {
        k.tri('lime',pt(s*half,eave-.14),pt(s*half*.53,eave+.28*rise),pt(0,eave-.14));
        k.tri('lime',pt(s*half,eave-.14),pt(s*half,eave),pt(s*half*.53,eave+.28*rise));
        k.tri('lime',pt(0,eave-.14),pt(s*half*.53,eave+.28*rise),pt(0,eave+rise-.09));
      }
    }
  }
  return section;
}

// Hollow plaster wall with 24-sided timber reveals. The rear face has
// the same profile, so both galleries see an actual framed view.
function pictureWindow(k:YuKit, f:YFrame, width:number, h:number, kind:number) {
  const at=(i:number,outer:boolean,z:number):V=>{
    const t=Math.PI*i/12, x=Math.cos(t), y=Math.sin(t);
    if(outer) {
      const r=Math.max(Math.abs(x),Math.abs(y));
      return f(.5*width*x/r,.5*h*(1+y/r),z);
    }
    const oct=kind===0, r=oct ? .93/Math.cos(t%(.25*Math.PI)-Math.PI/8) :
      kind===1?1/((x**6+y**6)**(1/6))+.084*Math.sin(t*5):1;
    const w=Math.min(.825,width*.37);
    return f(w*r*x,h*.56+Math.min(.694,h*.247)*r*y,z);
  };
  for(let j=0;j<24;j++) {
    for(const s of pair) {
      const face=s*.104;
      k.quad('plaster',at(j,true,face),at(j+1,true,face),at(j+1,false,face),at(j,false,face));
      k.beam('wood',at(j,false,face),at(j+1,false,face),.066);
    }
    k.quad('ebony',at(j,false,-.104),at(j,false,.104),at(j+1,false,.104),at(j+1,false,-.104));
  }
  k.panel('granite',f,[0,.133,0],[width,.262,.236]);
  for (const s of pair) k.panel('plaster',f,[s*(width/2-.048),h/2,0],[.103,h,.217]);
}

function arch(k:YuKit, f:YFrame, w:number, r:number, spring:number, top:number, water:boolean) {
  const y0=water?-.395:-.06, depth=.291;
  for(const s of pair) {
    const sw=w/2-r;
    k.panel('plaster',f,[s*(r+.5*sw),.5*(top+y0),0],[sw,top-y0,depth]);
    k.panel('granite',f,[s*(r+.5*sw),.5*(.305+y0),0],[sw,.305-y0,depth+.039]);
    if (water) k.lattice(f,[s*(r+.5*sw),1.97,.168],.722,.85,'diamond','ebony','shadow');
    for (const t of pair) {
      k.beam('tileEdge',f(s*r,y0,t*depth/2),f(s*r,spring,t*depth/2),.081);
    }
  }
  const archTop=top-(water?1.24:0);
  const pt=(j:number,front:number,cap=false)=>{
    const a=j*Math.PI/18;
    return f(r*Math.cos(a),cap?archTop:spring+r*Math.sin(a),front*depth/2);
  };
  for(let i=0;i<18;i++) {
    for(const s of pair) {
      k.quad('plaster',pt(i,s),pt(i+1,s),pt(i+1,s,true),pt(i,s,true));
      k.beam('tileEdge',pt(i,s),pt(i+1,s),.087);
    }
    k.quad('granite',pt(i,-1),pt(i,1),pt(i+1,1),pt(i+1,-1));
  }
  if(water) {
    for(const s of pair) k.panel('plaster',f,[s*(r-.184),top-.619,0],[.37,1.242,depth]);
    for(const y of [top-.147,top-1.098]) k.panel('plaster',f,[0,y,0],[r*2-.69,.295,depth+.003]);
    k.lattice(f,[0,top-.624,0],2*r-.69,.721,'ice','ebony',null);
  }
  k.panel('tileEdge',f,[0,top-.082,0],[w+.124,.175,.431]);
  k.panel('tile',f,[0,top+.061,0],[w+.211,.142,.638]);
  for(let i=0;i<w/.185;i++) k.beam('tileLight',f(-w/2+i*.185,top+.135,-.33),f(-w/2+i*.185,top+.135,.33),.032);
}

function gradual(k: YuKit) {
  // First pair of posts at [-1112.8,2682] belongs to the iron-lion gallery.
  const a:P=[-1112.8,2682], b:P=[-1114.4,2671.5], end:P=[-1115.3,2666.8];
  const f=frame(...a,heading(a,b)+Math.PI/2), length=gap(a,b);
  const last:P=[-1110.3,2665.8], turn:P=[-1111.2,2660.9], exit:P=[-1107.9,2660];
  const sections=passage(k,[a,b,end,last,turn,exit],1.5,2.903,.783,.12);
  // A raised three-slab threshold over the deepest part of the pond.
  k.panel('stone',f,[0,.184,-length*.406],[2.324,.151,6.772]);
  k.panel('paving',f,[0,.319,-length*.406],[2.306,.153,4.676]);
  for(const s of pair) {
    for(let j=1;j<=5;j++) {
      const z=-length*j/5, y=j<4?.391:.12;
      k.panel('granite',f,[s*.952,-.153,z],[.249,.593,.254]);
      k.post('stone',f(s*.952,.117,z),.162,y+.006,8,.144);
      k.post('wood',f(s*.952,y+.093,z),.107,2.728-y,8);
      k.panel('ebony',f,[s*.95,2.624,z],[.419,.178,.218]);
    }
    k.rail(f,[s*.962,-3.07],[s*.962,-6.598],.376,.884,'wood','beauty');
    k.rail(f,[s*.962,-.023],[s*.962,-3.07],.12,.89,'wood','beauty');
    k.rail(f,[s*.962,-6.61],[s*.962,-length+.09],.119,.89,'wood','beauty');
    k.beam('ebony',f(s*.957,2.489,-.04),f(s*.957,2.489,-length),.073);
  }
  // The limestone stands slightly to one side, with a bypass on the west.
  k.panel('stone',f,[.463,.441,-5.85],[.742,.105,.721]);
  rock(k,f(.457,1.572,-5.857),[.409,1.158,.382],193,2);
  k.panel('ebony',f,[0,2.616,-2.154],[2.038,.225,.224]);
  k.sign(f,rightToLeft(inscriptions.yuWay),[0,2.578,-2.009],1.515,.387,'lime','wood');
  for (const z of [-3.23,-7.69,-10.44]) {
    k.beam('wood',f(0,2.773,z),f(0,2.59,z),.034);
    k.lantern(f(0,2.399,z),.165,.384,'silk');
  }
  const bends:P[]=[b,end,last,turn,exit];
  bends.slice(1).forEach(([x,z],i)=>{
    const p=bends[i], l=gap(p,[x,z]), bay=frame(...p,heading(p,[x,z]));
    const n=Math.ceil(l/2.74);
    for(const s of pair) {
      const next=sections[i+2];
      k.post('stone',next(s*.967,.105),.151,.162,8);
      k.post('wood',next(s*.967,.241),.091,2.546,8);
      if (n>1) k.post('wood',bay(l/2,.109,s*.972),.1,2.64,8);
    }
    // A row of openings on the outside wall continues past the bend.
    if(i===0 || i===2) for(let j=0;j<n;j++) {
      pictureWindow(k,offset(bay,l*(j+.5)/n,.122,1.008),l/n,2.635,i===0?j:2-j);
    }
    if(i===2) k.rail(bay,[.344,-.985],[l-.2,-.985],.12,.892,'wood','beauty');
  });
  const gate=frame(-1114.55,2658,-.858);
  arch(k,gate,4.27,.966,1.433,3.209,false);
  k.sign(gate,rightToLeft(inscriptions.yuStream),[0,2.775,.164],1.666,.411,'black','stone');
  // Planting and the paired outcrops gather the edges of the opening.
  rock(k,gate(-1.942,.818,.224),[.691,.969,.682],295,1);
  shrub(k,gate(1.976,0,-.443),.891,1.249,287);
}

function wisteria(k: YuKit) {
  const f=frame(-1101.86,2655.49,-.46);
  for(const side of pair) {
    k.line('bark',[f(side*.123,0,0),f(side*.181,.633,-.195),f(-side*.156,1.431,-.128),
      f(-.295,2.15,.204),f(-.638,2.718,.258),f(-.417,3.56,.057)],side<0?.167:.131,7);
  }
  for(let j=0;j<5;j++) {
    const angle=j*1.25+.29, dx=Math.cos(angle), dz=Math.sin(angle);
    const at=(r:number,h:number,t=0)=>f(dx*r-dz*t-.421,h,dz*r+dx*t);
    k.line('bark',[at(0,3.54),at(.737,3.811),at(1.53,3.486),at(2.23,3.808)],.073,5);
    for (let i=0;i<3;i++) {
      const r=.81+i*.591;
      shrub(k,at(r,i===1?3.421:3.653),.479,1.129,317+j*4+i);
      const t=.201*Math.cos(1.983*i+j);
      k.beam('leaf',at(r,3.771,t),at(r+.126,3.062,t),.014);
      for(let p=0;p<4;p++) {
        const w=.068-p*.008;
        k.ball('flower',at(r+.051+p*.024,3.463-p*.104,t),[w,.099,w],4,2);
      }
    }
  }
}

function fish(k: YuKit) {
  const f=frame(-1104.15,2659.2,-.21);
  k.panel('granite',f,[0,.109,0],[7.67,.241,2.216]);
  k.panel('stone',f,[0,.256,0],[7.68,.07,2.209]);
  k.panel('granite',f,[0,.156,0],[3.921,.238,3.416]);
  k.panel('stone',f,[0,.342,0],[4.005,.134,3.48]);
  for(const s of pair) {
    for(const u of pair) {
      const x=1.559*s, z=1.423*u;
      k.post('marble',f(x,-.563,z),.192,.754,8,.152);
      k.post('stone',f(x,.093,z),.183,.169,8,.271);
      k.post('granite',f(x,.383,z),.15,.169,8,.126);
      k.post('wood',f(x,.516,z),.106,2.643,8);
      k.panel('ebony',f,[x,2.925,z],[.296,.213,.62]);
      k.panel('granite',f,[s*3.45,-.109,u*.873],[.244,.45,.241]);
      k.post('stone',f(s*3.628,.278,u*.942),.129,.161,8);
      k.post('wood',f(s*3.628,.413,u*.942),.09,2.406,8);
      k.beam('wood',f(x,2.972,z),f(x*1.35,3.209,z*1.276),.12);
    }
    k.panel('plaster',f,[0,.635,s*1.451],[3.124,.451,.191]);
    k.panel('wood',f,[0,.845,s*1.451],[3.203,.079,.243]);
    k.rail(f,[-1.55,s*1.451],[1.55,s*1.451],.848,.635,'wood','beauty');
    for(let j=-5;j<=5;j++) {
      const x=j*.262;
      k.beam('wood',f(x,.873,s*1.428),f(x,1.465,s*1.588),.044);
    }
    k.panel('wood',f,[0,2.946,s*1.43],[3.44,.204,.149]);
    k.panel('amber',f,[0,2.848,s*1.441],[2.921,.023,.074]);
    k.lattice(f,[0,2.68,s*1.431],3,.323,'diamond','wood',null);
    k.lattice(offset(f,s*1.55,0,0,Math.PI/2),[0,2.718,0],2.71,.344,'bar','wood',null);
    const x=s*2.941;
    k.rail(f,[s*1.923,-.964],[s*3.714,-.964],.291,.93,'wood');
    k.rail(f,[s*1.923,.964],[s*3.714,.964],.291,.93,'wood');
    k.panel('ebony',f,[x,2.783,0],[2.195,.168,2.436]);
    roof(k,offset(f,x,0,0),2.191,2.951,2.912,.672,{style:'gable',detail:0,kick:.017});
  }
  roof(k,f,4.97,4.353,3.077,1.038,{style:'hip',kick:.429,wood:'ebony'});
  // The upper lantern room penetrates the four pitches of the skirt.
  // Drop the corners below the hip seam as well as the middle of the wall.
  k.panel('plaster',f,[0,3.812,0],[2.803,1.36,2.77]);
  for (const s of pair) {
    const face=offset(f,0,0,0,s===1?0:Math.PI);
    k.lattice(face,[0,4.012,1.44],1.87,.311,'diamond','ebony','shadow');
    k.panel('tileEdge',face,[0,3.581,1.399],[2.917,.105,.155]);
    k.panel('tileLight',face,[0,3.642,1.399],[2.939,.037,.167]);
    for (const t of pair) k.panel('wood',face,[t*1.34,3.972,1.375],[.15,.756,.153]);
    k.panel('ebony',f,[0,4.348,s*1.391],[2.98,.164,.139]);
    k.panel('wood',f,[s*1.399,4.311,0],[.137,.173,2.833]);
  }
  roof(k,f,3.948,3.948,4.516,1.389,{style:'pyramid',kick:.673,wood:'ebony'});
  k.post('tileEdge',f(0,5.88,0),.149,.203,8,.076);
  k.beam('wood',f(0,3.092,0),f(0,2.871,0),.033);
  k.lantern(f(0,2.675,0),.209,.435,'silk');
  k.sign(offset(f,0,0,0,Math.PI/2),rightToLeft(inscriptions.yuFish),[0,2.75,1.649],1.231,.39);
  k.panel('stone',f,[3.921,.069,0],[.357,.167,2.194]);
  k.panel('stone',f,[-3.858,.106,0],[.412,.161,2.185]);
  const link=frame(-1099.013,2658.162,-.094);
  k.panel('granite',link,[0,.032,0],[3.11,.183,1.941]);
  k.panel('stone',link,[0,.134,0],[3.104,.071,1.935]);
  roof(k,link,3.027,2.868,2.945,.68,{style:'gable',detail:0,kick:.048});
  for(const s of pair) k.panel('wood',link,[0,2.75,s*.922],[3.17,.202,.168]);
  arch(k,frame(-1099.48,2663.49,Math.PI/2-.086),8.757,1.099,.486,3.253,true);
  rock(k,[-1100.525,.684,2661.63],[.62,.893,.88],317,1);
  rock(k,[-1098.83,.639,2665.689],[.69,.813,.74],318,1);
  for(const [i,[x,z,h]] of [
    [-1106.84,2661.83,1.28],[-1107.24,2662.5,1.02],[-1106.77,2664.16,.67],
    [-1101.91,2660.18,.91],[-1101.08,2661.23,1.12],[-1100.63,2661.73,1.21],[-1100.42,2665.92,.88],
  ].entries()) {
    rock(k,[x,.31*h,z],[.56,h*.62,.501],465+i,0);
    shrub(k,[x,.632*h,z],.686+.31*Math.sin(i*1.72),1.268,1421+i);
  }
  wisteria(k);
}

function doubleGallery(k: YuKit) {
  // Midline of 428186469, between the north and south walkways
  // (428186443 and 428179941). The wider corridor is on the pond side.
  const line:P[]=[[-1097.71,2657.055],[-1093.811,2656.521],[-1092.404,2654.592],
    [-1089.12,2654.254],[-1087.91,2651.81]];
  const joints=passage(k,line,2.256,3.072,.869,.149);
  for(let i=0;i<line.length;i++) {
    const at=joints[i];
    k.panel('ebony',frame(...line[i]),[0,2.852,0],[.324,.284,.279]);
    for(const s of pair) {
      k.post('stone',at(s*1.681,.132),.149,.167,8,.122);
      k.post('wood',at(s*1.681,.25),.103,2.695,8);
    }
    if(!i) continue;
    const a=line[i-1], b=line[i], l=gap(a,b);
    const f=frame(...a,heading(a,b));
    const n=i===1 || i===3?2:1;
    for(let j=0;j<n;j++) {
      pictureWindow(k,offset(f,l*(j+.5)/n,.151,-.092),l/n+.017,2.802,(i+j)%3);
    }
    if(i!==4) {
      k.rail(f,[.093,1.62],[l-.09,1.62],.148,.902,'wood','beauty');
      k.lattice(f,[l/2,2.638,1.634],l-.147,.361,'grid','ebony',null);
    }
    if(i%2===1) {
      k.beam('ebony',f(l/2,2.951,.717),f(l/2,2.737,.717),.031);
      k.lantern(f(l/2,2.549,.717),.162,.39,'silk');
    }
  }
  const west=frame(-1095.99,2656.833,-.133);
  roof(k,west,4.602,4.632,3.364,1.411,{style:'pyramid',kick:.629,wood:'ebony'});
  k.post('tileEdge',west(0,4.732,0),.141,.22,7,.095);
  k.sign(offset(west,0,0,0,Math.PI/2),rightToLeft(inscriptions.yuHeart),[.872,2.688,1.522],1.439,.356,'lime','wood');
  const liangYi=frame(-1088.13,2654.49,-.137);
  k.panel('paving',liangYi,[0,.052,1.165],[3.163,.223,2.082]);
  k.panel('wood',liangYi,[0,.624,2.138],[3.05,.957,.144]);
  for(let j=0;j<4;j++) k.lattice(liangYi,[(j-1.5)*.748,1.994,2.138],.747,1.8,'grid','wood',null);
  for(const s of pair) {
    k.post('granite',liangYi(s*1.517,.106,2.146),.137,.161,7);
    k.post('wine',liangYi(s*1.517,.257,2.146),.091,2.822,8);
    k.panel('ebony',liangYi,[s*1.517,2.926,1.67],[.145,.223,1.589]);
    k.panel('plaster',liangYi,[s*1.517,.621,1.433],[.149,.968,1.339]);
    k.lattice(offset(liangYi,s*1.52,0,1.432,-s*Math.PI/2),[0,1.979,0],1.31,1.789,'diamond','ebony',null);
  }
  roof(k,offset(liangYi,0,0,.832,Math.PI/2),3.792,4.223,3.151,1.163,{style:'roundXie',kick:.628});
  k.sign(liangYi,rightToLeft(inscriptions.yuTwo),[0,2.673,2.02],1.242,.401);
}

export function watersideWalks(k: YuKit): void {
  gradual(k);
  fish(k);
  doubleGallery(k);
}
