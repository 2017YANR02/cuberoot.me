import * as THREE from 'three';
import { localFace, panel, type Face } from './space-shanghai-block';
import { seq, signs, tau, type Paint } from './space-shanghai-bund-parkland-kit';
import { bays, levels, poles, top, type Tower } from './space-shanghai-bund-parkland-tower';
import type { Vec3 } from './space-state';

function wheel(t:Tower,f:Face,angle:number,x:number,h:number,z:number,r:number,width:number,mat:Paint) {
  const tyre=new THREE.TorusGeometry(r,width,5,14);
  tyre.rotateY(-angle);
  t.g.add(tyre,mat,f(x,h,z));
}

function bicycle(t:Tower,f:Face,a:number) {
  const {m,brace}=t;
  for(const x of [-.568,.568]) {
    wheel(t,f,a,x,.422,0,.319,.037,m.black);
    for(let i=0;i<8;i++) {
      const d=i*tau/8;
      brace(f(x,.422),f(x+.321*Math.cos(d),.422+.321*Math.sin(d)),.012,m.alloy);
    }
    brace(f(x,.422),f(-.078,.377),.038,m.steel);
    brace(f(x,.422),f(x<0?-.186:.313,.821),.047,m.steel);
  }
  for(const [x,y] of [[-.186,.821],[.313,.821]])brace(f(-.078,.377),f(x,y),.054,m.steel);
  brace(f(-.186,.821),f(.313,.821),.045,m.vermilion);
  brace(f(-.201,.759),f(-.223,1.036),.046,m.steel);
  brace(f(.313,.821),f(.351,1.146),.045,m.steel);
  brace(f(.351,1.114,-.266),f(.351,1.114,.266),.044,m.black);
  panel(t.g,f,[.271,.088,.173],[-.23,1.076,0],m.black);
  for(const s of signs) {
    brace(f(-.083,.378),f(s*.117,.367,s*.171),.035,m.steel);
    panel(t.g,f,[.107,.037,.084],[.122*s,.376,.173*s],m.black);
  }
  brace(f(-.22,1.031),f(-.22,2.26),.028,m.nylon);
  brace(f(.349,1.107),f(.349,2.26),.028,m.nylon);
}

