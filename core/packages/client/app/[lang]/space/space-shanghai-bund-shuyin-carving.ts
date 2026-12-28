import * as THREE from 'three';
import { ribbon, wordmark, type Plan } from './space-shanghai-block';
import type { CourtFrame } from './space-shanghai-bund-shuyin-kit';
import { sides } from './space-shanghai-bund-shuyin-timber';
import type { Vec3 } from './space-state';

// The name stone and the old right-to-left lintel are physical inscriptions.
// Short hand-drawn outlines avoid extending the shared wayfinding font.
const marks={
  书: ['25 15 72 13 71 43','08 43 88 41 87 75 75 68','42 05 41 93','77 05 92 20'],
  隐: ['09 93 09 13 33 11 22 37 28 46 31 64 25 69 16 66',
    '54 04 35 26','46 14 74 12 62 28','38 29 83 26 83 58 38 61','45 45 83 42',
    '38 68 32 85','50 66 49 85 60 91 78 90 82 78','61 66 69 74','81 63 93 78'],
  楼: ['22 07 22 94','04 30 39 28','20 33 05 70','23 42 38 58','62 03 62 50',
    '40 26 94 24','44 08 54 20','83 06 72 19','61 27 40 48','64 26 92 44',
    '38 60 95 58','63 46 48 72 88 92','80 59 73 74 64 83 38 92'],
  古: ['05 32 94 30','51 05 48 56','21 53 22 92','22 55 77 52 78 91','22 87 78 85'],
  训: ['15 06 29 14','05 24 38 22','11 36 33 35','10 47 34 46','12 57 13 86',
    '12 58 33 56 32 85 13 86','48 11 48 49 44 75 36 93','65 17 65 77','85 05 84 94'],
  是: ['24 08 24 42','24 09 75 07 75 39 24 40','24 24 75 23','06 51 92 49',
    '49 50 49 83','50 65 78 64','29 58 24 74 09 92','26 68 45 82 65 88 92 87'],
  式: ['06 26 93 24','55 04 59 37 66 61 78 81 91 91 93 70','71 07 82 16',
    '12 46 49 44','30 46 30 76','06 80 57 68'],
  福: ['14 04 25 13','04 24 31 22 20 43 03 61','18 47 18 94','20 44 33 58',
    '39 12 91 09','45 23 45 44','44 23 82 22 82 43 45 44','39 53 39 92',
    '39 54 89 52 89 90 39 91','41 73 88 71','64 55 64 89'],
  毓: ['18 04 05 25','15 12 47 09','04 53 49 51','17 23 43 21 40 62 36 90 26 84',
    '17 22 10 73 47 71','23 32 31 40','22 58 28 66','63 04 77 13','49 18 92 16',
    '69 19 53 41 88 37','79 28 93 44','58 49 55 73 45 92','70 50 69 88','82 47 81 85 91 86 94 74'],
  瑞: ['05 18 34 15','17 17 18 74','06 44 31 41','03 81 35 68','44 10 43 28 88 25 89 08',
    '65 03 65 25','35 39 95 36','61 38 53 54','38 53 37 92','39 54 91 52 90 92 81 86',
    '55 54 55 87','73 54 73 87'],
  堂: ['19 08 32 23','50 04 50 23','78 06 66 23','11 23 08 43','10 25 92 23 86 38',
    '27 36 27 57','26 37 73 34 72 54 26 57','50 56 49 88','14 72 83 68','05 91 92 88'],
  書: ['20 10 77 09 77 34 20 36','05 24 94 22','49 03 49 56','19 46 80 44','06 57 91 55',
    '26 65 26 94','26 66 74 64 74 91 26 92','26 79 74 77'],
  隱: ['08 92 08 12 29 10 19 35 29 47 31 62 24 69 16 65','86 04 38 11','39 15 44 22','57 11 60 20',
    '83 10 76 21','39 27 84 24','62 26 61 36','32 38 92 35','39 46 83 44 82 63 37 65','36 55 90 53',
    '38 71 32 85','50 69 50 85 63 90 79 88 82 79','61 69 69 77','83 66 94 79'],
  樓: ['21 05 21 94','04 30 37 28','19 33 04 68','22 40 36 58','61 03 61 52','44 12 83 09 81 30 43 33 44 12',
    '34 23 93 20','43 42 44 54 82 52 82 40 44 42','35 64 94 61','60 54 46 75 88 93','80 63 72 77 62 86 38 93'],
};
type Character=keyof typeof marks;
function inscription(f:CourtFrame,chars:Character[],middle:number,height:number,gap:number,mat:THREE.Material,weight=1) {
  const {g,at}=f;
  const s=height/99;
  chars.forEach((letter,k)=>{
    const x=(k-(chars.length-1)/2)*gap;
    for(const path of marks[letter]) {
      const p=path.split(' ').map(Number);
      // Coordinate pairs represent positions on a 0..99 square, recorded
      // as alternating horizontal and vertical ordinates.
      const line:Plan=[];
      for(let j=0;j+1<p.length;j+=2)line.push([p[j],p[j+1]]);
      const a:Vec3[]=[], b:Vec3[]=[];
      line.forEach(([u,v],i)=>{
        const [x0,y0]=line[Math.max(0,i-1)],[x1,y1]=line[Math.min(line.length-1,i+1)];
        const d=weight*(i===0?2.32:i===line.length-1?2.76:3.31)/Math.hypot(x1-x0,y1-y0);
        const dx=(y1-y0)*d,dy=(x1-x0)*d;
        a.push(at(x+(u-50-dx)*s,middle+(50-v-dy)*s,.004));
        b.push(at(x+(u-50+dx)*s,middle+(50-v+dy)*s,.004));
      });
      ribbon(g,b,a,mat);
    }
  });
}

