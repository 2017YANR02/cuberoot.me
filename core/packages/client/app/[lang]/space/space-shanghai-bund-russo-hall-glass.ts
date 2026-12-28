import type { Face, Plan, Point } from './space-shanghai-block';
import { bay, centre, east, ellipse, frame, loop, overhead, pair, pi, rim, shift, side, spin,
  tau, third, west, type Court, type Paint } from './space-shanghai-bund-russo-hall-kit';

// Geometry traced by eye from the 2022 restoration photo of the skylight
// and the 2025 CFETS stair photo. No image maps or lettering on the glass.
function flower(k:Court,f:Face,x:number,y:number,z:number,r:number,pale=false) {
  const {m,fan}=k;
  const p:Plan=[];
  for(let i=0;i<=12;i++) {
    const a=i*pi/6,b=i%2?r*.79:r;
    p.push([x+b*Math.cos(a),y+b*Math.sin(a)]);
  }
  fan(f,x,y,z,p,pale?m.straw:m.ruby,.005);
  fan(f,x,y,z+.007,ellipse(x,y,.48*r,.48*r,6),pale?m.ruby:m.brass,.004);
}

function lantern(k:Court) {
  const {m,box,part,line,sheet,ring,fan,leaf}=k;
  const ceiling=17.17,f=overhead(ceiling);
  const outer=4.08,mid=2.89;
  box(0,ceiling+.074,centre,2*outer+.165,.148,2*outer+.165,m.ice);
  for(const a of [0,pi/2,pi,3*pi/2]) {
    const face=spin(f,a);
    part(face,0,-outer,.044,2*outer+.22,.152,.156,m.stain);
    part(face,0,-mid,.084,2*mid+.14,.138,.176,m.stain);
    part(face,0,-mid+.083,.068,2*mid-.098,.032,.09,m.brass);
    for(const x of [-2.19,2.19]) part(face,x,-3.487,.062,.117,1.18,.137,m.stain);
    for(const x of [-1.46,-.73,0,.73,1.46])sheet(face,x,-3.485,.008,.019,1.064,m.pewter);
    for(const y of [-3.876,-3.723,-3.119])sheet(face,0,y,.013,7.92,.022,m.pewter);
    sheet(face,0,-3.819,.009,7.77,.062,m.straw);
    // Four identical botanical panels are reflected at the stems, including
    // a pair of tendrils that turn back on themselves at the corner bars.
    for(const s of pair) {
      const stem=(p:Plan,z:number,w:number,mat:Paint)=>line(face,p.map(([x,y])=>[x*s,y-3.48]),z,w,mat);
      stem([[0,-.43],[.4,-.227],[.805,-.077],[1.415,.093],[1.717,.25],[1.766,.322],[1.71,.353],[1.62,.326]],.022,.065,m.laurel);
      stem([[0,-.398],[.607,-.236],[1.46,-.229],[1.898,-.312],[2.04,-.218],[2.045,-.13],[1.95,-.08]],.028,.06,m.fern);
      stem([[0,-.088],[.154,.132],[.343,.235],[.514,.184],[.619,.068],[.659,-.17]],.03,.057,m.brass);
      stem([[.13,-.24],[.154,-.065],[.231,.035],[.299,.021],[.337,-.049]],.036,.035,m.ruby);
      leaf(face,[s*.423,-3.671],[s*.067,-3.446],.102,.047,m.fern);
      leaf(face,[s*1.107,-3.472],[s*1.529,-3.438],.084,.041,m.laurel);
      leaf(face,[s*1.6,-3.738],[s*1.255,-3.553],.084,.04,m.straw);
      const p:Plan=[[2.44,.559],[2.418,.219],[2.577,-.082],[2.929,-.193],[3.256,-.078],
        [3.479,.116],[3.525,.331],[3.444,.471],[3.301,.485],[3.202,.423]];
      stem(p,.023,.068,m.fern);
      leaf(face,[s*3.391,-3.422],[s*3.866,-3.786],.108,.051,m.laurel);
      flower(k,face,s*2.447,-3.09,.055,.142,true);
    }
    // Only one corner flower per quadrant. The other three are supplied
    // by the rotated copies, so the diagonal joints remain single surfaces.
    flower(k,face,3.606,-3.531,.056,.15);
    flower(k,face,0,-3.274,.051,.119);
    const sector:Plan=[[0,2.82],[-.72,1.702],[.72,1.702],[0,2.82]];
    const leading=(p:Plan,w=.026)=>line(face,p,.016,w,m.pewter);
    leading(sector);
    for(const s of pair){
      leading([[s*.728,1.709],[s*1.19,2.827]]);
      leading([[s*.719,1.715],[s*2.231,2.223],[s*1.694,.718]]);
      for(let i=1;i<=2;i++)leading([[s*.241*i,2.823],[s*(.723+.241*i),1.72]],.01);
      leading([[s*1.753,2.831],[s*2.814,1.761]],.017);
    }
    leading([[1.715,.709],[2.225,2.222],[2.814,2.822]],.022);
    const xy:Point=[2.196,2.196];
    for(const [x,y] of [[1.713,2.662],[1.703,1.708],[2.658,1.733],[2.642,2.638]] as Plan){
      line(face,[xy,[x,y]],.035,.035,m.fern);
      flower(k,face,x,y,.056,.136);
    }
    for(let i=0;i<8;i++){
      const b=pi*(i+.5)/4,u=Math.cos(b),v=Math.sin(b);
      leaf(face,xy,[xy[0]+u*.432,xy[1]+v*.432],.078,.042,i%2?m.fern:m.laurel);
    }
  }
  // The central leadwork alternates octagons and a continuous wreath.
  const oct=(r:number)=>ellipse(0,0,r,r,8,pi/8,tau+pi/8);
  const band=(r:number,t:number,z:number,mat:Paint,n=8)=>{
    const p=n===8?oct(r):ellipse(0,0,r,r,n);
    const q=n===8?oct(r-t):ellipse(0,0,r-t,r-t,n);
    ring(f,p,z,q,z,mat);
  };
  band(1.92,.185,.024,m.pewter); band(1.885,.11,.028,m.straw);
  band(1.488,.24,.027,m.fern,40); band(1.473,.124,.03,m.laurel,40);
  band(1.093,.133,.033,m.pewter);band(1.065,.073,.036,m.straw);
  band(.856,.069,.024,m.brass,32); band(.727,.027,.026,m.pewter,32);
  band(.595,.078,.036,m.pewter,32);
  for(let i=0;i<8;i++){
    const q=spin(f,i*pi/4);
    sheet(q,0,1.104,.04,.031,1.095,m.pewter);
    sheet(q,0,1.37,.048,.038,.23,m.ruby);
    for(const s of pair)leaf(q,[0,1.276],[s*.433,1.303],.052,.056,m.laurel);
    for(const x of [-.307,-.188,-.066,.066,.188,.307])
      fan(q,x,.937,.044,ellipse(x,.937,.03,.03,6),m.biscuit);
  }
  fan(f,0,0,.049,ellipse(0,0,.527,.527,28),m.ice);
  for(const s of pair) {
    leaf(f,[0,-.341],[s*.461,-.074],.115,.052,m.fern);
    leaf(f,[0,-.057],[s*.296,.354],.092,.054,m.laurel);
  }
  flower(k,f,0,-.051,.067,.295);flower(k,f,0,.246,.069,.185,true);
}

