import { type Face, planPoint, roundedPlan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { circle, frame, seq, signs, type Finish, type Hotel } from './space-shanghai-bund-banyan-kit';

export function bamboo(k: Hotel,f: Face,width: number,h: number,stems: number) {
  const {m,beam,quad}=k;
  for (let i=0;i<stems;i++) {
    const x=((i+.5)/stems-.5)*width,z=.168*Math.cos(2.4*i);
    const height=h*(.61+.375*Math.sin(.76*i+.8)**2);
    const u=.255*Math.sin(i*7.3+.4),v=.19*Math.sin(i*.73+.1);
    const at=(t:number):Vec3=>[x+u*t,height*t,z+v*t];
    const mat=i%3===0?m.leaf:m.sage;
    beam(f,at(0),at(1),.039,mat);
    for(let j=0;j<5;j++) {
      const [a,y,b]=at(.3+.163*j),side=(i+j)%2===0?-1:1;
      const twig=frame(f,a,b,2.4*j+i*1.679,y);
      const r=.364+.092*Math.cos(i+j);
      for(let n=0;n<4;n++) {
        const s=frame(twig,0,0,n*1.37+.1*side);
        const high=.012+.303*Math.sin(j*4.1+i+n*2);
        const l=r*(.91+n*.27);
        quad((j+n)%3===1?m.sage:m.leaf,s(0,0),s(l*.49,.167+high*.46,-.09),
          s(l,high,.052),s(l*.51,.164+high*.52,.066));
      }
    }
  }
}

export function planter(k: Hotel,f: Face,r: number,h: number,n=18) {
  const {m,turn,drum,quad}=k;
  const pot=r*1.49;
  turn(f,0,0,0,[[r*.67,.006],[r*.815,.074],[r,pot-.029],[r*.873,pot]],m.cane,10);
  drum(f,0,pot-.024,0,r*.878,.036,m.dark,r*.878,10);
  for(let i=0;i<n;i++) {
    const stem=frame(f,0,0,i*2.4,pot-.047),v=r*(.23+(i%4)*.127);
    const y=h*(.341+.649*(.5+.5*Math.cos(1.332*i)));
    const u=r*(1.167+.73*Math.sin(2.09*i)),d=r*.217;
    const tip=stem(u,y*.694),base=stem(v,0);
    const a=stem(v+.39*(u-v),y*.684,-d),b=stem(v+.394*(u-v),y*.692,d);
    const bend=stem(u*.78+v*.22,y*.873,-d*.087);
    const l=stem(u*.845+v*.155,y*.753,-d*.893),q=stem(u*.853+v*.147,y*.76,d*.921);
    const mat=i%4===0?m.sage:m.leaf;
    quad(mat,base,a,l,bend);
    quad(mat,bend,q,b,base);
    quad(mat,l,tip,q,bend);
  }
}

// Small flowering branches, scaling from a tray on the vanity to the
// large arrangement on the check-in counter. Keep the stems in the vase.
export function orchid(k: Hotel,f: Face,scale: number,petal: Finish) {
  const {m,turn,beam,quad}=k,r=.086*scale;
  turn(f,0,0,0,[[.63*r,.001],[r,.36*r],[r,1.63*r],[.58*r,2.17*r],[.56*r,2.47*r]],m.jade,10);
  for(let j=0;j<3;j++){
    const branch=frame(f,0,0,j*2.11);
    const y=r*(4.72+1.12*j),l=r*(.93+.521*j);
    beam(branch,[0,r*2.28,0],[l,y,0],.009*scale,m.leaf);
    for(let i=0;i<5;i++){
      const a=i*circle/5,b=(i+1)*circle/5;
      const blossom=frame(branch,l,0,j*.987,y);
      const p=(theta:number,t:number,z:number)=>blossom(Math.cos(theta)*r*t,Math.sin(theta)*r*t,r*z);
      quad(petal,p(0,0,0),p(a,.463,.087),p((a+b)/2,.69,.357),p(b,.463,.094));
    }
  }
}

export function lamp(k: Hotel,f: Face,tall=false) {
  const {m,drum,light}=k;
  const r=tall?.172:.082,h=tall?.386:.201;
  drum(f,0,.019,0,r*.789,.038,m.bronze,r*.732,7);
  drum(f,0,h*.512,0,r*.114,h,m.brass,r*.098,5,true);
  drum(f,0,h,0,r,h*.639,m.lamp,r*(tall?.816:.633),tall?10:7);
  if (tall) light(f(0,h+.109),.238);
}

export function clubChair(k: Hotel,f: Face,outside=false) {
  const {m,quad,beam,plate}=k;
  const fabric=outside?m.canvas:m.linen;
  const shell=outside?m.cane:m.walnut;
  for(const x of signs) for(const s of signs) {
    beam(f,[x*.248,.007,s*.217],[x*.187,.412,s*.161],.036,m.bronze);
  }
  plate(roundedPlan(f,.308,.292,3.81,10),f(0,.312)[1],.072,shell);
  plate(roundedPlan(f,.277,.27,3.85,10),f(0,.379)[1],.083,fabric);
  const rail=(i:number,r:number,y:number)=>f(Math.sin(i*.448)*r,y,-Math.cos(i*.448)*r);
  const h=(i:number)=>.824-.129*(Math.abs(i)/4)**2.3;
  for(let i=-4;i<4;i++) {
    const j=i+1,r=.307,u=.281;
    quad(shell,rail(i,r,.344),rail(i,r+.022,h(i)),rail(j,r+.022,h(j)),rail(j,r,.344));
    quad(fabric,rail(i,u,.357),rail(j,u,.357),rail(j,u+.018,h(j)),rail(i,u+.018,h(i)));
    quad(m.bronze,rail(i,r+.022,h(i)),rail(i,u+.018,h(i)),rail(j,u+.018,h(j)),rail(j,r+.022,h(j)));
    if(outside) {
      quad(m.brass,rail(i,r+.005,.361),rail(i,r+.027,h(i)-.015),
        rail(i+.122,r+.027,h(i+.122)-.015),rail(i+.122,r+.005,.361));
    }
  }
  for (const side of signs) {
    const j=side*4;
    beam(f,[.296*side,.36,.072],[.321*side,h(j),.07],.038,m.bronze);
  }
}

export function sofa(k: Hotel,f: Face,w: number,outside=false) {
  const {m,soft,box}=k;
  const material=outside?m.canvas:m.linen;
  box(f,0,.132,0,w-.188,.262,.739,outside?m.cane:m.walnut);
  soft(f,0,.345,0,w,.228,.916,.084,material);
  soft(f,0,.621,-.37,w,.527,.233,.112,material,-.137);
  for (const s of signs) {
    soft(f,s*(w/2-.098),.489,.01,.192,.381,.904,.074,material);
    soft(f,s*(w/2-.397),.691,-.085,.449,.445,.182,.09,outside?m.jade:m.rose,-.268,s*.117);
  }
}

export function lowTable(k: Hotel,f: Face,r: number,lit = false) {
  const {m,drum}=k;
  drum(f,0,.173,0,r*.81,.345,m.bronze,r*.713,12,true);
  drum(f,0,.359,0,r,.064,m.dark,r,20);
  drum(f,0,.391,0,r*.953,.012,m.brass,r*.93,20,true);
  if (lit) lamp(k,frame(f,0,0,0,.393));
}

export function waterGarden(k: Hotel,f: Face,w: number,d: number) {
  const {box,m,top}=k;
  box(f,0,.086,0,w,.172,d,m.dark);
  top(f,-w/2+.124,w/2-.124,-d/2+.128,d/2-.128,.189,m.water);
  for(const s of signs) {
    box(f,s*(w/2-.061),.172,0,.122,.126,d+.016,m.stone);
    box(f,0,.173,s*(d/2-.061),w-.245,.131,.122,m.stone);
  }
  for (const i of seq(5)) {
    const x=(i-2)*w*.156;
    const z=.114*d*Math.sin(.82*i+.4);
    const r=(.55+.13*Math.cos(2*i))*Math.min(.81,d*.327);
    const path=seq(7).map(j=>{
      const a=j*circle/7,s=r*(.76+.24*Math.cos(7.39*i+2.342*j));
      return planPoint(f,x+s*Math.cos(a),z+s*Math.sin(a));
    });
    k.plate(path,f(0,.185)[1],.139+i*.017,m.dark);
  }
}
