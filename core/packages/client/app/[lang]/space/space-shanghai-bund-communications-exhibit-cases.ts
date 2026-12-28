import * as THREE from 'three';
import { onFace, type Face } from './space-shanghai-block';
import { at, both, frame } from './space-shanghai-bund-communications-hall-kit';
import { side, turn, type Mat, type Museum } from './space-shanghai-bund-communications-exhibit-kit';
import { title } from './space-shanghai-bund-communications-exhibit-letters';

function cover(k:Museum,f:Face,y:number,w:number,h:number,t:number,back:Mat) {
  const {box,sheet,tile,m}=k;
  box(f,0,y,-.011,w,h,.029,back);
  sheet(f,0,y,-t,w,h,m.glass);
  tile(f,0,y+h,-t/2,w,t,m.glass);
  tile(f,0,y,-t/2,w,t,m.glass,true);
  for(const sign of both) {
    box(f,sign*w*.5,y,-t,.006,h,.007,m.zinc);
    const sideFace=frame(f,sign*w*.5,-t/2,sign*side);
    sheet(sideFace,0,y,0,t,h,m.glass);
  }
  for(const v of [y,y+h])box(f,0,v,-t,w,.006,.008,m.zinc);
}

function mailbox(k:Museum,f:Face) {
  const {box,sheet,ring,m}=k;
  cover(k,f,1.014,.637,.719,.198,m.red);
  // Xu Hu's service mailbox. Recess the slot between the two plank
  // doors and their rain lip. Only the short object name is lettered.
  box(f,0,1.082,-.069,.479,.581,.081,m.bronze);
  for(const sign of both) {
    box(f,.111*sign,1.092,-.109,.218,.512,.037,m.oak);
    box(f,.189*sign,1.602,-.117,.065,.039,.021,m.oak);
    for(const y of [1.147,1.569])ring(f,.183*sign,y,-.13,.007,.008,m.bronze,7);
  }
  box(f,0,1.641,-.092,.523,.035,.125,m.oak);
  sheet(f,0,1.601,-.119,.303,.036,m.shadow);
  title(k,f,0,1.399,-.131,.178,m.bronze,'mail');
  for(let j=0;j<6;j++) {
    const y=j<2?1.53-.036*j:1.302-.034*(j-2);
    for(let i=0;i<9;i++) {
      const w=.014+.013*Math.abs(Math.cos(17*i+j));
      sheet(f,(i-4)*.037,y,-.132,w,.006,m.bronze);
    }
  }
  box(f,-.216,1.393,-.137,.112,.033,.019,m.zinc);
  box(f,-.262,1.389,-.149,.06,.046,.011,m.bronze);
  ring(f,-.264,1.411,-.163,.011,.012,m.gold,9);
  for(const y of [1.177,1.543])box(f,.221,y,-.13,.024,.047,.015,m.zinc);
}

function gauge(k:Museum,f:Face) {
  const {box,round,ring,stroke,m,g}=k;
  cover(k,f,.846,.749,1.04,.193,m.white);
  // Two columns of six plunger rings, a dial bore gauge and the separate
  // protractor. The dial body projects behind the clear acrylic cover.
  for(let j=0;j<6;j++)for(let i=0;i<2;i++) {
    const x=-.259+.151*i,y=1.745-.098*j,r=.035-(j>=3?.006:.001)-.006*i;
    onFace(g,f,new THREE.TorusGeometry(r,.0037,4,12).translate(x,y,.041),m.zinc);
    ring(f,x,y,-.037,r+.001,.004,m.steel,12);
  }
  const x=.207,y=1.616;
  onFace(g,f,new THREE.CylinderGeometry(.086,.091,.038,22).rotateX(Math.PI/2).translate(x,y,.086),m.zinc);
  ring(f,x,y,-.108,.082,.09,m.pale,22);
  ring(f,x,y,-.11,.077,.003,m.shadow,22);
  for(let j=0;j<31;j++) {
    const a=(j*.059-.88)*Math.PI,c=Math.cos(a),s=Math.sin(a),r=j%5===0?.052:.062;
    stroke(f,x+r*s,y+r*c,x+.071*s,y+.071*c,-.114,.002,m.steel);
  }
  ring(f,x,y,-.117,.009,.011,m.shadow,8);
  stroke(f,x-.024,y-.026,x+.046,y+.041,-.116,.004,m.shadow);
  round(f,x,1.716,-.08,.013,.033,m.zinc,.016,9);
  round(f,x,.993,-.079,.012,.553,m.zinc,.014,9);
  round(f,x,1.238,-.079,.021,.244,m.steel,.024,9);
  box(f,x,.992,-.079,.089,.017,.019,m.zinc);
  box(f,x+.027,1.411,-.079,.046,.019,.024,m.shadow);
  const a=-.144,b=.985;
  ring(f,a,b,-.066,.206,.113,m.zinc,26,.31,2.831);
  ring(f,a,b,-.069,.188,.003,m.steel,26,.36,2.782);
  for(let i=0;i<=16;i++) {
    const t=.425+i*.143,c=Math.cos(t),s=Math.sin(t),r=i%4===0?.158:.17;
    stroke(f,a+.187*c,b+.187*s,a+r*c,b+r*s,-.07,.002,m.bronze);
  }
  box(f,a,1.003,-.082,.023,.187,.024,m.zinc);
  box(f,a-.073,.998,-.082,.172,.021,.018,m.zinc);
  ring(f,a,1.113,-.096,.022,.023,m.steel,9);
  ring(f,a,1.113,-.099,.014,.016,m.zinc,9);
}