function light(k:Court,f:Face) {
  const {m,part,sheet,line,leaf,fan}=k;
  // Recessed upper lights, a stepped timber transom and two narrow
  // aquamarine sidelights flank each of the twelve amber casements.
  part(f,0,1.449,-.046,2.797,2.914,.128,m.stain);
  sheet(f,0,1.023,.024,1.383,1.969,m.straw);
  sheet(f,0,2.514,.025,2.634,.562,m.turquoise);
  for(const y of [2.134,2.218])part(f,0,y,.073,2.674,.084,.123,m.oak);
  part(f,0,2.181,.134,1.783,.125,.2,m.stain);
  part(f,0,2.249,.198,1.921,.056,.132,m.oak);
  for(const s of pair) {
    const x=s*1.036;
    sheet(f,x,1.068,.029,.363,1.916,m.turquoise);
    part(f,.748*s,1.091,.092,.149,2.124,.164,m.oak);
    part(f,.743*s,2.512,.087,.116,.62,.119,m.oak);
    part(f,1.284*s,1.46,.083,.102,2.827,.117,m.oak);
    for(const dx of [-.092,.092])sheet(f,x+dx,1.058,.037,.024,1.876,m.brass);
    for(let j=0;j<6;j++){
      const y=.146+j*.305;
      line(f,[[x-.169,y],[x,y+.14],[x+.169,y]],.043,.016,m.pewter);
    }
    flower(k,f,x,.208,.056,.13);
    flower(k,f,x,2.501,.052,.094);
    for(const dx of [-.29,.29]) {
      leaf(f,[.05*s,2.468],[dx+.6*s,2.672],.051,.044,m.fern);
      leaf(f,[.05*s,2.46],[dx+.6*s,2.362],.043,.042,m.laurel);
    }
  }
  for(let i=-3;i<=3;i++)sheet(f,.19*i,1.033,.032,.016,1.942,m.pewter);
  for(let i=1;i<=9;i++)sheet(f,0,i*.204,.031,1.356,.015,m.pewter);
  // Rising lilies, red buds and two mirrored whiplash stems. Their feet
  // occupy the narrow opaque dado visible from the top of the stairs.
  sheet(f,0,.233,.036,1.35,.412,m.turquoise);
  sheet(f,0,.453,.045,1.35,.029,m.pewter);
  sheet(f,0,.898,.041,.029,1.612,m.fern);
  for(const s of pair) {
    const vine=(p:Plan,z:number,w:number,mat:Paint)=>line(f,p.map(([x,y])=>[s*x,y]),z,w,mat);
    vine([[0,.05],[.113,.281],[.294,.434],[.513,.478],[.667,.393]],.051,.054,m.fern);
    vine([[.021,.369],[.008,.562],[.184,.715],[.31,.744],[.392,.657],[.413,.565],[.34,.515]],.053,.043,m.brass);
    vine([[0,.738],[.197,.84],[.43,.864],[.493,.953],[.49,1.124],[.31,1.32],[.07,1.611]],.056,.034,m.fern);
    vine([[0,1.116],[.156,1.279],[.291,1.289],[.332,1.2],[.29,1.119]],.058,.033,m.fern);
    const sprigs:Plan[]=[[[0,.036],[s*.531,.255]],[[.049*s,.18],[s*.139,.467]],
      [[.071*s,.807],[s*.298,1.054]],[[0,1.302],[s*.192,1.596]],[[.311*s,1.314],[.512*s,1.403]]];
    for(const [a,b] of sprigs)leaf(f,a,b,.063,.067,m.laurel);
    flower(k,f,s*.515,.653,.067,.109);
    flower(k,f,s*.488,1.132,.067,.125,true);
  }
  flower(k,f,0,1.713,.067,.117,true);
  fan(f,0,2.508,.051,ellipse(0,2.508,.244,.244,14),m.brass);
  fan(f,0,2.508,.058,ellipse(0,2.508,.203,.203,14),m.fern);
  flower(k,f,0,2.508,.063,.124);
}

