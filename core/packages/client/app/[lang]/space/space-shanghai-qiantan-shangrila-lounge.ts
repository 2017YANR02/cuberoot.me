import * as THREE from 'three';
import type { Face, Plan } from './space-shanghai-block';
import { at, pair, pi, samples, tools, type ShangriLa } from './space-shanghai-qiantan-shangrila-kit';

function stool(k:ShangriLa,f:Face) {
  const {m}=k,{plate,rod,box,strip}=tools(k,f);
  for(const s of pair) {
    for(const v of pair)rod(m.dark,[s*.248,.012,v*.249],[s*.207,.701,v*.186],.047);
    rod(m.champagne,[s*.236,.263,-.222],[s*.236,.263,.213],.026);
  }
  rod(m.champagne,[-.229,.269,-.226],[.228,.269,-.226],.028);
  box(m.saddle,[0,.747,.004],[.527,.127,.504],.047);
  const arc=(r:number):Plan=>samples(10,t=>[r*Math.cos(t*pi),r*Math.sin(t*pi)-.032]);
  const top=arc(.296), bottom=arc(.243);
  for(let i=0;i<=10;i++){
    const [x,z]=bottom[i], [u,v]=top[i];
    rod(m.champagne,[x,.768,z],[u,1.054,v],.013);
  }
  plate(m.dark,[...top,...arc(.259).reverse()],1.102,.074);
  strip(m.saddle,arc(.273),.973,1.031);
}

function lamp(k: ShangriLa,f:Face) {
  const {m}=k,{drum,rod,solid}=tools(k,f);
  for(const x of [-.071,.071]) rod(m.champagne,[x,0,0],[x,4.251,0],.013);
  drum(m.champagne,[0,.047,0],.084,.074,.216,12);
  drum(m.light,[0,-.21,0],.096,.481,.093,12);
  drum(m.champagne,[0,-.451,0],.061,.041,.049,10);
  solid(m.champagne,[0,-.501,0],new THREE.TorusGeometry(.043,.008,4,10));
  for(const s of pair) rod(m.champagne,[s*.127,-.428,0],[s*.127,.014,0],.013);
}

export function coffeeCorner(k: ShangriLa,f: Face) {
  const {m}=k, {box,rod,drum,orb,solid}=tools(k,f);
  // Counter A looks diagonally through the glazed northern frontage.
  // Counter B sits below the open black double ring.
  box(m.dark,[1.23,.53,0],[8.849,1.059,1.13]);
  box(m.marble,[1.23,1.105,0],[8.946,.118,1.23]);
  for (const x of [-3.18,5.64])box(m.marble,[x,.528,0],[.119,1.089,1.217]);
  box(m.champagne,[1.23,.089,.576],[8.755,.058,.031]);
  for(let i=0;i<32;i++)box(m.walnut,[-3.06+i*.273,.608,.57],[.012,.861,.017]);
  for(let j=0;j<4;j++)box(m.oak,[1.23,.233+.231*j,.578],[8.73,.012,.013]);
  for(let i=0;i<7;i++) {
    const x=-1.918+i*1.131;
    stool(k,at(f,x,0,1.149));
    lamp(k,at(f,x,3.261,.081));
    if(i%2===1){
      drum(m.cotton,[x,1.174,.338],.126,.025,.093,11);
      drum(m.ivory,[x,1.232,.338],.071,.113,.041,12);
      drum(m.dark,[x,1.291,.338],.059,.009,.063,12);
      solid(m.ivory,[x+.068,1.242,.338],new THREE.TorusGeometry(.032,.008,4,8));
    }
  }
  for(let i=0;i<16;i++) {
    const x=-2.511+i*.504;
    const alternating=i%2?.417:-.417;
    box(m.walnut,[x,.013,1.473+alternating],[.158,.024,.637],0,pi*.25);
    box(m.walnut,[x,.013,1.473-alternating],[.158,.024,.637],0,-pi*.25);
  }
  box(m.walnut,[1.136,.52,-2.91],[8.853,1.015,.819]);
  box(m.marble,[1.136,1.058,-2.91],[8.883,.076,.843]);
  box(m.dark,[1.136,2.369,-3.249],[8.857,2.587,.12]);
  for(const h of [1.843,2.454,3.128]) {
    box(m.oak,[1.136,h,-3.061],[8.806,.047,.376]);
    box(m.light,[1.136,h-.049,-3.024],[8.682,.027,.138]);
    for(let i=0;i<9;i++) {
      const x=-2.589+i*.94;
      const color=[m.sage,m.cotton,m.champagne,m.terracotta][(i+Math.round(h*4))%4];
      drum(color,[x,h+.148,-3.051],.077,.252,.096,9);
      drum(color,[x,h+.324,-3.051],.029,.107,.047,8);
      drum(m.champagne,[x,h+.387,-3.051],.031,.026,.032,8);
    }
  }
  const machine=(x:number,z:number)=>{
    box(m.dark,[x,1.522,z-.076],[.657,.715,.382],.056);
    box(m.metal,[x,1.785,z+.169],[.671,.194,.246],.043);
    box(m.chrome,[x,1.192,z+.161],[.642,.057,.28]);
    for(const u of [-.169,.169]) {
      drum(m.chrome,[x+u,1.623,z+.154],.051,.143,.042,10);
      drum(m.ivory,[x+u,1.291,z+.181],.07,.132,.044,11);
    }
  };
  machine(4.911,-.061);
  machine(-2.772,-.069);
  const x=-5.402, z=-1.68;
  drum(m.walnut,[x,.525,z],1.477,1.047,1.394,24);
  drum(m.marble,[x,1.084,z],1.558,.096,1.554,24);
  drum(m.dark,[x,1.209,z],.557,.244,.714,18);
  for(const [r,h] of [[1.69,3.22],[1.718,4.19],[2.208,4.701],[2.224,5.891],[2.07,5.71]]) {
    solid(m.dark,[x,h,z],new THREE.TorusGeometry(r,.042,5,32).rotateX(pi/2));
  }
  for(let i=0;i<29;i++) {
    const a=2*pi*i/29;
    const offset=(r:number)=>[x+r*Math.cos(a),z+r*Math.sin(a)] as const;
    const [u,v]=offset(1.69), [p,q]=offset(2.19);
    rod(m.dark,[p,4.691,q],[p,5.895,q],.021);
    rod(m.dark,[u,3.22,v],[u,4.189,v],.019);
    if (i%3===0) {
      rod(m.metal,[u,3.223,v],[u,7.289,v],.032);
      rod(m.metal,[u,3.226,v],[u,2.481,v],.012);
      orb(m.light,[u,2.377,v],[.115,.115,.115],8);
    }
    if(i%2===0) drum(m.light,[u,3.09,v],.052,.19,.068,8);
  }
}