function yoke(k:Museum,f:Face) {
  const {box,g,ring,m}=k;
  cover(k,f,.681,.576,1.337,.124,m.pale);
  // The small bamboo shoulder pole is shown open with its hinge exposed.
  const p=(i:number)=>at(f,(i-6)*.0206+.027*Math.cos((i-6)*.467),.771+.0951*i,-.058);
  for(let i=0;i<12;i++)g.beam(p(i),p(i+1),.048,m.maple,.076);
  for(const y of [.839,1.046,1.647,1.846]) {
    const t=(y-.771)/.0951,x=(t-6)*.0206+.027*Math.cos((t-6)*.467);
    box(f,x,y,-.058,.083,.014,.063,m.oak);
  }
  box(f,.027,1.298,-.077,.078,.09,.041,m.zinc);
  for(const dx of [-.018,.018])for(const dy of [1.32,1.366])ring(f,.027+dx,dy,-.103,.006,.008,m.steel,7);
  box(f,.027,1.338,-.103,.092,.011,.012,m.bronze);
}

function medals(k:Museum,f:Face) {
  const {box,sheet,ring,tri,quad,m}=k;
  cover(k,f,.523,4.928,1.627,.215,m.red);
  for(const s of both)box(f,s*2.453,.485,-.116,.041,1.71,.24,m.bronze);
  for(const y of [.482,2.148])box(f,0,y,-.116,4.98,.048,.243,m.bronze);
  box(f,0,2.126,-.174,4.826,.023,.044,m.opal);
  // A compact three-row layout for Bao Qifan's 67 awards. The inventory
  // is documented. Ribbons and faces use intentionally simplified relief.
  for(let row=0;row<3;row++) {
    const n=row===1?23:22,y=.776+.493*row;
    for(let i=0;i<n;i++) {
      const x=(i+.5-n/2)*.198,r=.052+((i+row*3)%5)*.003;
      const p=(u:number,v:number,t=.06)=>at(f,x+u,y+v,-t);
      const ribbon=(i+row)%5===0?m.blue:(i+row)%7===2?m.sage:m.ruby;
      const cast=(i*7+row)%4===0?m.zinc:m.gold;
      quad(p(-.032,.064),p(.033,.064),p(.06,.213),p(-.059,.213),ribbon);
      for(const s of both)sheet(f,x+.022*s,y+.083,-.064,.006,.131,m.gold);
      sheet(f,x,y+.192,-.071,.123,.012,cast);
      ring(f,x,y+.062,-.069,.023,.008,cast,9);
      if(i%3===0) {
        for(let j=0;j<7;j++) {
          const a=j*2*Math.PI/7;
          tri(p(r*.81*Math.cos(a-.385),r*.81*Math.sin(a-.385),.08),p(r*1.29*Math.cos(a),r*1.29*Math.sin(a),.08),p(r*.81*Math.cos(a+.385),r*.81*Math.sin(a+.385),.08),cast);
        }
      }
      ring(f,x,y,-.084,r,r,cast,13);
      ring(f,x,y,-.088,r*.747,r*.748,(i+3*row)%4===1?m.red:m.bronze,11);
      ring(f,x,y,-.091,r*.494,r*.512,cast,10);
      sheet(f,x,y-.152,-.044,.121,.044,m.pale);
      sheet(f,x,y-.131,-.046,.082,.005,m.bronze);
    }
  }
}

export function artifacts(k:Museum) {
  const f=k.entry;
  mailbox(k,frame(f,-6.441,12.066,Math.PI));
  gauge(k,frame(f,-3.963,14.045,-side));
  yoke(k,frame(f,-5.503,14.837));
  medals(k,frame(f,1.035,turn));
}
