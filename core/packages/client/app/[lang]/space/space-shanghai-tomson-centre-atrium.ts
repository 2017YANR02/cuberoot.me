import { east, north, west, hall, balcony, ceiling, both, pi, type TomsonCentre } from './space-shanghai-tomson-centre-kit';
import { pottedTree } from './space-shanghai-tomson-centre-garden';
import type { Vec3 } from './space-state';

function colonnade(s: TomsonCentre) {
  const {m,disc,box} = s;
  for(const side of both){
    for(const [x,z,r] of [[4.413,-2.957,.824],[8.227,-2.957,.824],[14.965,-5.323,.648],[15.02,-14.417,.637],[10.427,-20.277,.621]]){
      const u=side*x, end=balcony-.661;
      disc(m.sand,u,(hall+end)/2,z,r,end-hall,16,r,false);
      disc(m.ink,u,hall+.096,z,r+.115,.193,16);
      disc(m.brass,u,end-.27,z,r+.211,.373,16,r+.011,false);
      disc(m.gold,u,end-.067,z,r+.235,.081,16,r+.227,false);
      const big=x<10;
      const top=ceiling-(big?.861:.426);
      disc(m.sand,u,(balcony+top)/2,z,r,top-balcony,18,r,false);
      disc(m.ink,u,balcony+.081,z,r+.066,.172,16);
      disc(m.brass,u,top-.093,z,r+.057,.186,18,r+.053,false);
      const rr=big?r+.486:r+.297;
      disc(m.brass,u,(top+ceiling)/2,z,rr,ceiling-top,20,r+.082,false);
      disc(m.gold,u,top+.14,z,r+.165,.055,18,r+.15,false);
      disc(m.wall,u,ceiling-.07,z,rr+.296,.199,20);
    }
    for(const x of [13.073,16.29]) {
      box(m.wall,side*x,ceiling-.117,-12.39,.175,.279,13.62);
      box(m.brass,side*x,ceiling-.197,-12.39,.197,.038,13.64);
    }
    for(const x of [3.631,7.026,11.363,15.41]){
      for (const z of [-17.54,-11.872,-6.327]){
        disc(m.ink,side*x,ceiling-.031,z,.13,.066,8);
        disc(m.lamp,side*x,ceiling-.066,z,.093,.019,8);
      }
    }
    for (const u of [2.39,7.57,12.071]){
      box(m.sill,side*u,ceiling-.011,-18.35,1.721,.052,.159);
      box(m.steel,side*u,ceiling-.045,-18.35,1.71,.039,.037);
    }
  }

  box(m.sand,0,(balcony+ceiling)/2,4.158,11.321,ceiling-balcony,.307);
  // Lit recessed moulding over the flowers and a scalloped plaster cove
  // above the broad capitals on the second-floor landing.
  for(const side of both) {
    box(m.wall,side*6.33,ceiling-.076,-4.884,13.02,.155,.23);
    box(m.flush,side*6.33,ceiling-.179,-4.807,12.93,.03,.055);
  }
  for(const [r,d,h] of [[2.641,.243,.109],[1.982,.091,.124],[1.865,.042,.142]]){
    disc(m.wall,0,ceiling-h+.051,-13.285,r,.134,32,r,false);
    for(let i=0;i<32;i++){
      const p=(n:number,q:number):Vec3=>[q*Math.cos(n*pi/16),ceiling-h-.017,-13.285+q*Math.sin(n*pi/16)];
      const b=d<.05?m.flush:m.wall;
      b.quad(p(i,r-d),p(i,r),p(i+1,r),p(i+1,r-d));
    }
  }
  disc(m.lamp,0,ceiling-.079,-13.285,.523,.164,24);
  disc(m.gold,0,ceiling-.151,-13.285,.537,.04,24,.511,false);
}