// The pale Yurui tablet in the second hall is documented in Shanghai
// Huangpu's photo. The library title follows the traditional reading order.
export function titleBoard(f:CourtFrame,y:number,library=false) {
  const {m,box}=f;
  const w=library?1.938:2.472,h=library?.718:.855;
  box(m.frame,0,y,0,w,h,.128);
  box(library?m.ink:m.paper,0,y,.066,w-.103,h-.096,.033);
  for(const d of sides){
    box(m.strip,0,y+d*(h-.038)/2,.072,w,.048,.046);
    box(m.strip,d*(w-.055)/2,y,.074,.053,h-.04,.049);
    box(m.metal,d*(w-.144)/2,y-.031,.086,.012,h-.208,.011);
    box(m.iron,d*w*.334,y+h*.488,-.044,.042,.168,.083);
  }
  if(library)inscription(f.sub(0,.085),['樓','隱','書'],y,.478,.532,m.metal,1.056);
  else inscription(f.sub(0,.085),['堂','瑞','毓'],y,.579,.624,m.ink,1.32);
}

export function laneGate(f:CourtFrame) {
  const {m,box,slab,sub}=f;
  for(const dir of sides) {
    box(m.lime,dir*3.626,2.004,-.295,5.724,3.648,.523);
    box(m.sill,dir*.999,2.01,-.238,.478,3.663,.736);
    box(m.dark,dir*3.738,.367,-.309,5.146,.326,.59);
    const leaf=sub(dir*.752,-.488,dir*1.479).sub(-dir*.373,0);
    leaf.box(m.iron,0,1.506,0,.75,2.287,.061);
    for(const y of [.75,1.956,2.299]) {
      leaf.box(m.ink,0,y,.032,.731,.055,.018);
      for(const a of sides)leaf.box(m.metal,a*.29,y,.047,.021,.022,.015);
    }
  }
  box(m.sill,0,3.136,-.239,1.573,.958,.707);
  box(m.lime,0,3.723,-.258,2.738,.341,.726);
  box(m.tile,0,3.908,-.297,12.636,.225,.77);
  box(m.cap,0,4.053,-.296,12.828,.119,.868);
  box(m.jade,1.021,2.971,.136,.256,.187,.018);
  wordmark(f.g,sub(1.021,.145).at,f.font,'77',[0,2.981,0],.161,.092,m.paper,{weight:0,depth:.004});
  slab(m.sill,-.814,.814,.21,.309,-.523,.358);

  // Small stepped granite pedestal immediately on the observer's right.
  const stone=sub(2.119,.478);
  stone.box(m.sill,0,.321,0,1.584,.244,.803);
  stone.box(m.brickFace,0,.619,0,1.469,.419,.718);
  stone.box(m.sill,0,.887,0,1.623,.164,.793);
  stone.box(m.brickFace,0,.999,0,1.574,.061,.718);
  stone.box(m.sill,0,1.472,0,1.36,.906,.386);
  inscription(stone.sub(0,.193),['书','隐','楼'],1.535,.213,.242,m.frame);
  stone.cylinder(m.dark,-.893,.18,.212,.836,.153,.12,8);
  stone.cylinder(m.sill,-.893,.18,.792,.877,.144,.148,8);
}

