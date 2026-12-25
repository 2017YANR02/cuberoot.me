// Original, deterministic botanical cutouts, painted at 2x and reduced
// together. No external photos, fonts or remote assets are used.
// Rebuild with node design/space/scripts/xuhui-botany.mjs from the checkout.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { statSync } from 'node:fs';
const core=new URL('../../../core/',import.meta.url);
const sharp=createRequire(new URL('package.json',core))('sharp');
const dest=fileURLToPath(new URL('packages/client/public/assets/space/shanghai-v1/xuhui-botany-v1.png',core));
const px=448,N=4;
const tau=Math.PI*2;
let seed=12642;
const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const rand=(a,b)=>a+rnd()*(b-a);
const pick=arr=>arr[Math.floor(rnd()*arr.length)];
const pt=(x,y)=>x.toFixed(1)+' '+y.toFixed(1);
const f=x=>x.toFixed(2);
function hue(a,b,t){
  let result='#';
  for(const s of [16,8,0]){
    const x=a>>s&255,y=b>>s&255;
    result+=Math.round(Math.min(255,Math.max(0,x+t*(y-x)))).toString(16).padStart(2,'0');
  }
  return result;
}
const ang=(x,y,a)=>'translate('+pt(x,y)+') rotate('+f(a*360/tau)+')';
let svg=[];
function line(x,y,u,v,d,c){
  svg.push('<path d="M'+pt(x,y)+'L'+pt(u,v)+'" fill="none" stroke="'+c+'" stroke-width="'+f(d)+'"/>');
}
function curve(x,y,m,n,u,v,d,color){
  svg.push('<path d="M'+pt(x,y)+'Q'+pt(m,n)+' '+pt(u,v)+'" fill="none" stroke="'+color+'" stroke-width="'+f(d)+'"/>');
}
function oval(x,y,a,r,t,c) {
  svg.push('<ellipse transform="'+ang(x,y,a)+'" rx="'+f(r)+'" ry="'+f(t)+'" fill="'+c+'"/>');
}
function leaf(x,y,a,length,width,color,kind=0,glow=false) {
  const shapes=[
    'M0 0Q-1.87 -.46 0 -1Q1.96 -.56 0 0',
    'M0 0L-.16 -.13 -.69 -.09 -.56 -.27 -1.05 -.47 -.51 -.43 -.63 -.66 -.23 -.57 0 -1 .24 -.56 .68 -.67 .49 -.43 1.03 -.51 .6 -.27 .71 -.11 .19 -.14Z',
    'M0 0Q-1.57 -.26 0 -1C.46 -.74 1.71 -.13 0 0',
  ];
  const shape=shapes[kind];
  svg.push('<g transform="'+ang(x,y,a)+' scale('+pt(width,length)+')"><path fill="'+color+'" d="'+shape+'"/>');
  if(glow)svg.push('<path d="M0 0Q-1.18 -.37 0 -.86Z" fill="#f4f2ab" opacity=".17"/><path d="M0 0L-.036 -.61 .027 -.82Z" fill="#f1f3c2" opacity=".53"/>');
  svg.push('</g>');
}

// Five-lobed plane, camphor, willow/olive and light spring foliage. Forked
// boughs terminate inside clusters. The outermost leaflets break the edge.
function bough(id) {
  const [base,tip,count,length,w,kind]=[
    [0x263e2c,0x97b959,26,27,.437,1],[0x162f25,0x81ab58,34,26,.304,0],
    [0x344933,0xb0bc77,38,29,.155,2],[0x3b552a,0xd1d667,35,23,.421,1],
    [0x112e20,0x7b9e40,40,29,.324,0],[0x364b1d,0xd4da4b,38,26,.318,0]
  ][id];
  const low=id>=4;
  const twigs=[];
  for(let j=0;j<count;j++){
    const a=j*2.39996,rad=Math.sqrt((j+.44)/count);
    let x=256+186*rad*Math.sin(a),y=(low?264:238)+174*rad*Math.cos(a);
    if(low){x=256+rand(-188,188);y=rand(66,362)+Math.abs(x-256)*.25;}
    const px=low?x*.69+256*.31:256,py=low?483:459;
    const u=px+(x-px)*.4+rand(-21,21),v=py+(y-py)*.57;
    curve(px,py,u,v,x,y,rand(1.4,4.1),pick(['#493f2e','#403c27','#554728']));
    for(let i=0;i<3;i++){
      const f=.5+i*.24,ox=u+(x-u)*f,oy=v+(y-v)*f;
      const tx=ox+rand(-38,38),ty=oy+rand(-31,17);
      line(ox,oy,tx,ty,1.3,'#586035');twigs.push([tx,ty]);
    }
    twigs.push([x,y]);
  }
  for(let layer=0;layer<2;layer++){
    for(const [x,y] of twigs){
      const q=(1-y/560)*.45+layer*.188+rand(-.04,.30);
      const leaves=id===2?13:9;
      for(let j=0;j<leaves;j++){
        const t=tau*j/leaves+rand(-.36,.36);
        const u=x+Math.sin(t)*rand(3,23),v=y+Math.cos(t)*rand(5,25);
        const tilt=(u-256)*.002;
        const a=id===2?Math.PI+rand(-.95,.95)-tilt:tilt+rand(-2.71,2.71);
        const l=length*rand(.57,1.29);
        const color=hue(base,tip,q+rand(-.28,.23));
        leaf(u,v,a,l,l*w*rand(.55,1.16),color,kind,layer===1&&j%2===0);
      }
    }
  }
}