function club(k: ShangriLa,f:Face) {
  const {m}=k,{box,rod,strip,plate}=tools(k,f);
  for (const s of pair) {
    for (const t of pair)rod(m.dark,[s*.269,.019,t*.239],[s*.235,.391,t*.202],.034);
    rod(m.walnut,[s*.231,.373,-.177],[s*.35,.616,-.192],.04);
    rod(m.walnut,[s*.35,.616,-.192],[s*.328,.658,.171],.04);
  }
  box(m.saddle,[0,.412,.012],[.619,.122,.531],.055);
  const arch=(r:number)=>samples(10,t=>[r*Math.cos(pi*t),.042+r*.789*Math.sin(pi*t)]);
  strip(m.saddle,arch(.322),.446,.801);
  strip(m.saddle,arch(.283).reverse(),.446,.801);
  plate(m.walnut,[...arch(.338),...arch(.278).reverse()],.814,.033);
}

export function library(k: ShangriLa,f: Face) {
  const {m}=k,{box,drum,rod,orb}=tools(k,f);
  box(m.oak,[0,3.211,.214],[16.632,6.382,.416]);
  box(m.fabric,[0,.733,1.142],[13.212,1.003,.376],.078);
  box(m.saddle,[0,.379,1.491],[13.208,.354,.674],.063);
  for(let i=0;i<18;i++) {
    const x=.72*(i-8.5);
    box(m.dark,[x,1.316,.97],[.05,1.12,.152]);
    if (i%2)box(m.fabric,[x,.819,1.334],[.419,.379,.166],.081);
  }
  for(const x of [-6.34,-4.32,-2.18,2.18,4.32,6.34])box(m.dark,[x,3.78,.588],[.065,4.723,.512]);
  for(const y of [1.503,2.219,3.023,3.852,5.418]) {
    box(m.walnut,[0,y,.651],[12.662,.052,.472]);
    box(m.light,[0,y-.058,.707],[12.541,.032,.164]);
  }
  for(const s of pair) {
    for(let i=0;i<8;i++) {
      const x=s*(2.571+.467*i), y=[1.536,2.245,3.053][i%3];
      if(i%2===1) {
        for(let j=0;j<5;j++) {
          const h=.237+.027*((i*j+1)%5);
          box([m.ivory,m.sage,m.terracotta,m.champagne][(j+i)%4],[x+.063*(j-2),y+h/2,.647],[.056,h,.21]);
        }
      } else {
        drum(m.ivory,[x,y+.127,.644],.112,.242,.084,10);
        drum(m.sage,[x,y+.293,.644],.031,.102,.114,10);
        rod(m.champagne,[x,y+.353,.644],[x+.158,y+.594,.626],.012);
        orb(m.pink,[x+.158,y+.594,.626],[.082,.065,.069],7);
      }
    }
  }
  box(m.dark,[0,4.295,.786],[4.318,3.295,.235]);
  box(m.champagne,[0,4.282,.941],[4.16,3.172,.085]);
  for(let j=0;j<37;j++) {
    const a=2.393*j, r=1.449*Math.sqrt((j+.051)/37);
    const x=r*Math.cos(a)*1.21,y=4.31+r*Math.sin(a);
    orb(j%3===0?m.light:m.ivory,[x,y,1.014],[.117,.074,.044],6);
    rod(m.oak,[x,y,1.021],[x+.171*Math.sin(a),y+.118,1.021],.017);
  }
  for(let i=0;i<5;i++) {
    const x=(i-2)*2.526;
    drum(m.dark,[x,.316,2.47],.085,.609,.249,12);
    drum(m.champagne,[x,.633,2.47],.493,.033,.494,21);
    drum(m.marble,[x,.674,2.47],.488,.056,.489,21);
    drum(m.ivory,[x,.789,2.47],.046,.182,.084,10);
    orb(m.pink,[x,.914,2.47],[.115,.096,.105],7);
    club(k,at(f,x,0,3.481,i*.119-.22));
  }
  for(const sign of pair){
    const x=sign*9.437,z=3.31;
    drum(m.marble,[x,.349,z],.469,.701,.363,13);
    drum(m.plant,[x,.722,z],.43,.12,.427,12);
    for(let i=0;i<9;i++){
      const a=i*2.39,u=x+.58*Math.sin(a),v=z+.581*Math.cos(a),h=1.16+.127*i;
      rod(m.plant,[x,.714,z],[u,h,v],.027);
      orb(i%3?m.sage:m.meadow,[u,h,v],[.321,.316,.181],7);
      orb(i%2?m.pink:m.ivory,[u,h+.171,v],[.104,.135,.121],7);
    }
  }
}
