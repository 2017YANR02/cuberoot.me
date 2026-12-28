import { localFace, type Face, type Plan } from './space-shanghai-block';
import { ceiling, east, floor5, lobby, lower, pi, sides2, south, type DongKit } from './space-shanghai-bund-dongjiadu-kit';

const reception=localFace(0,10.8,0), eastWing=localFace(10.8,0,-pi/2);

function lift(k:DongKit,f:Face,u:number,level:number,width:number) {
  const {bar,m}=k;
  const h=level+1.372;
  bar(m.slate,f,u,h,0,width+.593,2.746,.172);
  for (const s of sides2) {
    bar(m.bronze,f,u+s*(width*.25+.007),h-.076,.129,width*.5-.014,2.587,.112);
    bar(m.brass,f,u+s*(width*.5+.092),h+.014,.18,.132,2.741,.364);
    bar(m.brass,f,u+s*.072,h-.078,.192,.026,2.464,.017);
  }
  bar(m.brass,f,u,h+1.409,.224,width+.317,.161,.275);
  bar(m.lamp,f,u,h+1.274,.236,width-.083,.059,.055);
  bar(m.mullion,f,u,h+1.859,.087,.463,.329,.142);
  for (const s of sides2)
    m.strip.strut(f(u+s*.116,h+1.793,.166),f(u,h+1.927,.166),.031);
  bar(m.bronze,f,u+width*.5+.591,h-.094,.053,.183,.406,.138);
  for(const h1 of [1.19,1.327])
    bar(m.lamp,f,u+width*.5+.59,level+h1,.126,.094,.063,.017);
}

function serviceCore(k:DongKit) {
  const {bar,box,m}=k;
  // The two lift halls are cut out of the lower stonework rather than
  // painted on it. A lower suspended soffit lines each opening.
  for(const f of [reception,eastWing]) {
    const east=f===eastWing;
    const left=east?-10.8:-21.91, right=east?21.91:10.8, cx=east?5.765:-10.974;
    const recess=4.887, soffit=5.88;
    for(const [l,r] of [[left,cx-recess],[cx+recess,right]]) {
      bar(m.ivory,f,(l+r)/2,(lobby+soffit)/2,-.308,r-l,soffit-lobby,.608);
      bar(m.slate,f,(l+r)/2,lobby+.169,-.026,r-l-.023,.327,.073);
      bar(m.brass,f,(l+r)/2,lobby+.347,.014,r-l-.04,.029,.019);
    }
    for(const s of sides2) {
      bar(m.wood,f,cx+s*(recess+.117),(lobby+soffit)/2,-2.184,.249,soffit-lobby,4.387);
      bar(m.brass,f,cx+s*(recess+.088),(lobby+soffit)/2,.059,.209,soffit-lobby,.176);
      bar(m.strip,f,cx+s*(recess-.09),soffit-.158,-2.216,.079,.144,4.154);
    }
    bar(m.wood,f,cx,3.112,-4.431,9.855,5.719,.257);
    bar(m.paint,f,cx,soffit+.027,-2.082,9.997,.244,4.532);
    bar(m.brass,f,cx,soffit-.028,.092,10.035,.219,.114);
    for(let i=-1;i<=1;i++) {
      const x=cx+i*3.09;
      const door:Face=(u,y,z=0)=>f(u,y,z-4.336);
      lift(k,door,x,lobby,1.673);
      for(const dz of [1.126,3.278])k.drum(m.lamp,f(x,soffit-.113,-dz),.083,.042);
    }
    bar(m.wood,f,(left+right)/2,(ceiling+soffit)/2,-.353,right-left,ceiling-soffit,.689);
    const n=Math.ceil((right-left)/1.412);
    for(let j=0;j<n;j++) {
      const span=(right-left)/n,x=left+(j+.5)*span;
      const y=6.046+((j*3+7)%6)*.223;
      bar(m.ivory,f,x,(ceiling+y)/2,.026,span-.042,ceiling-y,.151,false);
      bar(m.bronze,f,x+span*.5,(ceiling+6.417)/2,.052,.063,ceiling-6.418,.223,false);
      bar(m.strip,f,x,y+.074,.113,span-.111,.054,.031);
    }
  }
  box(m.wood,-21.99,8.982,-6.124,.402,17.541,34.355);
  box(m.wood,-5.64,8.983,-22.195,32.949,17.541,.414);
  // Close the non-public back-of-house passages at the opaque elevations.
  box(m.ivory,-23.62,9.029,10.61,3.782,17.502,.398);
  box(m.ivory,10.61,9.081,-23.784,.393,17.543,3.568);
  for(const f of [reception,eastWing]) {
    const x=f===reception?-18.47:16.56;
    k.label(m.bronze,f,'T1',[x,2.685,.027],2.02,1.659,.093);
    bar(m.brass,f,x,1.622,.043,2.486,.052,.054);
    for(let i=0;i<4;i++)bar(m.bronze,f,x,1.4-i*.137,.022,1.872-i*.221,.022,.05);
  }
}

