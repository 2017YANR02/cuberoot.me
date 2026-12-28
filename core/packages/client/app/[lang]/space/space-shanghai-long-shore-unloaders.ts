import { type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { deck, grade } from './space-shanghai-long-shore-survey';
import { craneFrame } from './space-shanghai-long-shore-walk';
import { up, mix, type Shore } from './space-shanghai-long-shore-kit';

// The two surviving ship unloaders at Beipiao. The old belt enters
// beneath the machinery room. Four bogies straddle the public running
// lane, with service stairs returning around the inland pair of legs.
export function unloader(q: Shore, north:boolean) {
  const {m}=q;
  const {at,t}=craneFrame(north);
  const p=(x:number,y:number,z:number)=>up(at(x,z),y);
  const box=(b:Members,x:number,y:number,z:number,w:number,h:number,d:number)=>
    q.box(b,...p(x,y,z),w,h,d,t);
  const orange=m.ember,red=m.oxide;
  const flood=(x:number,y:number,z:number,power=4.52,range=7.61)=>{
    q.lamps.push({at:p(x,y-.131,z),power,range});
    box(m.dark,x,y,z,.377,.193,.265);
    box(m.opal,x,y-.063,z,.389,.097,.28);
  };
  const cable=(a:Vec3,b:Vec3,w:number,mat=red)=>mat.strut(p(...a),p(...b),w);
  function guard(a:Point,b:Point,y:number,n:number,tall=false) {
    const h=tall?1.244:1.065;
    const r=(t:number,y:number)=>p(mix(a[0],b[0],t),y,mix(a[1],b[1],t));
    for(let j=1;j<5;j++) orange.strut(r(0,y+j*h/4),r(1,y+j*h/4),j===4?.064:.036);
    for(let j=0;j<n;j++) red.strut(r((j+.031)/n,y),r((j+.031)/n,y+h),.071);
  }
  // Short trolley tracks embedded in the paving, with two rocker
  // beams at each corner and sets of exposed tread/flange discs.
  for(const s of [-1,1]) {
    const x=5.12*s;
    box(m.dark,x,.239,0,.18,.056,25.76);
    box(m.steel,x,.278,0,.077,.022,25.725);
    for(const k of [-1,1]){
      const z=4.52*k;
      for(const a of [-1,1]){
        const u=z+a*.997;
        for(const j of [-1,1]) {
          const v=u+j*.455;
          m.dark.strut(p(x-.23,.639,v),p(x+.23,.639,v),.702,10);
          for(const d of [-1,1]){
            const c=x+d*.24;
            orange.strut(p(c-.074,.639,v),p(c+.074,.639,v),.43,8);
            red.strut(p(c-.1,.639,v),p(c+.1,.639,v),.252,7);
            box(m.dark,c+d*.111,.639,v,.047,.163,.165);
          }
        }
        box(red,x,1.078,u,.839,.284,1.974);
        for(const d of [-1,1]){
          const e=x+d*.451;
          box(orange,e,.911,u,.093,.668,1.905);
          for(let j=0;j<4;j++)box(orange,e,1.034,u-.676+j*.451,.167,.876,.071);
          for(const j of [-1,1]){
            const f=e+d*.072;
            red.strut(p(e,.802,u+j*.455),p(f,.802,u+j*.455),.319,8);
            box(m.dark,f+d*.021,.802,u+j*.455,.047,.185,.188);
            box(m.yellow,f+d*.037,1.104,u+j*.455,.028,.055,.172);
          }
        }
      }
      box(orange,x,1.404,z,.928,.356,3.16);
      box(red,x,1.699,z,1.06,.299,1.673);
      box(orange,x,2.032,z,1.022,.502,1.485);
      box(red,x,2.43,z,1.143,.274,1.238);
      const column=[2.56,3.94,4.52,5.93,7.1,9.9,10.9,11.85,14,16.1,18.9,20.466,21.72,24.211];
      for(let i=1;i<column.length;i++){
        orange.strut(p(x,column[i-1],z),p(x,column[i],z),.772,4,.776);
      }
      box(orange,x,3.171,z,1.151,.92,.984);
      box(red,x,3.707,z,1.266,.188,1.149);
      for(const i of [-1,1]){
        const f=x+i*.414;
        box(red,f,12.017,z,.054,16.974,.254);
        for(const h of [5.223,11.532,15.062,18.303])box(orange,f,h,z,.104,.386,.713);
      }
      for(const j of [-1,1]) {
        box(orange,x+j*.413,2.128,z,.097,.673,1.613);
        box(red,x+j*.318,3.968,z,.093,.385,.958);
      }
      // Triangular haunches below the two large transfer girders.
      for(const y of [deck,10.88,20.955]) {
        orange.strut(p(x,y-1.76,z),p(x,y-.398,z-k*1.44),.219,4,.37);
        orange.strut(p(x,y-1.882,z),p(x-s*1.32,y-.401,z),.22,4,.349);
      }
      for(const y of [4.073,10.282,18.842]){
        box(red,x+s*.699,y+.108,z,.641,.121,.132);
        flood(x+.911*s,y,z,8.04);
        flood(x,y+.022,z+.699*k,5.86);
      }
    }
    box(red,x,4.662,0,1.01,.653,9.747);
    box(orange,x,4.94,0,1.18,.142,9.771);
  }
  // The public landing ends at the grille, short of the hopper throat.
  // Cross-members stiffen the underside above the red track.
  for(let i=-4;i<=4;i++){
    box(red,-.108,deck-.647,i*.911,10.023,.29,.142);
    box(orange,-.108,deck-.797,i*.911,10.035,.079,.226);
  }
  for(const x of [-4.742,4.742]){
    box(orange,x,deck-.749,0,.264,.518,9.11);
    for(const z of [-3.921,0,3.921])flood(x,deck-1.114,z);
  }
  box(red,-.165,deck-.259,0,11.13,.51,9.082);
  box(orange,-.165,deck-.041,0,11.158,.082,8.94);
  box(m.girder,-2.483,deck+.009,0,6.451,.018,5.842);
  for(const s of [-1,1]){
    const z=4.52*s;
    box(orange,0,deck-.362,z,11.147,.703,.643);
    box(red,0,10.574,z,11.147,.71,.691);
    orange.strut(p(-5,23.74,z),p(5.12,5.89,z),.506,4,.511);
    guard([-5.12,z],[5.12,z],deck,6);
    guard([-5.57,1.38*s],[-5.57,4.51*s],deck,2);
    guard([-5.12,z],[5.12,z],10.94,6);
    for (const x of [-3.92,0,3.84]){
      flood(x,deck-.837,z,5.64);
      flood(x,20.644,s*5.95,7.93);
      q.lamps.push({at:p(x,21.407,s*5.23),range:7.9,power:14.946});
    }
  }
  guard([.631,-4.29],[.631,4.29],deck,5,true);
  guard([5.36,-4.25],[5.36,4.25],deck,6);
  // Tapered, stiffened hopper between two elevated service walks.
  box(red,3.16,7.46,0,1.543,1.278,1.739);
  box(orange,3.16,7.014,0,1.778,.138,1.975);
  const ring=(dx:number,dz:number,y:number):Vec3[]=>[p(3.16-dx,y,-dz),p(3.16+dx,y,-dz),
    p(3.16+dx,y,dz),p(3.16-dx,y,dz)];
  const lo=ring(.741,.769,7.91),hi=ring(2.045,2.77,10.723);
  for(let j=0;j<4;j++){
    const k=(j+1)%4;
    red.quad(lo[j],hi[j],hi[k],lo[k]);
    for(let i=0;i<5;i++) {
      const interp=(r:Vec3[]):Vec3=>[mix(r[j][0],r[k][0],i/5),r[j][1],mix(r[j][2],r[k][2],i/5)];
      orange.strut(interp(lo),interp(hi),.076);
    }
  }
  for (const s of [-1,1]){
    box(red,0,10.768,s*3.656,10.72,.317,1.597);
    box(red,s*4.43,10.793,0,1.578,.319,5.715);
  }
  // Open grating and folded stringers on the former maintenance
  // flights, now behind a guard, separate from the public stairs.
  function flight(a:Point,b:Point,y:number,top:number,n:number) {
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    const s=.562/len, f=(k:number,side:number,h=0)=>p(
      a[0]+k*dx-side*s*dz,mix(y,top,k)+h,a[1]+k*dz+side*s*dx);
    for(const d of [-1,1]) {
      orange.strut(f(0,d),f(1,d),.097,4,.21);
      for(const h of [.53,1.046])orange.strut(f(0,d,h),f(1,d,h),.053);
      for(let j=0;j<4;j++)orange.strut(f(j/4,d),f(j/4,d,1.046),.052);
    }
    for(let j=0;j<n;j++) {
      const d=(j+.5)/n;
      red.strut(f(d,-1),f(d,1),len/n*.875,4,.082);
    }
  }
  // The first flight passes below the transverse public spur. The
  // second rises past its soffit before returning above the railing.
  flight([-6.77,-3.91],[-6.77,3.89],grade,deck,32);
  box(orange,-6.999,deck-.127,4.556,3.371,.246,1.394);
  guard([-8.624,5.191],[-5.558,5.191],deck,2);
  guard([-8.624,3.839],[-8.624,5.191],deck,1);
  for(const z of [3.979,5.063])cable([-8.55,deck-.16,z],[-5.38,deck-2.134,4.54],.143);
  box(red,-6.774,.313,-4.371,1.288,.218,.924);
  guard([-7.357,-4.774],[-6.166,-4.774],.42,1);
  flight([-7.994,3.872],[-7.994,-.81],deck,10.94,21);
  for(let i=0;i<3;i++) {
    const z=i%2===0?-.81:3.169;
    const y=10.94+i*2.86;
    box(red,-7.242,y-.127,z+Math.sign(z)*.617,2.608,.247,1.393);
    if(i<2) {
      guard([-8.539,z+Math.sign(z)*1.31],[-5.95,z+Math.sign(z)*1.31],y,2);
      const x=i===0?-6.74:-7.925;
      flight([x,z],[x,i===0?3.169:-.81],y,y+2.86,15);
    }
    flood(-7.52,y-.228,z);
    for(const k of [-1,1]){
      const zz=z+Math.sign(z)*(.591+k*.503);
      cable([-8.467,y-.148,zz],[-5.25,y-1.342,zz],.118,orange);
      cable([-5.262,y-1.343,zz],[-5.262,y-1.343,4.52*Math.sign(z)],.134,orange);
    }
  }
  // The last flight changes direction. A real opening in the lower
  // catwalk clears the return to the outboard end of the control room.
  box(red,-7.245,16.533,-4.034,2.604,.247,3.827);
  guard([-8.534,-2.108],[-8.534,-4.63],16.66,2);
  guard([-5.975,-2.112],[-5.975,-5.918],16.66,3);
  guard([-8.543,-5.928],[-5.958,-5.928],16.66,2);
  cable([-8.431,16.513,-5.683],[-5.12,14.628,-4.506],.163,orange);
  flight([-8.534,-5.271],[-14.483,-5.271],16.66,20.99,22);
  // Cantilevered upper maintenance gallery. The underside is open
  // between the longitudinal flanges and the transverse crossheads.
  for(const s of [-1,1]){
    const z=s*4.09;
    box(red,-5.761,20.184,z,23.188,1.394,.372);
    for(const h of [19.456,20.868])box(orange,-5.76,h,z,23.198,.148,.921);
    if(s>0)box(orange,-5.756,20.894,z+.963,23.182,.193,2.29);
    else {
      const plate=(l:number,r:number,a:number,b:number)=>
        box(orange,(l+r)*.5,20.894,(a+b)*.5,r-l,.193,b-a);
      plate(-17.347,-14.483,-6.198,-3.908);
      plate(-9.113,5.835,-6.198,-3.908);
      plate(-14.483,-9.113,-6.198,-5.91);
      plate(-14.483,-9.113,-4.637,-3.908);
      guard([-9.095,-4.634],[-9.095,-5.918],21.008,1);
      guard([-14.473,-4.623],[-9.105,-4.623],21.008,4);
    }
    guard([-17.29,z+s*1.99],[5.735,z+s*1.99],21.008,13);
    for(let k=0;k<15;k++){
      const x=-16.96+k*1.59;
      if(s<0&&x>-14.618&&x< -8.94) continue;
      box(red,x,20.649,z+s*.961,.149,.309,2.32);
      if(k%3===0)flood(x,20.492,z+s*1.883);
    }
    for(let i=0;i<3;i++){
      const a=-5.09+i*3.49;
      orange.strut(p(a,21,z),p(a+1.752,23.874,z),.257);
      orange.strut(p(a+1.752,23.874,z),p(a+3.462,21,z),.257);
    }
    box(orange,.02,23.889,z,10.552,.456,.467);
  }
  for(let j=0;j<10;j++)box(red,-16.742+2.381*j,20.376,0,.314,.827,7.993);
  box(orange,-11.524,20.989,0,11.538,.188,7.958);
  box(orange,-16.78,21.029,0,1.075,.201,8.03);
  guard([-17.295,6.06],[-17.295,-6.06],21.117,7);
  // Distinct end and side elevations of the orange control cabin.
  for(const z of [-3.397,3.397]){
    box(red,-10.926,21.152,z,10.588,.211,.228);
    for(let j=0;j<7;j++){
      const x=-15.899+1.628*j;
      box(red,x,21.577,z,.215,1.028,.259);
      if(j<6)cable([x,21.188,z],[x+1.623,22.039,z],.103,orange);
    }
    for(let k=0;k<4;k++)box(red,-10.936,21.315+k*.173,z,10.294,.046,.076);
  }
  // Subdivide the broad panels for the falloff of the real rows of
  // lamps on the cabin gallery. The roof and floor are separate caps.
  const wall=(s:number,i:number,j:number)=>p(-10.934+s*(i/20-.5)*10.558,22.043+3.394*j/7,s*3.8465);
  for(const s of [-1,1]){
    for(let i=0;i<20;i++)for(let j=0;j<7;j++){
      orange.quad(wall(s,i,j),wall(s,i+1,j),wall(s,i+1,j+1),wall(s,i,j+1));
    }
    const end=(i:number,h:number)=>p(-10.934+s*5.279,h,-s*(i/8-.5)*7.693);
    for(let i=0;i<8;i++){
      orange.quad(end(i,22.043),end(i+1,22.043),end(i+1,25.437),end(i,25.437));
    }
    for(let i=0;i<5;i++){
      const x=-15.818+2.428*i;
      box(red,x,25.421,4.095*s,.159,.132,.629);
      flood(x,25.387,s*4.433,2.42,4.39);
      box(red,x,21.13,s*4.937,.368,.346,.332);
      box(m.amber,x,21.318,s*4.937,.284,.063,.257);
      q.lamps.push({at:p(x,21.706,s*4.996),range:6.174,power:13.89});
      q.lamps.push({at:p(x,19.704,s*5.364),range:6.82,power:8.36});
    }
    for(const h of [23.3,32.6])flood(4.855,h,4.37*s,9.891);
  }
  box(red,-10.934,22.051,0,10.72,.247,7.878);
  box(red,-10.934,25.478,0,10.77,.149,7.889);
  for(let i=0;i<7;i++){
    const x=-15.33+i*1.451;
    box(m.dark,x,25.649,-.682,.527,.208,.733);
    box(orange,x,25.776,-.682,.578,.103,.832);
    if(i%2===0)flood(x,25.601,-3.97);
  }
  for(const s of [-1,1]){
    const n=(north?s:-s)>0?4:3;
    for(let i=0;i<n;i++){
      const x=-15.073+i*(n===4?2.628:2.832);
      box(m.yellow,x,23.893,3.86*s,1.221,1.522,.083);
      box(m.pane,x,23.893,3.904*s,1.071,1.347,.092);
      box(m.steel,x,23.997,3.953*s,1.055,.04,.046);
    }
    box(red,-17.351,24.664,2.12*s,2.29,.172,.172);
    cable([-16.3,23.41,2.12*s],[-17.719,24.687,2.12*s],.069);
    flood(-18.39,24.44,2.12*s);
  }
  for(let j=0;j<8;j++){
    const x=-15.847+j*1.404;
    box(red,x,23.745,0,.042,3.38,7.711);
    box(red,x,25.562,0,.058,.044,7.723);
  }
  box(red,-16.26,23.416,0,.136,2.562,2.23);
  box(m.pane,-16.338,23.911,0,.039,1.134,1.977);
  // Hoist mast, high pulley gallery and the folded twin boom. The
  // actual grab and suspended loads were removed when the park opened.
  for(const s of [-1,1]) {
    const z=3.375*s;
    orange.strut(p(4.627,21.187,z),p(4.199,32.63,z),.766,4,.714);
    cable([-5.477,24.081,z],[4.105,32.132,z],.367,orange);
    cable([-4.942,23.616,z],[4.494,31.714,z],.181);
    box(red,4.18,32.552,z,2.274,.317,2.343);
    guard([3.054,z+s*.967],[5.293,z+s*.967],32.731,2);
    const base=p(5.989,20.991,z),tip=p(11.904,41.877,z);
    orange.strut(base,tip,.867,4,1.221);
    orange.strut(p(5.36,21.267,z),p(6.619,21.19,z),.729);
    red.strut(p(6.052,21.737,z+s*.647),p(11.623,41.648,z+s*.647),.123);
    for(const h of [21.32,31.71]){
      m.dark.strut(p(5.892,h,z-.711),p(5.892,h,z+.711),.743,10);
      orange.strut(p(5.892,h,z-.744),p(5.892,h,z+.744),.486,8);
    }
    for(const h of [28.981,31.758,34.155]){
      cable([5.53,32.124,z],[5.88+(h-20.8)*.285,h,z],.279,orange);
    }
    cable([4.027,32.803,z],[11.884,41.71,z],.049,m.dark);
    cable([5.781,21.327,z],[11.097,40.337,z],.058,m.dark);
    for(const d of [0,.55])cable([3.778,24.025,z+d],[3.778,32.438,z+d],.078);
    for(let j=0;j<26;j++)cable([3.778,24.161+j*.311,z],[3.778,24.161+j*.311,z+.561],.058);
    flood(4.2,32.273,z);
  }
  box(orange,4.31,32.44,0,1.129,.544,6.751);
  for(const k of [-1,1]){
    box(red,4.17,31.702,k*2.843,.755,.903,1.313);
    cable([4.974,32.328,3.369*k],[5.777,31.749,3.369*k],.257,orange);
    guard([3.78,2.317*k],[3.78,.067*k],32.726,2);
  }
  box(orange,11.841,41.623,0,1.001,.748,7.99);
  for(const y of [24.49,28.46,32.09,36.18]){
    const x=6.027+(y-20.99)*.281;
    cable([x,y,-3.34],[x,y,3.34],.248,orange);
    cable([x,y,-3.34],[x+1.072,y+3.77,3.34],.128);
  }
}
