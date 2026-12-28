import type { Vec3 } from './space-state';
import type { Material } from 'three';
import { at } from './space-shanghai-qiantan-center-facade';
import { faces, pi, roof, rounded, side, signs, type Kit } from './space-shanghai-qiantan-center-kit';

// The fluted white enclosure fans out beneath the blind tracks. One
// open-air circuit passes all four faces, including the rounded corners.
function flutes({m,box,plate,quad}:Kit) {
  const stations:[number,number][]=[[.16,0],[3.25,0],[6.83,.044],[9.44,.239],
    [11.52,.768],[13.07,1.694],[14.17,2.945],[14.79,4.414]];
  for (const i of faces) {
    const point=(n:number,j:number):Vec3=>{
      const [h,out]=stations[j];
      const r=2.729+out+.214*Math.abs(Math.sin(pi*n))**.72;
      if (n<=14) return side(i,20*n/14-10,roof+h,10+r);
      const t=(n-14)*pi/8;
      return side(i,10+r*Math.sin(t),roof+h,10+r*Math.cos(t));
    };
    for(let n=0;n<18;n+=.25) for(let j=1;j<stations.length;j++) {
      if (i===3&&j===1&&n>=10&&n<12) continue;
      quad(m.clay,point(n,j-1),point(n,j),point(n+.25,j),point(n+.25,j-1));
      if(n%1===0) {
        const right=(n===0?0:n-.015);
        quad(m.reveal,point(right,j-1),point(right,j),point(n+.015,j),point(n+.015,j-1));
      }
    }
  }
  const door=20*11/14-10;
  box(m.frame,[-12.35,roof+1.635,-door],[.27,3.256,2.877]);
  for (const s of signs) {
    box(m.steel,[-12.524,roof+1.554,-door+s*.628],[.135,3.095,1.237]);
    box(m.steel,[-12.616,roof+1.622,-door+s*1.382],[.309,3.248,.145]);
  }
  box(m.steel,[-12.623,roof+3.177,-door],[.32,.147,2.872]);
  box(m.lamp,[-12.796,roof+3.116,-door],[.041,.053,1.979]);
  plate(m.frame,rounded(0,0,25.493,25.493,2.735),roof-.023,roof+.172);
  plate(m.reveal,rounded(0,0,34.418,34.418,7.21,8),roof+14.758,roof+15.152);
  plate(m.steel,rounded(0,0,34.263,34.263,7.127,8),roof+15.149,roof+15.498);
  // Low seam caps and cleaning rails on the otherwise flat core cover.
  for (let j=-9;j<=9;j++)
    box(m.reveal,[j*1.597,roof+15.532,0],[.072,.072,2*(16.802-.122*Math.max(0,Math.abs(j)-5)**2)]);
}

function blindTracks({m,box,rod,quad,disc}:Kit) {
  for (const i of faces) {
    const p=(u:number,d:number,h:number)=>side(i,u,roof+h,d);
    const rot=i*pi/2;
    for(let j=0;j<16;j++) {
      const u=3*j-22.5;
      // One continuous member passes the corner. Its neighbour ends on
      // that member's face, leaving no flush overlapping cap surfaces.
      const d=j===0?22.601:Math.min(19.76,17.06+.34*Math.max(0,Math.abs(u)-13.5));
      box(m.clay,p(u,(d+26.07)/2,15.62),[.202,.384,26.07-d],rot);
      rod(m.steel,p(u,25.83,14.2),p(u,23.626,15.486),.087);
      if (j%3===1) {
        const [x,,z]=p(u,25.47,8.576);
        disc(m.frame,[x,roof+8.521,z],.117,.196,8);
        box(m.frame,[x,roof+8.843,z],[.35,.274,.293],rot);
        box(m.lamp,p(u,25.312,8.854),[.262,.191,.031],rot);
      }
    }
    // Slats are parked at the edge of the core; the rest stays open.
    for(let j=0;j<9;j++) {
      const d=17.27+.205*j;
      const a=(u:number,h:number)=>p(u,d,15.714+h);
      const b=(u:number,h:number)=>p(u,d+.169,15.714+h);
      quad(m.clay,a(-15,.025),b(-15,.102),b(15,.102),a(15,.025));
      quad(m.reveal,a(15,0),b(15,.077),b(-15,.077),a(-15,0));
    }
    for(const z of [17.29,19.17])
      box(m.steel,p(0,z,15.596),[30.55,.256,.089],rot);
    box(m.amber,p(0,17.172,14.938),[19.979,.117,.054],rot);
    for (const sign of signs)
      rod(m.reveal,p(15.92*sign,11.16,15.136),p(22.55*sign,20.16,15.612),.244);
    for(const n of [15.5,16.5,17.5]) {
      const [x,,z]=at(i,n,roof,24.936);
      rod(m.reveal,[x,roof,z],at(i,n,roof+15.62,24.267),.246,8);
      rod(m.clay,at(i,n,roof+15.621,24.32),at(i,n,roof+15.621,26.05),.2);
      rod(m.reveal,[x,roof+8.38,z],at(i,n,roof+8.38,25.98),.111,6);
    }
  }
}

