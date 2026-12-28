import { sides, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { foyer, garden, guestX, guestZ, pavement, room, roomWidth, second,
  type Fittings, type Hotel } from './space-shanghai-pudong-atour-kit';

const roof = 11.68;

// No added glyphs in the city font. The one missing character on this
// building consists of a folded channel over the horizontal timber strokes.
function petal({rod,m}:Fittings,x:number,y:number,z:number,size:number) {
  const paths = [
    [-.215,.394, .218,.394, .218,.153, .27,.113, .427,.113],
    [-.215,.423, -.215,.252, -.27,.16, -.428,.075],
    [-.448,-.032, .448,-.032], [0,.112, 0,-.46],
    [-.037,-.049, -.206,-.244, -.445,-.38],
    [.043,-.049, .212,-.244, .443,-.368],
  ];
  for(const line of paths) {
    const point=(i:number):Vec3=>[x+size*line[i], y+size*line[i+1], z+size*.038];
    for(let j=2;j<line.length;j+=2) rod(m.white,point(j-2),point(j),size*.076);
  }
}

function marquee(h:Hotel) {
  const k=room(h), {m,box,span,pane,text,down,spot}=k;
  // The light stair and the automatic door do not share a centreline.
  // The sliding leaves remain parked in front of the sidelights.
  span(m.stone,1.83,2.1,pavement,4.52,-2.45,2.29);
  span(m.stone,10.17,11.46,pavement,4.56,-2.45,2.29);
  span(m.stone,2.08,10.19,3.986,4.54,-2.47,2.27);
  span(m.steel,2.1,10.17,3.968,3.989,-2.26,2.197);
  span(m.stone,1.83,11.46,4.46,5.32,-.196,2.293);
  span(m.frame,1.831,11.46,5.319,5.395,-.193,2.3);
  span(m.midnight,2.12,10.14,4.011,4.369,2.267,2.306);
  for(const y of [4.016,4.468]) box(m.uv,9.619,.051,.037,6.642,y,2.316);
  for(const z of [1.804,.237,-1.326]) {
    box(m.uv,8.034,.023,.035,6.137,3.951,z);
    for(const x of [2.116,10.153]) {
      const low=z>1 ? pavement+.146 : z>0 ? foyer-.27 : foyer;
      box(m.uv,.024,3.955-low,.036,x,(3.955+low)*.5,z);
    }
    for(const x of [3.78,6.56,9.28]) down(x,3.964,z-.32,.041);
  }
  for(const [i,glyph] of [...'亚朵X酒店'].entries()) {
    const x=6.67+(i-2)*.681;
    if (glyph==='朵') petal(k,x,4.923,2.297,.559);
    else text(m.white,glyph,x,4.923,2.296,glyph==='X'?.422:.548,.491,.045);
  }
  for(const [i,glyph] of [...'亚朵集团'].entries()) {
    const y=3.629-i*.568;
    if (glyph==='朵') petal(k,10.796,y,2.297,.493);
    else text(m.white,glyph,10.796,y,2.296,.485,.427,.037);
  }
  const edge=2.2;
  for(let i=0;i<8;i++) {
    const top=pavement+.145*(i+1), z=edge-i*.32;
    span(m.stone,2.104,10.167,pavement-.018,top-.025,z-.32,z);
    box(m.path,8.066,.028,.327,6.135,top-.014,z-.159);
    box(m.warm,7.966,.019,.011,6.134,top-.051,z+.005);
  }
  span(m.tile,2.096,10.186,foyer-.035,foyer,-2.324,-.36);
  span(m.stone,2.067,5.936,foyer-.02,3.996,-2.485,-2.242);
  span(m.stone,9.426,10.181,foyer-.02,3.998,-2.475,-2.242);
  span(m.frame,5.918,9.451,3.631,3.987,-2.443,-2.207);
  for (const [left,right] of [[5.93,6.806],[8.564,9.43]]) {
    pane(m.glass,right-left,2.256,(left+right)*.5,foyer+1.128,-2.35);
    for(const x of [left,right]) box(m.frame,.038,2.262,.077,x,foyer+1.131,-2.346);
    for(const y of [foyer+.037,foyer+1.197,3.59])
      box(m.frame,right-left-.038,.035,.047,(left+right)*.5,y,-2.346);
    box(m.warm,right-left-.034,.018,.012,(left+right)*.5,foyer+1.257,-2.321);
  }
  box(m.steel,3.551,.015,.178,7.69,foyer+.007,-2.315);
  box(m.shadow,.279,.069,.115,7.69,3.694,-2.163,.019);
  box(m.warm,.052,.014,.012,7.69,3.691,-2.101);
  // Granite joint lines, street number and room key reader.
  for(const x of [3.319,4.633,5.502]) box(m.frame,.011,2.58,.01,x,2.678,-2.233);
  box(m.midnight,.592,.396,.055,3.976,3.033,-2.207,.02);
  text(m.white,'550',3.976,3.03,-2.175,.332,.129,.006);
  box(m.shadow,.188,.306,.053,5.671,2.526,-2.21,.018);
  box(m.uv,.086,.024,.012,5.671,2.602,-2.177);
  for(const z of [-.77,1.06]) spot(6.25,3.785,z);
}

function trades(h: Hotel) {
  const {m,box,span,pane} = room(h);
  const w=h.ring[1][0];
  // Only the shopfronts on the same footprint. The neighbouring garage
  // continues outside the lot and is deliberately not extended here.
  span(m.shadow,0,1.84,pavement-.064,second,-.21,.019);
  for(let i=0;i<3;i++) {
    box(m.frame,.047,2.05,.052,i*.843+.055,1.41,.045);
    box(m.steel,1.73,.026,.048,.884,.714+i*.55,.044);
  }
  span(m.frame,0,1.849,3.077,4.967,-.218,.249);
  span(m.frame,11.443,w,3.754,5.31,-.201,.176);
  for(let i=0;i<8;i++) {
    const y=pavement+.145*(i+1);
    span(m.stone,11.44,w-.06,pavement-.032,y,.272*(7-i),.272*(8-i));
    box(m.path,w-11.482,.022,.039,(w+11.4)*.5,y-.011,.272*(8-i)+.018);
  }
  for(let i=0;i<4;i++) {
    const left=11.46+i*(w-11.46)/4, spanW=(w-11.46)/4;
    const x=left+spanW*.5;
    box(m.shadow,spanW+.01,2.48,.158,x,2.57,-1.22);
    box(i===0 ? m.citrus : i===1 ? m.rose : m.pane,spanW-.18,2.199,.076,x,2.615,-1.094);
    box(m.stone,.244,3.945,1.284,left+.122,3.338,-.564);
    box(m.steel,spanW-.048,.065,.097,x,3.78,.161);
    box(i%2===0?m.shadow:m.frame,spanW-.102,1.366,.075,x,4.532,.21);
    for(let j=0;j<5;j++) {
      const u=left+.253+(j+.5)*(spanW-.276)/5;
      pane(m.glass,(spanW-.276)/5-.026,2.319,u,2.552,-.059);
      box(m.frame,.04,2.377,.076,u-(spanW-.276)/10,2.564,-.059);
      box(i===0?m.warm:m.steel,(spanW-.276)/5-.033,.032,.047,u,3.671,-.123);
    }
    // Set back the service counters behind the window, with the coloured
    // insets and glazing seen either side of the entrance at dusk.
    box(m.midnight,2.73,.789,.55,x+.97,1.771,-.608);
    box(m.tile,2.811,.057,.62,x+.97,2.181,-.608);
    for(let j=0;j<3;j++) {
      box(m.steel,1.673,.04,.295,x-1.66,1.94+.41*j,-.893);
      for(let l=0;l<4;l++) box((j+l)%3 ? m.occupied:m.steel,.291,.208,.183,x-2.242+.376*l,2.074+.41*j,-.918);
    }
    if (i===0) {
      for(const s of [-1,1]) box(m.warm,1.706,.035,.042,x+s*1.06,3.426,-.946);
      for(let j=0;j<24;j++) box(m.midnight,.017,1.309,.018,left+.179+j*.28,4.535,.258);
    }
  }
  box(m.stone,.233,3.951,1.22,w-.117,3.338,-.495);
  span(m.stucco,0,w,5.241,5.483,-.291,.069);
}

// The street photo has a long blank panel above the hotel doors. Higher
// guest rooms sit well behind the low parapet with a planted terrace.
function row(k:Fittings,left:number,right:number,base:number,top:number,bays:number,wide=false) {
  const {m,box,span,pane}=k;
  const low=base+(wide?.383:.646), high=base+(wide?1.718:2.184);
  span(m.stucco,left,right,base-.013,low,-.278,.018);
  span(m.stucco,left,right,high,top,-.278,.018);
  const pitch=(right-left)/bays,w=wide?pitch-.381:Math.min(1.98,pitch*.612);
  for(let i=0;i<bays;i++) {
    const x=left+(i+.5)*pitch;
    const a=x-w*.5,b=x+w*.5;
    span(m.stucco,i===0 ? left : x-pitch+w*.5,a,low,high,-.278,.021);
    box(m.frame,w,high-low,.076,x,(low+high)/2,-.192);
    pane((i+Math.round(right))%4===0 ? m.occupied:m.pane,w-.103,high-low-.119,x,(low+high)/2,-.149);
    box(m.frame,.046,high-low,.107,x+.156*w,(low+high)/2,-.105);
    box(m.stone,w+.069,.068,.308,x,low-.034,-.082);
    if(i===bays-1) span(m.stucco,b,right,low,high,-.278,.021);
  }
}

function envelope(h: Hotel) {
  const {g,m,ring}=h, w=ring[1][0];
  const k=room(h), {span,box}=k;
  const foundation: Plan = [[0,0],[2.1,0],[2.1,-.36],[10.17,-.36],[10.17,0],...ring.slice(1)];
  g.extrude({points:ring},-.431,pavement+.431,m.stone);
  g.extrude({points:foundation},pavement-.024,foyer-pavement-.011,m.stone);
  g.extrude({points:ring},second-.246,.246,m.stucco);
  g.extrude({points:ring},garden-.25,.25,m.stone);
  // Preserve the 7.7 m dog-leg on the eastern return at the service lane.
  const upper:Plan=[[0,guestZ],[39.29,guestZ],...ring.slice(2)];
  g.extrude({points:upper},roof-.297,.297,m.shadow);
  const returns=(points:Plan,lo:number,hi:number,ground=false) => {
    sides(points,(a,b,_,length)=>{
      if (Math.abs(a[1]-points[0][1])<.01 && Math.abs(b[1]-points[0][1])<.01) return;
      const f=room(h,(a[0]+b[0])/2,0,(a[1]+b[1])/2,Math.atan2(a[1]-b[1],a[0]-b[0]));
      if (ground) {
        f.box(m.stone,length,hi-lo,.301,0,(hi+lo)*.5,-.146);
        f.box(m.shadow,length,.136,.069,0,lo+.256,.024);
        const n=Math.ceil(length/2.93);
        for(let j=1;j<n;j++) f.box(m.frame,.018,hi-lo-.32,.019,length*(j/n-.5),.16+(hi+lo)*.5,.008);
      } else {
        row(f,-length*.5,length*.5,lo,hi,Math.max(1,Math.round(length/3.972)));
        f.box(m.frame,length,.064,.069,0,hi-.104,.026);
      }
      if(!ground && length>8) {
        for(const side of [-1,1]) f.box(m.steel,.094,hi-lo+.06,.091,(length*.5-.506)*side,(lo+hi)*.5,.041);
      }
    });
  };
  returns(ring,pavement,second,true);
  returns(ring,second,garden);
  returns(upper,garden,roof);
  span(m.stucco,0,11.028,second,garden,-.317,.018);
  row(k,11.028,w,second,garden,8,true);
  box(m.stone,11.03,1.339,.057,5.515,6.397,.018);
  box(m.frame,w+.034,.091,.122,w*.5,7.606,.021);
  box(m.stucco,w,.501,.179,w*.5,8.69,-.031);
  box(m.steel,w+.015,.046,.228,w*.5,8.956,-.031);
  const front=room(h,0,0,guestZ);
  row(front,0,guestX,garden,roof,3);
  row(front,guestX+roomWidth,39.29,garden,roof,6);
  for(const [plan,base] of [[ring,garden],[upper,roof]] as const) {
    sides(plan,(a,b,_,length)=>{
      if(plan===ring && ((Math.abs(a[1])<.01&&Math.abs(b[1])<.01)||
        Math.min(-a[1],-b[1])>8.35)) return;
      if(plan===ring && length>8) {
        const end=Math.abs(a[1])<.01 ? a:b;
        const x=end[0]<1 ? .103:39.185;
        box(m.stucco,.21,.348,8.358,x,base+.17,-4.18);
        box(m.frame,.246,.038,8.36,x,base+.356,-4.179);
      } else {
        const f=room(h,(a[0]+b[0])/2,base,(a[1]+b[1])/2,Math.atan2(a[1]-b[1],a[0]-b[0]));
        f.box(m.stucco,length,.392,.186,0,.19,-.082);
        f.box(m.frame,length+.028,.048,.217,0,.399,-.079);
      }
    });
  }
}

function roofPlant(h:Hotel) {
  const {m,box,disc}=room(h,0,garden);
  box(m.frame,5.226,2.182,3.16,4.631,1.088,-2.371);
  box(m.shadow,5.458,.152,3.374,4.628,2.232,-2.362);
  for(const x of [3.302,5.931]) {
    box(m.stucco,2.543,1.988,.121,x,1.07,-.762);
    for(let i=0;i<22;i++) box(m.steel,2.486,.018,.024,x,.179+i*.086,-.689);
  }
  for(let i=0;i<11;i++) box(m.frame,.026,1.061,.039,.225+i*.152,.911,-.134);
  box(m.frame,1.65,.036,.042,1.009,1.444,-.134);
  for(let i=0;i<2;i++) {
    const x=23.54+i*6.2;
    box(m.stone,4.457,.211,1.89,x,3.185,-26.08);
    box(m.stucco,4.154,.92,1.546,x,3.71,-26.08);
    for(const d of [-1.328,0,1.328]) {
      disc(m.frame,.529,.042,x+d,4.186,-26.08,16);
      for(let j=0;j<6;j++) box(m.steel,.948,.017,.034,x+d,4.216,-26.079+(j-2.5)*.136);
    }
    for(let j=0;j<10;j++) box(m.steel,4.01,.033,.026,x,3.329+j*.083,-25.295);
  }
  for(const z of [-18.92,-22.82]) {
    box(m.shadow,2.67,1.078,1.962,5.71,3.617,z);
    box(m.stone,2.892,.093,2.176,5.71,4.193,z);
    for(let j=0;j<7;j++) box(m.steel,2.501,.034,.111,5.71,3.269+j*.116,z+1.01);
  }
}

// Young street trees frame the forecourt. Keep their crowns above
// eye level and leave the stair and through-pavement routes unobstructed.
function sidewalk(h:Hotel) {
  const {m,box,disc,rod,orb}=room(h,0,pavement);
  const w=h.ring[1][0];
  box(m.path,w,.562,7.82,w*.5,-.281,3.91);
  box(m.stone,w,.49,.192,w*.5,-.247,7.908);
  for(const x of [1.177,14.537,29.628]) {
    const z=4.062;
    box(m.frame,1.137,.024,1.137,x,.006,z);
    disc(m.twig,.151,1.426,x,.715,z,8,.112);
    rod(m.twig,[x,1.422,z],[x-.196,2.57,z+.038],.191,true);
    for(let j=0;j<5;j++) {
      const a=j*2.3999+x, reach=.774+.755*Math.sin(j*1.791)**2;
      const u=x+reach*Math.cos(a), v=z+reach*Math.sin(a);
      const y=3.97+(j%4)*.572;
      rod(m.twig,[x-.112,1.946+j*.079,z],[u,y,v],.082,true);
      for(let l=0;l<5;l++) {
        const b=a+l*2.07;
        const tx=u+Math.cos(b)*.42,tz=v+Math.sin(b)*.42;
        orb((l+j)%3?m.leaf:m.sage,.513,.486+.211*(l%2),.459,tx,y+.384*Math.sin(l*1.07),tz);
      }
    }
  }
}

export function street(h:Hotel) {
  envelope(h);
  roofPlant(h);
  trades(h);
  marquee(h);
  sidewalk(h);
}