// The real course has 78 high challenges and 16 children's spans. Physical
// obstacles are static representative layouts, with the documented bicycle,
// nets, tyres, suspended planks, balance beams and timber crawling barrel.
function bay(t:Tower,index:number,level:number) {
  const {m,brace,rod,g}=t;
  const [ia,ib]=bays[index],p=poles[ia],q=poles[ib];
  const angle=Math.atan2(q[1]-p[1],q[0]-p[0]);
  const place=localFace((p[0]+q[0])/2,(p[1]+q[1])/2,angle);
  const f:Face=(u,h,w)=>place(u,levels[level]+h,w);
  const wire=level?2.26:1.503;
  const colors=[m.nylon,m.green,m.wire,m.vermilion,m.wire];
  const cord=colors[(index+level)%colors.length];
  const pattern=(index*5+level*3)%13;
  brace(f(-3.917,wire),f(3.917,wire),.025,m.wire);
  if(level) {
    const u=index%2?1.86:-2.313;
    panel(g,f,[.236,.072,.084],[u,wire+.016,0],m.nylon);
    brace(f(u-.067,wire),f(u,wire-.314),.021,m.wire);
    brace(f(u,wire-.314),f(u+.113,wire),.02,m.alloy);
  }
  const line=(u:number,v:number,h:number,w:number)=>{
    const lift=.059+.021*((index+level)%3);
    brace(f(u,h,0),f(-3.084,h,w),.032,m.wire);
    brace(f(-3.084,h,w),f(0,h-lift,w),.032,m.wire);
    brace(f(0,h-lift,w),f(3.084,h,w),.032,m.wire);
    brace(f(3.084,h,w),f(v,h,0),.032,m.wire);
  };
  const handline=(w:number,h:number,paint:Paint)=>{
    brace(f(-3.881,h,0),f(-2.982,h,w),.029,paint);
    brace(f(-2.982,h,w),f(2.982,h,w),.029,paint);
    brace(f(2.982,h,w),f(3.881,h,0),.029,paint);
  };
  const wood=index%3?m.oak:m.sand;
  function beam(w:number,h=.094) {
    brace(f(-3.131,-.041),f(3.131,-.041),w,wood,h);
  }
  if(index===4&&level===1) {
    beam(.199,.19);
    bicycle(t,f,angle);
    return;
  }
  switch(pattern) {
    case 0:
    case 1: {
      // Freely suspended crosspieces and offset islands.
      const n=pattern?6:7;
      for(let i=0;i<n;i++) {
        const x=(i-(n-1)/2)*5.29/(n-1),z=pattern?.278*(i%2?-1:1):0;
        const h=level?.194*Math.sin(i*2.71):-.037;
        panel(g,f,[pattern?.493:.246,.093,pattern?.52:.851],[x,h,z],wood);
        for(const s of signs)brace(f(x,h,z+s*(pattern?.21:.369)),f(x,wire),.028,cord);
      }
      break;
    }
    case 2: {
      // Stagger the trailing ropes on the upper level.
      line(-3.92,3.92,0,0);
      for(let i=-4;i<=4;i++) {
        const x=i*.598,z=(i%2?.128:-.128);
        const h=(level?.324:.026)+.073*Math.sin(i*.94);
        brace(f(x,h,z),f(x,wire),.046,cord);
        brace(f(x,h,z-.182),f(x,h,z+.182),.058,wood);
      }
      break;
    }
    case 3: {
      for(let i=-2;i<=2;i++) {
        const x=i*1.147;
        const h=.306+Math.abs(i)*.045;
        wheel(t,f,angle,x,h,0,.296,.073,m.black);
        for(const s of signs)brace(f(x+s*.173,h+.312),f(x,wire),.028,m.wire);
      }
      break;
    }
    case 4: {
      for(const s of signs)line(-3.934,3.934,.021,.239*s);
      for(let j=0;j<=9;j++) {
        const x=(j-4.5)*.596;
        brace(f(x,-.025,-.355),f(x,-.025,.355),.113,wood,.079);
      }
      for(const s of signs)handline(.37*s,1.023,cord);
      break;
    }
    case 5: {
      const h=wire*.77;
      for(let i=-5;i<=5;i++) {
        const x=i*.554;
        brace(f(x,-.035),f(x,h),.028,cord);
      }
      for(let j=0;j<=6;j++)brace(f(-2.794,h*j/6),f(2.794,h*j/6),.028,cord);
      for(const s of signs)brace(f(2.77*s,-.052),f(2.77*s,wire),.053,m.wire);
      break;
    }
    case 6: {
      for(let i=-3;i<=3;i++) {
        const x=i*.853,z=.125*Math.sin(i*1.7);
        const h=level?.173*Math.cos(i*1.618):-.021;
        rod(f(x,h,z),f(x,h+.629,z),.152,wood,5);
        panel(g,f,[.378,.066,.369],[x,h,z],m.sand);
        brace(f(x,h+.556,z),f(x,wire),.029,cord);
      }
      break;
    }
    case 7: {
      // A tunnel of loose timber slats hangs from steel hoops.
      for(let i=0;i<12;i++) {
        const a=tau*i/12;
        const h=.643+.62*Math.sin(a),z=.62*Math.cos(a);
        brace(f(-1.524,h,z),f(1.524,h,z),.145,wood,.065);
      }
      for(const x of [-1.381,1.381]) {
        const rim=seq(12).map(i=>f(x,.643+.639*Math.sin(tau*i/12),.639*Math.cos(tau*i/12)));
        t.batch(m.wire).chain(rim,.038,4,true);
        brace(f(x,1.269),f(x,wire),.051,cord);
      }
      for(const s of signs)brace(f(1.491*s,.026),f(3.114*s,.002),.371,wood,.076);
      break;
    }
    case 8: {
      for(let j=0;j<8;j++) {
        const x=j*.713-2.496;
        const h=.107*Math.sin(j*1.194);
        const z=.116*Math.cos(j*2.36);
        rod(f(x,h,z-.424),f(x,h,z+.424),.134,wood,6);
        for(const sign of signs)brace(f(x,h,z+.343*sign),f(x+.137*sign,wire),.026,cord);
      }
      break;
    }
    case 9: {
      line(-3.923,3.923,0,0);
      for(let i=0;i<8;i++) {
        const u=i*.739-2.586;
        const h=wire-.494-.253*Math.sin(i*.934);
        brace(f(u-.152,wire),f(u-.118,h),.025,cord);
        brace(f(u+.152,wire),f(u+.118,h),.025,cord);
        brace(f(u-.157,h),f(u+.157,h),.051,m.vermilion);
      }
      break;
    }
    case 10: {
      beam(.153,.152);
      for(const s of signs) {
        brace(f(-3.112,.007,.119*s),f(.055*s,.833,.773*s),.028,cord);
        brace(f(.055*s,.833,.773*s),f(3.116,.011,.115*s),.028,cord);
        brace(f(.055*s,.833,.773*s),f(.013*s,wire),.034,cord);
      }
      break;
    }
    case 11: {
      for(let i=-2;i<=2;i++) {
        const x=i*1.18,h=.043+.117*Math.cos(i*1.478),z=.206*Math.sin(i*3.01);
        const disc=new THREE.CylinderGeometry(.343,.339,.099,8);
        g.add(disc,wood,f(x,h,z));
        brace(f(x,h,z),f(x,wire),.028,cord);
      }
      break;
    }
    default: {
      line(-3.941,3.941,.108,-.282);
      line(-3.941,3.941,.108,.282);
      for(let i=-4;i<=4;i++) {
        const x=i*.587;
        panel(g,f,[.317,.084,.666],[x,.077-.069*Math.cos(.369*i),0],wood);
      }
      for(const sign of signs)handline(.289*sign,1.124,cord);
    }
  }
}