function olive({m,spin,rod,tri}:Kit,x:number,z:number,variation:number) {
  spin(m.shell,[x,roof,z],[[1.047,0],[1.221,.052],[1.408,.218],[1.532,.507],
    [1.547,.739],[1.488,.913],[1.304,1.186],[1.162,1.202],[1.154,.963]],20,.891);
  spin(m.tip,[x,roof,z],[[1.246,1.106],[.812,1.182],[0,1.195]],18,.873);
  const wave=(i:number)=>Math.sin(i*17.517+variation*1.371);
  function leaves(center:Vec3,r:number,t:number,mat:Material) {
    const [x,y,z]=center;
    const p=(j:number):Vec3=>[x+r*Math.cos(t+2*pi*j/3),y+.42*r*Math.sin(j+t),z+r*.739*Math.sin(t+2*pi*j/3)];
    for(let j=0;j<3;j++) {
      const next=p((j+1)%3);
      tri(mat,p(j),[x-.025,y+.629*r,z+.042],next);
      tri(mat,next,[x+.019,y-.487*r,z-.026],p(j));
    }
  }
  for (let j=0;j<6;j++) {
    const a=j*pi/3+wave(j)*.24+variation;
    const cs=Math.cos(a), sn=Math.sin(a);
    const base:Vec3=[x+.184*cs,roof+1.157,z+.162*sn];
    const m0:Vec3=[x+.574*cs,roof+2.347+.255*wave(j),z+.567*sn];
    const height=roof+4.115+.492*wave(j+3),u=x+1.103*cs,v=z+1.124*sn;
    const fork=(t:number):Vec3=>[m0[0]+(u-m0[0])*t,m0[1]+(height-m0[1])*t,m0[2]+(v-m0[2])*t];
    rod(m.branch,base,m0,.085,6);
    rod(m.branch,m0,[u,height,v],.056,5);
    for (let l=0;l<3;l++) {
      const t=a+.933*(l-1)+.227*wave(j*5+l);
      const h=height-.602+.421*l;
      const b:Vec3=[u+.58*Math.cos(t),h+.16*wave(7*j+l),v+.56*Math.sin(t)];
      rod(m.branch,fork(.13+.315*l),b,.031,4);
      for (let r=0;r<5;r++) {
        const j0=j*15+l*5+r,phi=2.39*j0;
        const sprig:Vec3=[b[0]+.294*Math.cos(phi),b[1]+.329*wave(j0),b[2]+.31*Math.sin(phi)];
        rod(m.branch,b,sprig,.014,3);
        leaves(sprig,.322+.078*wave(j0+11),phi,r===1||r===4?m.tip:m.leaf);
      }
    }
  }
}

// A crescent of low sedge under the potted trees. The inner radius
// changes along its length, retaining a clear route beside the glass.
function beds({m,quad,tri}:Kit, i:number) {
  const p=(s:number,t:number,h:number):Vec3=>{
    const w=Math.sin(pi*s);
    const d=20.679+1.053*Math.sin(2.21*pi*s)+(.473+.65*w)*t;
    return side(i,s*32-16,roof+h,d);
  };
  for(let j=0;j<30;j++) {
    const a=j/30,b=(j+1)/30;
    quad(m.shell,p(a,-1,0),p(b,-1,0),p(b,-1,.3),p(a,-1,.3));
    quad(m.shell,p(a,1,0),p(a,1,.3),p(b,1,.3),p(b,1,0));
    quad(m.tip,p(a,-1,.259),p(b,-1,.259),p(b,1,.259),p(a,1,.259));
    quad(m.steel,p(a,-1,.3),p(b,-1,.3),p(b,-.93,.3),p(a,-.93,.3));
    quad(m.steel,p(a,.93,.3),p(b,.93,.3),p(b,1,.3),p(a,1,.3));
    for (let n=0;n<15;n++) {
      const s=a+(n+.7)/460,t=.73*Math.sin(n*17.311+j*.315);
      const y=.38+.117*Math.abs(Math.sin(n*1.716-j*1.593));
      const tip=p(s+.003*Math.sin(n),t+.117*Math.sin(n*3),y);
      tri(n%2?m.leaf:m.tip,p(s-.0015,t,.249),tip,p(s+.002,t,.249));
      tri(n%2?m.tip:m.leaf,p(s,t+.121,.249),tip,p(s,t-.063,.249));
    }
  }
  for(const j of [0,1])
    quad(m.shell,p(j,1,0),p(j,1,.3),p(j,-1,.3),p(j,-1,0));
}

export function skyGarden(k:Kit) {
  const {m,surface,plate,box,disc}=k;
  const edge=rounded(0,0,52.72,52.72,3.86,6);
  const inner=rounded(0,0,46.32,46.32,2.527,5);
  const middle=rounded(0,0,33.1,33.1,4.4,5);
  surface(m.plaza,edge,roof,[inner]);
  surface(m.reveal,inner,roof,[middle]);
  surface(m.plaza,middle,roof);
  plate(m.frame,rounded(0,0,52.55,52.55,3.775,6),roof-.285,roof-.021);
  flutes(k);
  blindTracks(k);
  for(const [i,x,z] of [[0,-10.412,-17.476],[1,.204,-17.122],[2,10.785,-17.419],
    [3,17.86,8.633],[4,-17.79,6.764],[5,-11.491,17.851],[6,8.357,17.502]])
    olive(k,x,z,i);
  beds(k,0);
  beds(k,2);
  for(const i of faces) {
    for(const u of [-19.84,19.84]) {
      const [x,,z]=side(i,u,roof,25.283);
      disc(m.frame,[x,roof,z],.147,.154,8);
      box(m.frame,[x,roof+.257,z],[.375,.196,.259],i*pi/2);
      box(m.lamp,side(i,u,roof+.267,25.421),[.318,.112,.021],i*pi/2);
    }
  }
}
