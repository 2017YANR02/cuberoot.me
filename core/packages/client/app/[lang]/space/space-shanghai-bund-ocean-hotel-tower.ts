import { front, length, localFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import {
  depth, eaves, edge, hands, joint, lobby, neck, parapet, pi, podium, rear, roomRow,
  rooms, span, stair, stem, transfer, turn, wing, xy, yPlan, type Hotel,
} from './space-shanghai-bund-ocean-hotel-kit';

// The central face folds into two 7.8 m structural bays on each side.
// Ribs lengthen towards the centre in steps above the last four floors.
function windows(k: Hotel, f: Face, width: number, count: number, address: number,
  base: number, guest = false, main = false, strip = false) {
  const {m,plane,shelf,parts}=k;
  const start=-width/2, stop=width/2, bay=width/count;
  const gap=.208;
  function row(lo: number, hi: number, sill: number, lintel: number, n: number) {
    const b=lo+sill, t=hi-lintel;
    const working=guest && n===roomRow;
    const photo=n>=0 ? m.panes : m.azure;
    if (n===-1) {
      plane(f,m.air,start,stop,b,t,-gap);
    } else if (working) {
      // The two bays at the furnished suite are the glass itself. No
      // second curtain-wall shader or hidden wall obstructs the view.
      for (let i=0;i<count;i++) {
        const a=start+i*bay, z=a+bay;
        plane(f,i>=2 && i<6 ? m.clear : photo,a,z,b,t,-gap,address+i,n);
      }
    } else {
      plane(f,photo,start,stop,b,t,-gap,address,n,count);
    }
    plane(f,m.ivory,start,stop,lo,b,0);
    plane(f,m.ivory,start,stop,t,hi,0);
    shelf(f,m.trim,start,stop,b,-gap,0);
    shelf(f,m.dark,start,stop,t,0,-gap);
    plane(f,main ? m.copper : m.steel,start,stop,t+.009,t+.071,.022);
    if (n < -1) {
      for (let i=0;i<count;i++) {
        const x=start+bay*(i+.5);
        plane(f,m.dark,x-.047,x+.047,b,t,-gap+.018);
      }
      for (const h of [b+.37,t-.35]) plane(f,m.dark,start,stop,h-.029,h+.029,-gap+.023);
    }
  }
  if (base<transfer) {
    const mid=transfer-4.5;
    if (base<mid) row(base,mid,.49,.67,-3);
    row(mid,transfer,.53,.68,-2);
  }
  row(transfer,rooms,.79,.77,-1);
  for (let i=0;i<20;i++) row(rooms+3*i,i===19 ? eaves : rooms+3*(i+1),.885,i===19 ? .911 : .69,i);

  for (let i=0;i<=count;i++) {
    const x=start+i*bay, u=i===0 ? x+.052 : i===count ? x-.052 : x;
    const a=i===0 || i===count ? .052 : strip ? .033 : main && i%2===0 ? .144 : .094;
    const z=strip ? -.076 : main && i%2===0 ? .277 : .116;
    const inward=address===0 ? i : count-i;
    const rise=main ? Math.max(0,4-Math.floor(inward/1.56)) : 0;
    const top=eaves-3*rise;
    const bin=parts(m.ivory);
    // The long cheek returns are shared by all the punched openings.
    bin.quad(f(u-a,base,z),f(u-a,top,z),f(u-a,top,-gap),f(u-a,base,-gap));
    bin.quad(f(u+a,base,-gap),f(u+a,top,-gap),f(u+a,top,z),f(u+a,base,z));
    plane(f,strip ? m.dark : m.trim,u-a,u+a,base,top,z);
    shelf(f,m.trim,u-a,u+a,top,-gap,z);
    if (rise) {
      plane(f,m.ivory,u-a,u+a,top,eaves,.014);
      plane(f,m.cove,u-a-.1,u+a+.1,top-.126,top,.292);
      bin.quad(f(u-a,top,.014),f(u-a,eaves,.014),f(u-a,eaves,-gap),f(u-a,top,-gap));
      bin.quad(f(u+a,top,-gap),f(u+a,eaves,-gap),f(u+a,eaves,.014),f(u+a,top,.014));
    }
  }
}

// Side and rear elevations use narrower struts and a continuous brow.
// The lift towers and the sculpted front parapet are separate below.
function silhouette(k: Hotel) {
  const {g,m,solid,plane,shelf}=k;
  g.extrude({points:yPlan},eaves,.213,m.steel);
  for (let i=0;i<yPlan.length;i++) {
    const a=yPlan[i],b=yPlan[(i+1)%yPlan.length],f=front(a,b),w=length(a,b);
    const top=i===5 ? eaves+.83 : parapet;
    solid(f,m.ivory,0,(eaves+top)/2,-.129,w,top-eaves,.264);
    solid(f,m.trim,0,top+.055,-.102,w+.045,.117,.379);
    if (i!==5) {
      shelf(f,m.dark,-w/2,w/2,eaves+.614,-.005,.244);
      plane(f,m.cove,-w/2,w/2,eaves+.267,eaves+.402,.241);
      solid(f,m.trim,0,eaves+.538,.113,w,.172,.34);
      plane(f,m.cove,-w/2,w/2,top-.192,top-.036,.119);
    }
  }
  for (const s of hands) {
    const f=wing(s);
    const x=s*(span+stair/2);
    for (const d of hands) {
      solid(f,m.trim,x+d*1.092,(eaves+podium)/2,-.122,1.117,eaves-podium,.344);
      solid(f,m.cove,x+d*1.014,podium+.183,.133,.68,.215,.131);
    }
    plane(f,m.azure,x-.537,x+.537,podium,eaves,-.085,0,0,1,25);
    for (let i=0;i<24;i++) {
      const y=podium+2.76+i*2.917;
      plane(f,m.steel,x-.538,x+.538,y,y+.083,-.069);
    }
    // Exposed roof sets, heat exchangers and the straight service chase.
    const t=turn(f,s*13,-8.2);
    solid(t,m.air,0,eaves+.879,0,3.44,1.354,4.6);
    solid(t,m.steel,0,eaves+1.62,0,3.61,.145,4.73);
    for (let j=0;j<2;j++) {
      k.disc(t,m.dark,0,eaves+1.721,j*2.03-1.015,.841,.076,.841,14);
      k.disc(t,m.steel,0,eaves+1.774,j*2.03-1.015,.214,.052,.214,10);
    }
    for (let i=0;i<2;i++)
      k.parts(m.steel).chain([t(-s*4,eaves+.25,-.79+i),t(-s*4,eaves+.6,-.79+i),t(-s*1.56,eaves+.6,-.79+i)],.17,6);
  }
  solid(xy,m.ivory,0,eaves+1.121,-28.4,10.85,1.85,6.56);
  solid(xy,m.steel,0,eaves+2.119,-28.4,11.09,.172,6.85);
  for (const s of hands) {
    solid(xy,m.air,s*5.457,eaves+1.167,-28.4,.13,1.13,5.61);
    solid(xy,m.steel,s*1.53,eaves+.42,-19.95,.45,.39,10.52);
  }
}

function panoramicLifts(k: Hotel) {
  const {m,solid,plane,parts}=k;
  const f=localFace(0,joint,0);
  const top=lobby+89.43;
  // Two projecting glazed observation lifts nest between the short fins.
  solid(f,m.dark,0,(podium+top)/2,-.45,4.51,top-podium,.78);
  for (const d of hands) {
    const u=1.078*d, h=d===-1 ? rooms+19.27 : rooms+45.27;
    const arc=(angle: number, y: number, radius: number) =>
      f(u+radius*Math.sin(angle), y, radius*Math.cos(angle));
    for (let i=0;i<12;i++) {
      const a=pi*i/12-pi/2,b=a+pi/12;
      parts(m.clear).quad(arc(b,podium,.928),arc(b,top,.928),arc(a,top,.928),arc(a,podium,.928));
      for (const [lo,hi] of [[podium,h-1.073],[h+1.073,top]]) {
        parts(m.azure).quad(arc(b,lo,.841),arc(b,hi,.841),arc(a,hi,.841),arc(a,lo,.841),
          i/12,0,(i+1)/12,(hi-lo)/3);
      }
      if (i%3===0) parts(m.steel).strut(arc(a,podium,.95),arc(a,top,.95),.049);
      for (let j=0;j<26;j++) {
        const y=podium+.38+j*3;
        parts(m.steel).quad(arc(b,y,.954),arc(b,y+.376,.954),arc(a,y+.376,.954),arc(a,y,.954));
        parts(m.cove).quad(arc(b,y+.07,.966),arc(b,y+.285,.966),arc(a,y+.285,.966),arc(a,y+.07,.966));
      }
    }
    k.disc(f,m.steel,u,h,.028,.793,2.34,.793,12);
    k.disc(f,m.opal,u,h+.916,.028,.812,.173,.812,12,true);
    solid(f,m.steel,u,(top+podium)/2,-.033,.074,top-podium,.071);
    solid(f,m.trim,d*2.19,(top+podium)/2,-.051,.337,top-podium,.622);
    plane(f,m.copper,d*2.19-.035,d*2.19+.035,podium+.03,top-.17,.272);
  }
  solid(f,m.steel,0,(podium+top)/2,.097,.122,top-podium,.263);
}

// Elongated wings behind the tower house the low service blocks.
// Their inner ends butt up to the spine, leaving its central court free.
export function servicePlan(s: number): Plan {
  const f=wing(s);
  return [edge(s,-depth),planPoint(f,s*(span+stair),-depth-32.8),
    planPoint(f,s*2.6,-depth-32.8),[s*stem,neck]];
}
function annex(k: Hotel,s: number) {
  const {m,g,solid,plane}=k;
  let points=servicePlan(s);
  if (s===1) points=points.slice().reverse();
  const top=transfer-4.5;
  g.extrude({points},top-.172,.172,m.steel);
  for (let i=0;i<3;i++) {
    const a=points[i],b=points[i+1],w=length(a,b),f=front(a,b);
    const n=Math.max(2,Math.round(w/3.9));
    plane(f,m.ivory,-w/2,w/2,0,1.141);
    plane(f,m.azure,-w/2,w/2,1.141,top,-.116,i*7,0,2*n,4);
    for (let j=0;j<4;j++) {
      const lo=[3.21,7.173,11.61,top-1.03][j];
      solid(f,m.ivory,0,lo+.43,0,w,.917,.316);
    }
    for (let j=0;j<=n;j++) {
      const x=(j/n-.5)*(w-.324);
      solid(f,m.ivory,x,top/2,.026,.349,top,.39);
    }
    solid(f,m.trim,0,top+.229,.014,w,.46,.35);
    if (w>25) for (let j=0;j<4;j++) solid(f,m.air,(-.34+j*.211)*w,9.42,.018,2.33,1.266,.149);
  }
  const f=wing(s);
  for (let j=0;j<2;j++) {
    const x=s*(j*4.3+8);
    solid(f,m.ivory,x,top+1.107,-38.87,3.322,2.219,5.674);
    solid(f,m.air,x,top+1.295,-36.036,2.85,1.21,.12);
    solid(f,m.trim,x,top+2.244,-38.87,3.6,.14,5.96);
  }
}

export function tower(k: Hotel) {
  silhouette(k);
  for (const s of hands) {
    windows(k,turn(wing(s),s*span/2,0),span,8,s<0?0:10,podium,s===-1,true);
    windows(k,localFace(s*3.943,joint,0),3.314,2,30+s*2,podium);
    const back=s===1 ? front(yPlan[2],yPlan[3]) : front(yPlan[8],yPlan[9]);
    windows(k,back,length(edge(s,-depth),[s*stem,neck]),10,s<0?40:50,transfer-4.5);
    const end=turn(wing(s),s*(span+stair),-depth/2,-s*pi/2);
    windows(k,end,depth,8,s<0?60:70,podium,false,false,true);
    for (const d of hands) k.solid(end,k.m.trim,d*(depth/2-.399),(eaves+podium)/2,-.034,.847,eaves-podium,.423);
    windows(k,localFace(s*stem,(neck+rear)/2,-s*pi/2),neck-rear,14,s<0?80:96,podium);
    annex(k,s);
  }
  windows(k,localFace(0,rear,pi),stem*2,8,112,podium);
  panoramicLifts(k);
}