function desk(k:DongKit) {
  const {m,bar,slab,box,drum}=k;
  // Three heights of honed stone wrap the recessed joinery. The low end
  // can be approached directly from the east entrance.
  const ring:Plan=[[-4.27,14.53],[3.74,14.53],[4.425,15.31],[3.646,16.342],[-3.848,16.342],[-4.594,15.547]];
  slab(m.bronze,ring.map(([x,z])=>[x*.967,15.423+(z-15.423)*.939]),lobby+.146,.151);
  slab(m.ivory,ring,lobby+.752,.641);
  const raised:Plan=[[-4.249,14.779],[2.067,14.779],[2.615,15.317],[2.161,16.297],[-3.904,16.297],[-4.441,15.533]];
  slab(m.wood,raised,lobby+1.042,.31);
  slab(m.ivory,raised,lobby+1.145,.141);
  box(m.strip,-.957,lobby+.868,16.302,5.904,.032,.048);
  for(let j=0;j<57;j++)
    box(m.brass,-3.817+.104*j,lobby+.934,16.314,.036,.111,.058);
  for(const x of [-2.886,.144]) {
    box(m.slate,x,lobby+1.154,15.403,.397,.029,.304);
    box(m.bronze,x,lobby+1.321,15.412,.062,.321,.104);
    box(m.slate,x,lobby+1.51,15.401,.676,.413,.062);
    box(m.mullion,x,lobby+1.51,15.365,.644,.377,.019);
    box(m.brass,x,lobby+1.492,15.441,.127,.047,.01);
    drum(m.mullion,[x,lobby+.069,13.582],.336,.116,.397);
    drum(m.grey,[x,lobby+.346,13.582],.059,.564);
    drum(m.rug,[x,lobby+.626,13.582],.383,.149,.367);
    box(m.rug,x,lobby+.881,13.238,.659,.607,.126);
  }
  bar(m.brass,reception,-.173,4.073,.13,8.97,.021,.034);
  k.label(m.bronze,reception,'GREENLAND',[0,3.493,.114],7.368,.677,.115);
  k.label(m.bronze,reception,'BUND CENTRE',[0,2.637,.095],4.482,.356,.053);
  // A stepped brass relief follows the same interlocking panels as the
  // three sky silhouettes. Geometry catches both the cove and daylight.
  for(let i=0;i<31;i++) {
    const x=-3.916+i*.259;
    const h=.34+((i*5)%7)*.091+1.286*Math.sin(i*.245+.38)**2;
    const y=8.92+.816*Math.sin(i*.237+1.03);
    bar(m.brass,reception,x,y,.314,.148,h,.473);
    bar(m.bronze,reception,x+.082,y-.022,.307,.033,h+.253,.438);
    if(i%3===1)bar(m.strip,reception,x,y-h*.5+.033,.559,.131,.05,.045);
  }
}