function flowers(s: TomsonCentre) {
  const {m,disc,band}=s;
  const z=-13.285, y=hall+.859;
  band(m.chocolate,0,hall+.009,z,2.509,.075,42);
  band(m.ink,0,hall+.011,z,2.031,.042,38);
  disc(m.walnut,0,hall+.415,z,.169,.83,12,.266);
  disc(m.ink,0,hall+.052,z,.533,.104,16,.594);
  disc(m.sand,0,y-.037,z,1.007,.074,24,.971);
  disc(m.brass,0,y-.03,z,1.012,.023,24,1.009,false);
  disc(m.blue,0,y+.301,z,.173,.563,12,.092);
  disc(m.gold,0,y+.591,z,.181,.029,12,.169);
  for(let i=0;i<39;i++){
    const a=2.39996*i, c=Math.cos(a), sn=Math.sin(a), tall=i<9;
    const r=tall?.057+.017*i:.249+.011*(i-9), h=tall?.891-.018*i:.479-.009*(i-9);
    const x=r*c, v=z+r*sn;
    const stem:Vec3=tall?[0,y+.574,z]:[c*.199,y+.033,z+sn*.199];
    const tip:Vec3=[x,y+h,v];
    m.leaf.strut(stem,tip,.017);
    const mat=[m.scarlet,m.cream,m.blue,m.scarlet,m.gold][i%5];
    for(let k=0;k<5;k++){
      const q=(j:number,w:number):Vec3=>[x+w*Math.cos(a+j*2*pi/5),y+h+.051+(j%1)*.071,v+w*Math.sin(a+j*2*pi/5)];
      mat.triangle(tip,q(k+.333,.079),q(k,.055));
      mat.triangle(tip,q(k+1,.055),q(k+.333,.079));
    }
    const l:Vec3=[c*.713,y+.052,z+sn*.713];
    m.leaf.triangle(stem,[c*.433-sn*.077,y+.167,z+sn*.433+c*.077],l);
    m.leaf.triangle(stem,[c*.433+sn*.077,y+.167,z+sn*.433-c*.077],l);
  }
}

function counter(s: TomsonCentre) {
  const {m,box,disc,plate,panel}=s;
  const x=-16.182;
  box(m.walnut,x,hall+.516,-9.689,.862,1.031,5.077);
  box(m.ink,x,hall+1.058,-9.689,1.04,.099,5.087);
  for(const side of both){
    disc(m.ink,x,hall+1.054,-9.689+side*2.532,.517,.094,14);
    disc(m.walnut,x,hall+.509,-9.689+side*2.532,.428,1.017,14);
  }
  box(m.brass,x+.446,hall+.935,-9.689,.039,.037,5.172);
  for(const dz of [-1.139,1.139]){
    box(m.shadow,x-.235,hall+1.344,-9.689+dz,.072,.392,.629);
    box(m.steel,x-.235,hall+1.168,-9.689+dz,.22,.141,.19);
  }
  panel(m.gold,east,9.692,3.078,x-1.621,4.135,1.456,.06);
  plate(m.sand,east,7.657,11.734,2.384,3.768,x-1.577);
  for(let j=0;j<22;j++){
    const u=7.811+j*.177, h=.298+.244*Math.sin(j*.72)+.267*Math.sin(j*.49)**2;
    plate(j%3===0?m.red:m.chocolate,east,u,u+.114,2.581,2.681+h,x-1.565);
  }
  // The side shop is a shallow display, not a second walk-through lobby.
  panel(m.scarlet,west,-9.688,hall+1.458,-17.754,6.87,2.91,.224);
  panel(m.ink,west,-9.688,hall+3.251,-17.727,6.926,.695,.29);
  s.label(m.lamp,west,'sunstore',[-9.688,hall+3.216,-17.56],2.698,.391);
  for(const side of both) {
    const u=-9.688+side*1.579;
    plate(m.lamp,west,u-1.496,u+1.496,hall+.36,hall+2.559,-17.618);
    for(let j=0;j<4;j++){
      const y=hall+.479+j*.409;
      panel(m.walnut,west,u,y,-17.544,2.842,.068,.093);
      for(let i=0;i<9;i++){
        const x=u-1.247+i*.31;
        plate([m.blue,m.scarlet,m.leaf,m.cream,m.gold][(j+3*i)%5],west,x,x+.244,y+.03,y+.22+.04*((i+j)%3),-17.554);
      }
    }
    plate(m.clear,west,u-1.5,u+1.5,hall+.274,hall+2.67,-17.44);
  }
}

export function tomsonAtrium(s: TomsonCentre) {
  const {m,box,plate}=s;
  colonnade(s);
  flowers(s);
  counter(s);
  for (const side of both) {
    pottedTree(s,side*7.331,hall,-9.143,1.545);
    pottedTree(s,side*1.836,balcony,-6.435,1.211);
    pottedTree(s,side*10.846,balcony,-3.736,1.168);
    box(m.chocolate,side*8.071,7.415,3.977,2.814,4.001,.171);
    box(m.brass,side*8.071,8.724,3.861,2.957,.156,.296);
    for(const t of both) {
      plate(m.walnut,north,side*8.071+t*.546-.515,side*8.071+t*.546+.515,5.424,8.588,-3.842);
      box(m.gold,side*8.071+t*.071,6.536,3.812,.044,.448,.078);
    }
    for(const u of [4.077,12.371]) {
      box(m.gold,side*u,7.728,3.874,2.512,1.586,.086);
      box(m.cream,side*u,7.728,3.819,2.336,1.405,.04);
      for(let j=0;j<5;j++){
        const dx=(j-2)*.393, h=.317+.58*Math.sin(j*.933)**2;
        box(j%2===0?m.ink:m.chocolate,side*u+dx,7.173+h/2,3.783,.288,h,.044);
      }
    }
  }
}