export function fireDoors(f:CourtFrame,span:number,hi:number) {
  const {m,box}=f;
  for (const dir of sides) {
    box(m.sill,dir*(span+.233)/2,(hi+.21)/2,0,.231,hi-.21,.508);
    const leaf=f.sub(dir*(span/2-.067),-.164,dir*1.472).sub(-dir*(span/4-.02),0);
    leaf.box(m.ink,0,(hi+.42)/2,0,span/2-.029,hi-.434,.131);
    for(const side of sides) leaf.box(m.brick,0,(hi+.422)/2,side*.074,span/2-.114,hi-.484,.031);
    for(const y of [.678,1.782,hi-.43]) leaf.box(m.iron,0,y,.102,span/2-.064,.065,.033);
    leaf.add(m.metal,new THREE.TorusGeometry(.086,.015,5,12),-dir*(span*.25-.229),1.456,.113);
  }
  box(m.sill,0,hi+.121,.012,span+.782,.25,.548);
  box(m.dark,0,.291,0,span+.133,.168,.502);
}

// Open-work brick reliefs. The two groups indicate the three stars and
// eight immortals by their figure counts, not by copying a photographed panel.
export function screen(f:CourtFrame,east:boolean) {
  const {m,box,beam,elevation,add}=f;
  const inner:Plan=[[-.433,1.247],[.433,1.247],[.433,2.865],[-.433,2.865]];
  elevation(m.brickFace,[[-.586,.372],[.586,.372],[.586,3.783],[-.586,3.783]],-.114,.242,[inner]);
  for(const s of sides)box(m.sill,s*.496,2.051,.132,.063,1.738,.076);
  for(const y of [.556,1.118,2.985,3.49]) box(m.dark,0,y,.104,1.172,.088,.087);
  for(const y of [1.182,2.932,3.588]) box(m.sill,0,y,.132,1.198,.068,.121);
  for(let i=0;i<5;i++) {
    const y=1.333+i*.306;
    beam(m.brickFace,[-.451,y,.048],[.45,y+.096,.046],.064);
    beam(m.sill,[i%2?.361:-.37,y,.047],[i%2?.102:-.02,y+.339,.035],.078);
  }
  const n=east?3:8;
  for(let j=0;j<n;j++) {
    const x=east?(j-1)*.252:(j%2?1:-1)*(.115+.074*(j%3));
    const y=east?1.924+.1*(j%2):1.418+Math.floor(j/2)*.314;
    const r=east?.089:.056;
    add(m.sill,new THREE.IcosahedronGeometry(r),x,y+1.968*r,.104);
    elevation(m.brickFace,[[x-r,y+r],[x+r,y+r],[x+1.37*r,y-1.49*r],[x-1.38*r,y-1.55*r]],.03,.142);
  }
  for(let i=0;i<7;i++) {
    const x=Math.sin(i*3.86)*.367;
    add(i%2?m.dark:m.brickFace,new THREE.IcosahedronGeometry(.117).scale(1.21,.745,.74),x,2.654+.177*Math.cos(i*2),.083);
  }
}