function wall(t:Tower) {
  const {m,brace,g}=t;
  const f=localFace(11.8,-7.354,Math.PI);
  for(const j of seq(7)) {
    for(let i=0;i<4;i++) {
      const color=[m.vermilion,m.saffron,m.sand,m.vermilion][i];
      panel(g,f,[.793,2.173,.109],[(i-1.5)*.804,1.877+j*2.193,.375],color);
    }
    for(const i of seq(13)) {
      const r=.061+.038*Math.abs(Math.sin(i+j*4.1));
      const geo=new THREE.IcosahedronGeometry(r).scale(1.36,.856,.917);
      g.add(geo,i%2?m.black:m.nylon,f(Math.sin(i*3.672+j*2.306)*1.446,
        .892+2.193*j+.161*i,.444));
    }
  }
  for(const s of signs) {
    brace(f(1.649*s,.116,.36),f(1.649*s,16.178,.36),.139);
    for(let j=1;j<=6;j++)brace(f(1.653*s,2.193*j,.366),f(1.653*s,2.193*j,-.804),.11);
  }
}

function swing(t:Tower) {
  const {m,brace,rod}=t;
  for(const s of signs) {
    const high:Vec3=[-15.68,top-.19,5.761+s*1.108];
    brace(upPost(4),high,.138,m.steel,.193);
    brace(upPost(9),high,.142,m.steel,.184);
    rod(high,[-15.68,.998,5.761+s*.916],.039,m.wire,4);
    brace([-15.676,.934,5.761+s*.887],[-15.873,1.682,5.761+s*.887],.073,m.steel);
  }
  function upPost(i:number):Vec3 { return [poles[i][0],top-.393,poles[i][1]]; }
  brace([-15.68,top-.19,4.516],[-15.68,top-.19,7.006],.213,m.steel);
  t.box(-15.651,.913,5.761,.698,.181,1.842,m.black);
  t.box(-15.917,1.281,5.761,.141,.897,1.85,m.nylon);
  for(const z of [5.296,6.226]) {
    for(const side of signs)rod([-15.91,1.631,z+.237*side],[-15.452,1.311,z+.237*side],.074,m.saffron);
    rod([-15.452,1.311,z-.24],[-15.452,1.311,z+.24],.074,m.saffron);
  }
}

export function course(t:Tower) {
  for(let level=0;level<4;level++)for(let i=0;i<bays.length;i++) {
    if(!level&&[3,4,8,10,12,15,16,19,20,23].includes(i))continue;
    bay(t,i,level);
  }
  wall(t);
  swing(t);
}