function attic(k:Court,f:Face) {
  const {m,part,ring,fan,leaf,line}=k;
  // A recessed plaster lunette is framed in the cove over each bay.
  const h=14.531,edge=(r:number)=>ellipse(0,h,r,r*.769,16,0,pi);
  fan(f,0,h,.023,edge(1.294),m.putty);
  ring(f,edge(1.402),.101,edge(1.291),.113,m.chalk);
  ring(f,edge(1.291),.113,edge(1.285),.022,m.cream);
  ring(f,edge(1.429),.064,edge(1.402),.101,m.putty);
  ring(f,edge(1.291),.15,edge(1.285),.114,m.chalk);
  // Low cartouche and flanking cast foliage, simplified within the relief.
  part(f,0,h+.307,.108,.51,.587,.14,m.chalk);
  line(f,loop(frame(0,h+.313,.397,.487)),.189,.032,m.putty);
  fan(f,0,h+.678,.086,ellipse(0,h+.678,.286,.132,10),m.chalk,.112);
  for(const s of pair) {
    const path:Plan=[[s*.198,h+.612],[s*.47,h+.673],[s*.69,h+.561],[s*.784,h+.336],[s*1.142,h+.15]];
    line(f,path,.088,.067,m.chalk);
    for(let i=0;i<4;i++) {
      const x=.351+i*.194,a=.117+i*.08,b=.532-.06*i;
      leaf(f,[s*x,h+.083],[s*(x+.213),h+b],.095,.064,m.chalk,.108);
      leaf(f,[s*x,h+a],[s*(x-.168),h+b+.134],.066,.078,m.cream,.068);
    }
    // A low silhouette of each reclining figure within the plaster scene.
    const body:Plan=[[s*.941,h+.196],[s*.826,h+.32],[s*.638,h+.331],
      [s*.45,h+.423],[s*.379,h+.529],[s*.29,h+.392],[s*.256,h+.471]];
    line(f,body,.153,.088,m.cream);
    leaf(f,[s*.634,h+.299],[s*.349,h+.534],.09,.158,m.chalk,.056);
    fan(f,s*.436,h+.572,.16,ellipse(s*.436,h+.572,.088,.099,8),m.chalk,.084);
  }
}