// Two shallow reliefs beside the tablet. Model the attested subjects
// (King Mu's audience and Laozi with the ox), with simplified profiles.
function sideRelief(f:CourtFrame,ox:boolean) {
  const {m,box,elevation,add,beam}=f;
  box(m.dark,0,3.961,0,.686,.392,.066);
  for(const s of sides) {
    box(m.brickFace,0,3.961+s*.196,.027,.736,.03,.071);
    box(m.brickFace,s*.343,3.962,.025,.032,.399,.068);
  }
  elevation(m.brickFace,[[-.327,3.785],[-.328,3.911],[-.211,4.052],[-.158,4.005],
    [-.029,4.096],[.078,4.004],[.151,4.035],[.312,3.93],[.325,3.778]],.03,.02);
  function figure(x:number,y:number,h:number,dir:number) {
    const robe:Plan=[[-.43,0],[.34,0],[.19,.29],[.44,.45],[.12,.682],
      [-.129,.706],[-.294,.55],[-.249,.356]];
    elevation(m.sill,robe.map(([u,v])=>[x+u*h*dir,y+v*h]),.048,.046);
    beam(m.brickFace,[x-dir*h*.113,y+h*.596,.099],[x+dir*h*.334,y+h*.411,.092],.028,.019);
    add(m.sill,new THREE.IcosahedronGeometry(h*.172).scale(.89,1.133,.762),x,y+h*.826,.072);
    add(m.brickFace,new THREE.OctahedronGeometry(h*.147).scale(1.129,.75,.944),x-h*dir*.082,y+h*.992,.074);
  }
  if(ox) {
    elevation(m.brickFace,[[-.191,3.879],[-.147,3.947],[.121,3.953],[.179,3.99],
      [.226,3.963],[.251,3.913],[.208,3.889],[.149,3.918],[.114,3.856],[-.092,3.844]],.047,.027);
    for(const s of sides) {
      beam(m.sill,[s*.129,3.898,.072],[s*.157,3.798,.078],.033);
      beam(m.sill,[.193,3.958,.085],[.201+s*.05,4.023,.088],.017);
    }
    beam(m.sill,[-.155,3.929,.076],[-.222,3.836,.057],.019);
    figure(-.046,3.922,.184,1);
  } else {
    figure(-.172,3.801,.229,1);
    figure(.132,3.831,.267,-1);
    figure(.248,3.792,.18,-1);
    beam(m.sill,[-.028,3.8,.081],[-.008,4.03,.069],.022);
    box(m.brickFace,.14,3.809,.078,.142,.049,.042);
  }
  const edge=ox?1:-1;
  beam(m.sill,[-.301*edge,3.794,.033],[-.236*edge,4.045,.063],.033);
  for(let j=0;j<4;j++){
    const x=(-.278+.055*j)*edge,y=4.045+.067*Math.sin(1.319*j);
    add(m.brickFace,new THREE.IcosahedronGeometry(.054).scale(1.37,.655,.621),x,y,.058);
  }
}

export function ceremonialGate(f:CourtFrame) {
  const {m,box}=f;
  fireDoors(f,2.32,3.021);
  for(const dir of sides) {
    box(m.brickFace,dir*1.521,1.832,-.058,.26,3.151,.361);
    box(m.sill,dir*1.517,.522,-.034,.376,.616,.402);
    box(m.dark,dir*1.516,3.102,.082,.37,.183,.418);
  }
  box(m.brickFace,0,3.959,-.014,3.618,1.231,.412);
  box(m.sill,0,3.968,.182,1.628,.412,.097);
  inscription(f.sub(0,.233),['式','是','训','古'],3.965,.208,.32,m.ink);
  for(const dir of sides) sideRelief(f.sub(dir*1.283,.193),dir>0);
  for(const [y,w,d] of [[3.361,3.528,.518],[3.639,3.644,.507],[4.268,3.59,.516],[4.413,3.734,.583],[4.568,3.984,.786]]) {
    box(m.sill,0,y,.029,w,.113,d);
  }
  for(let i=0;i<16;i++) {
    const x=(i-7.5)*.225;
    f.beam(m.tile,[x,4.584,.437],[x,4.771,-.129],.153,.153,true);
    f.beam(m.brickFace,[x-.071,3.453,.209],[x+.071,3.556,.234],.079);
  }
}

export function diamond(f:CourtFrame,y:number) {
  const {m,elevation}=f;
  elevation(m.dark,[[0,y+.756],[.773,y],[0,y-.756],[-.773,y]],0,.052);
  elevation(m.brickFace,[[0,y+.673],[.678,y],[0,y-.673],[-.678,y]],.05,.044);
  inscription(f.sub(0,.097),['福'],y,.594,.716,m.frame);
}