function glazedSeat(k:DongKit, f:Face, x:number) {
  const {m,bar}=k;
  bar(m.slate,f,x,lobby+.255,-1.088,6.881,.512,1.128);
  bar(m.bronze,f,x,lobby+.513,-1.083,6.926,.064,1.158);
  bar(m.slate,f,x,lobby+.54,-1.083,6.777,.055,1.015);
  for(let i=0;i<28;i++) {
    const x0=x-3.227+.239*i;
    for(let j=0;j<6;j++) {
      const a=j*pi/3+3.22*i,dx=Math.cos(a),dz=Math.sin(a);
      const z=-1.117+.153*Math.sin(i*1.52);
      const h=lobby+.845+.188*Math.sin(j*2.38+i*.698);
      m.foliage.quad(f(x0,lobby+.553,z),f(x0+.148*dx-.074*dz,h-.045,z+.148*dz+.074*dx),
        f(x0+.319*dx,h+.161,z+.319*dz),f(x0+.148*dx+.074*dz,h-.045,z+.148*dz-.074*dx));
    }
  }
  bar(m.wood,f,x,lobby+.266,-2.034,5.333,.37,.795);
  bar(m.bronze,f,x,lobby+.055,-2.021,4.953,.112,.648);
  bar(m.brass,f,x,lobby+.411,-2.421,5.329,.013,.027);
  for(let j=0;j<8;j++)bar(m.wood,f,x,lobby+.471,-1.697-.094*j,5.367,.049,.085);
}

function pillars(k:DongKit) {
  const {bar,box,m,slab}=k;
  slab(m.paint,lower,floor5-.193,floor5-ceiling-.186);
  for(const [x,z] of [[-19.731,21.987],[-10.73,21.987],[10.73,21.987],[21.987,21.987],
    [21.987,10.73],[21.987,-10.73],[21.987,-19.731]]) {
    const h=ceiling-lobby;
    box(m.ivory,x,lobby+h/2,z,1.305,h,1.305);
    box(m.slate,x,lobby+.229,z,1.341,.456,1.341);
    for(let i=0;i<4;i++){
      const f=localFace(x,z,i*pi/2);
      bar(m.bronze,f,0,9.086,.666,.41,17.457,.056,false);
      for(const side of sides2)bar(m.brass,f,side*.254,9.061,.673,.029,17.309,.037,false);
      bar(m.strip,f,0,1.062,.708,.368,1.047,.034,false);
    }
    for(let i=0;i<5;i++)box(m.brass,x,3.325+i*3.22,z,1.332,.036,1.332);
  }
  for(const f of [south,east]) {
    for (const u of [-15.966,15.966])glazedSeat(k,f,u);
    for(let i=-6;i<=6;i++) {
      const x=3.126*i;
      if(f===east&&i< -2)continue;
      bar(m.wood,f,x,ceiling-.159,-9.51,3.094,.299,13.612);
      bar(m.bronze,f,x,ceiling-.316,-9.51,2.861,.051,13.387);
      bar(m.strip,f,x,ceiling-.358,-9.535,.141,.054,13.286);
      for(const d of [5.488,10.673,14.654])k.drum(m.lamp,f(x+.823,ceiling-.367,-d),.104,.103);
    }
  }
  for(const x of [-18.8,-8.38,8.38,18.8]) {
    box(m.bronze,x,lobby+.003,18.88,.053,.012,16.232);
    box(m.bronze,18.827,lobby+.004,x,16.054,.014,.055);
  }
  // A short pendant over the stone counter gives the over-17 m hall
  // a second, human-height light source.
  for(const x of [-3.317,3.317]) {
    m.bronze.strut([x,ceiling-.249,15.577],[x,6.918,15.577],.033,6);
    m.bronze.strut([x,ceiling-.249,14.977],[x,6.918,14.977],.033,6);
  }
  box(m.bronze,0,6.903,15.278,7.09,.161,.682);
  box(m.lamp,0,6.792,15.278,6.849,.079,.548);
  for(let j=0;j<33;j++)
    box(m.brass,-3.421+.214*j,6.868,15.642,.042,.222,.055);
}



export function dongHall(k:DongKit) {
  serviceCore(k);
  pillars(k);
  desk(k);
}