export function artGlass(k:Court) {
  const {m,box,part,sheet,turnProfile,ring,leaf,line}=k;
  const walls=[east(centre-rim),west(centre+rim),side(rim),side(-rim)];
  for(const f of walls){
    part(f,0,11.983,-.309,2*rim+.33,4.62,.27,m.putty);
    for(const x of [-bay,0,bay]){
      const b=shift(f,x);
      light(k,shift(b,0,10.434,.032));
      part(b,0,10.072,.024,2.899,.71,.327,m.chalk);
      part(b,0,10.401,.041,2.929,.093,.432,m.cream);
      for(const c of [-1.022,0,1.022]){
        const width=c?.489:1.424;
        sheet(b,c,10.065,.192,width,.394,m.putty);
        const n=c?1:3;
        for(let j=0;j<n;j++){
          const u=c+(j-(n-1)*.5)*.444;
          for(const s of pair) {
            leaf(b,[u,9.921],[u+s*.218,10.195],.061,.201,m.chalk,.053);
            leaf(b,[u,10.137],[u+s*.177,9.949],.057,.206,m.cream,.063);
          }
        }
      }
    }
    for(const x of [-bay/2,bay/2]){
      const [a,,d]=f(x,0,.166);
      turnProfile(a,third,d,[[.231,0],[.243,.057],[.19,.145],[.177,3.41],[.214,3.48],[.209,3.59]],m.ivory,12);
      part(f,x,13.372,.165,.465,.21,.457,m.chalk);
      for(const s of pair)leaf(f,[x,13.283],[x+s*.244,13.469],.08,.382,m.cream,.072);
    }
    for(const [y,h,z,t,mat] of [[9.725,.066,.114,.385,m.ivory],[13.52,.137,.088,.396,m.chalk],
      [13.721,.295,.073,.413,m.putty],[13.917,.111,.119,.606,m.chalk],
      [14.23,.114,.209,.724,m.chalk],[14.318,.079,.289,.754,m.cream],[14.387,.067,.306,.869,m.chalk]] as const)
      part(f,0,y,z,9.747,h,t,mat);
    for(let i=0;i<31;i++){
      const x=(i-15)*.298;
      k.dentil(f,x,14.087,.369,.154,.242,.352,m.chalk);
      sheet(f,x,14.087,.547,.083,.12,m.putty);
    }
    // The lunettes stand forward of the wall directly above the dentils.
    // In the photo from the stairs the ledge masks their bottom edge only.
    part(f,0,15.014,.314,8.933,1.611,.318,m.chalk);
    const field:Face=(x,y,z=0)=>f(x*.986,y,.482+z);
    for(const x of [-2.878,0,2.878])attic(k,shift(field,x));
    for(const x of [-1.439,1.439]){
      part(field,x,15.111,.104,.262,1.148,.18,m.chalk);
      part(field,x,15.57,.142,.417,.107,.223,m.cream);
      sheet(field,x,15.289,.197,.137,.287,m.lamp);
    }
    // The triangular reliefs follow the inward slope of the cove.
    const sloped:Face=(x,y,z=0)=>f(x,y,.487+.482*(y-15.781)+z);
    for(const x of [-2.878,0,2.878])for(const sign of pair) {
      for(const t of [.275,.323]) {
        const u=x+.832*sign;
        line(sloped,[[u-t,16.247],[u,16.235-1.197*t],[u+t,16.247]],.016,.028,m.putty);
      }
    }
    const trim:Plan=[[.468,15.781],[.731,16.327],[.78,16.392],[.773,16.482],[.773,17.181]];
    for(let j=1;j<trim.length;j++) {
      const [a,y]=trim[j-1],[b,h]=trim[j];
      ring(f,[[-rim+a,y],[rim-a,y]],a,[[-rim+b,h],[rim-b,h]],b,j===4?m.putty:m.chalk);
    }
    for(let i=-12;i<=12;i++)sheet(f,i*.321,16.793,.779,.181,.199,m.dark);
    part(f,0,16.565,.778,8.19,.083,.079,m.cream);
    part(f,0,17.003,.786,8.216,.061,.081,m.cream);
  }
  for(const x of pair)for(const z of pair){
    box(x*rim,11.558,centre+z*rim,.529,3.846,.529,m.ivory);
    box(x*rim,13.353,centre+z*rim,.668,.316,.668,m.chalk);
  }
  lantern(k);
}