function grass(n,base,tip,h,bend,spread) {
  for(let i=0;i<n;i++){
    const x=rand(256-spread,256+spread),y=rand(481,510);
    const u=x+(x-256)*bend*.41+rand(-bend*79,bend*79);
    const v=y-rand(.3,1)*h;
    const m=.57*x+.43*u+rand(-25,24),n=v-rand(0,49);
    const c=hue(base,tip,rand(.06,.92));
    const w=rand(1.92,7.71);
    svg.push('<path d="M'+pt(x-w/2,y)+'Q'+pt(m,n)+' '+pt(u,v)+'Q'+pt(m+w*.48,n)+' '+pt(x+w/2,y)+'Z" fill="'+c+'"/>');
    if(i%6===0)curve(x,y,m,n,u,v,.71,hue(base,tip,.97));
  }
}
function plume(silver){
  grass(355,0x283c28,silver?0x99a953:0xb9a845,305,.86,141);
  for(let i=0;i<(silver?15:36);i++){
    const x=rand(94,415),t=(x-256)*.0033+rand(-.33,.33),h=rand(157,360);
    const u=x+Math.sin(t)*rand(28,115),v=489-h;
    const color=silver?0xfff3d7:0xedce81;
    curve(x,499,x+17,v+h*.27,u,v,1.63,hue(0x495327,color,.48));
    const len=rand(54,104);
    for(let j=0;j<39;j++) {
      const f=j/39,dx=Math.sin(t+f*.292),dy=Math.cos(t+f*.292);
      const a=u+len*f*dx,b=v-len*f*dy;
      const count=silver?2:1;
      for(let q=0;q<count;q++){
        const tilt=t+rand(-.56,.64),c=hue(silver?0x998e75:0x998035,color,rand(.233,1.13));
        oval(a+rand(-3,3),b+rand(-3,3),tilt,rand(.64,2.87),rand(5,17),c);
      }
    }
  }
  grass(97,0x354324,0xa1b258,187,1.1,137);
}
function stem(x,y,height,dir,leaves=4) {
  const a=x-dir*height,b=y+height;
  const u=.65*a+.35*x+rand(-22,22),v=y+height*.43;
  curve(a,b,u,v,x,y,rand(1.3,2.65),hue(0x244629,0x96ae51,rnd()));
  for(let i=0;i<leaves;i++){
    const t=rand(.113,.958);
    const q=(1-t)*(1-t),r=2*t*(1-t);
    const l=rand(14,41);
    leaf(a*q+r*u+x*t*t,b*q+r*v+y*t*t,(i%2?1:-1)*rand(.75,1.4),l,l*rand(.13,.32),hue(0x1d421f,0x779738,rnd()),0,true);
  }
}
function verbena(dense) {
  grass(dense?162:94,0x223f21,0x819b41,dense?335:217,.86,151);
  const heads=[];
  for(let i=0;i<(dense?32:10);i++) {
    const x=rand(63,448),y=rand(74,dense?330:225);
    stem(x,y,506-y,(x-256)/1493+rand(-.075,.075),dense?9:5);
    for(let j=0;j<4;j++){
      const u=x+rand(-38,36),v=y+rand(-33,16);
      const r=rand(9,20)*(dense?1.12:.85);
      line(x,y+17,u,v,1.61,'#537439');
      heads.push([u,v,r,rnd()]);
    }
  }
  for(const [u,v,r,t] of heads.sort((a,b)=>a[1]-b[1])){
    oval(u,v,0,r*.82,r*.49,'#542e6b');
    for(let j=0;j<38;j++){
      const q=rand(-.97,.97),k=rand(-.7,.36)*Math.sqrt(1-q*q);
      const x=u+r*q,y=v+r*k;
      const s=rand(.47,.96)-k*.38+t*.13;
      const c=hue(0x412360,pick([0xc891e6,0xa788ee,0xf5aad7,0xbb9aee]),s);
      const l=rand(1,3.72);
      oval(x,y,q,l,l*.87,c);
      if(j%6===0)oval(x,y,0,.85,.86,'#ffebd8');
    }
  }
}
function composite(x,y,r,scale,base,tip,n,poppy=false){
  // Petal folds are individually tinted, with a separate ring of pollen
  // and a pale throat on blue flowers. No icons or baked silhouettes.
  const phase=rand(0,tau);
  for(let j=0;j<n;j++){
    const a=phase+j*tau/n+rand(-.12,.12);
    const u=x+Math.sin(a)*r*.48,v=y+Math.cos(a)*r*scale*.49;
    const t=hue(base,tip,rand(.14,.89));
    const w=n===5?.464:.593;
    oval(u,v,-a,r*w,r*.61*scale,t);
    if(poppy){
      oval(u+Math.sin(a+.67)*r*.168,v+Math.cos(a+.67)*r*.19,-a-.18,r*.374,r*.532*scale,hue(base,tip,rand(.52,.97)));
      for(let k=0;k<6;k++){
        const q=a+rand(-.639,.638);
        line(x,y,x+Math.sin(q)*r*.893,y+Math.cos(q)*r*scale*.877,.83,hue(base,tip,rand(.21,.67)));
      }
    }else{
      oval((u+x)/2,(v+y)/2,-a,r*.141,r*.299*scale,'#f6f2d7');
    }
  }
  const core=poppy?'#552b21':'#c6a959';
  oval(x,y,0,r*.222,r*.246*scale,core);
  for(let j=0;j<9;j++)oval(x+Math.sin(j*2.399)*r*.223,y+Math.cos(j*2.399)*r*.19*scale,0,r*.046,r*.048,poppy?'#edb524':'#483c35');
}
function forbs(type) {
  const blue=type===10,poppy=type===11||type===12,newBed=type===15;
  const n=blue?124:type===11?6:type===12?17:newBed?106:53;
  grass(blue||newBed?364:202,0x163d24,0x76a948,blue||newBed?399:285,.75,148);
  const flowers=[];
  for(let i=0;i<n;i++){
    const x=rand(51,460),y=rand(56,poppy?299:409);
    stem(x,y,508-y,(x-256)*.00079,poppy?7:9);
    const color=blue?pick([[0x5671ca,0xb5e4fa],[0x4698e6,0xc6ecff],[0x518dde,0xaccaff]]):
      poppy?pick([[0xb92219,0xff7655],[0xf38314,0xffec75],[0xca2743,0xff9b97],[0xe54924,0xffae6e],[0xcc1b21,0xfb534a]]):
      newBed?pick([[0xb42840,0xff6776],[0xec4d6c,0xfda9b1],[0xe99d7a,0xfff1cf]]):
      pick([[0xd68e15,0xffec55],[0xf6c932,0xfff4a1]]);
    const r=blue?rand(8,18):type===11?rand(26,44):type===12?rand(13,25):newBed?rand(12,23):rand(5,11);
    flowers.push([x,y,r,rand(.61,1),...color,poppy?4:5,poppy]);
  }
  for(const args of flowers.sort((a,b)=>a[1]-b[1]))composite(...args);
}
const tiles=[];
for(let i=0;i<N*N;i++){
  svg=[];
  if(i<=5)bough(i);
  else if(i===6||i===13)plume(i===13);
  else if(i===7)grass(623,0x214925,0x9fbc53,436,1.45,137);
  else if(i===8||i===9)verbena(i===9);
  else forbs(i);
  const body='<svg xmlns="http://www.w3.org/2000/svg" width="'+(px*2)+'" height="'+(px*2)+'" viewBox="0 0 512 512"><g transform="translate(14 13) scale(.946)" stroke-linecap="round">'+svg.join('')+'</g></svg>';
  const input=await sharp(Buffer.from(body)).resize(px,px).png().toBuffer();
  tiles.push({input,left:i%N*px,top:Math.floor(i/N)*px});
}
await sharp({create:{width:px*N,height:px*N,channels:4,background:'#00000000'}})
  .composite(tiles).png({compressionLevel:9,palette:true,colours:256,effort:5,dither:.25}).toFile(dest);
console.log('West Bund, '+tiles.length+' botanical cutouts, '+statSync(dest).size+' bytes');
