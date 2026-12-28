import { localFace, scaled, type Face } from './space-shanghai-block';
import { ground, officeY as y, pair, pi, rectPlan, type Sk } from './space-shanghai-qiantan-sk-kit';

// The north end of SK's Zone D drawing has six passenger lifts facing
// each other in two banks. The corridor is open at both ends.
function core(k:Sk) {
  const {m,slab,box,panel,text} = k;
  slab(m.wall,[[0,-22.72],[13.93,-8.79],[13.93,-7.73],[-13.93,-7.73],[-13.93,-8.79]],y+3.05,3.09);
  slab(m.wall,rectPlan(-13.93,13.93,-4.49,14.12),y+3.042,3.073);
  box(m.floor,0,y+.009,-6.11,27.81,.022,3.23);
  for (const d of pair) {
    const bank = localFace(0,d===1?-7.73:-4.49,d===1?0:pi);
    panel(m.black,bank,0,y+.073,.036,27.7,.121,.083);
    for (const at of [-7.45,-4.57,-1.69]) {
      const x=at*d;
      panel(m.frame,bank,x,y+1.247,.073,2.012,2.477,.072);
      for (const side of pair) {
        panel(m.steel,bank,x+side*.412,y+1.15,.114,.812,2.262,.037);
      }
      panel(m.light,bank,x,y+2.588,.042,1.915,.04,.077);
      panel(m.black,bank,x+1.217,y+1.15,.043,.152,.334,.075);
      panel(m.mango,bank,x+1.217,y+1.243,.089,.062,.047,.013);
    }
    text(m.frame,bank,'60',[4.25*d,y+1.51,.023],.58,.382,.019);
    for (let j=0;j<10;j++) {
      const x=-13.14+j*2.907;
      box(m.black,x,y+.023,-6.11+d*1.32,2.5,.01,.044);
      box(m.black,x+d*1.246,y+.024,-6.11,.042,.011,2.655);
    }
    const reveal=localFace(13.93*d,1.73,-d*pi/2);
    panel(m.black,reveal,0,y+.055,.033,12.38,.111,.067);
    panel(m.frame,reveal,0,y+1.3,.076,2.203,2.621,.054);
    for (const s of pair) {
      panel(m.reveal,reveal,s*.491,y+1.211,.118,.963,2.378,.04);
      panel(m.steel,reveal,s*.111,y+1.292,.186,.032,.735,.068);
    }
    panel(m.service,reveal,0,y+2.71,.09,.438,.07,.04);
  }
  box(m.black,0,y+.057,14.158,27.86,.115,.082);
  for(let j=0;j<17;j++) {
    box(m.reveal,-12.8+1.6*j,y+1.52,14.129,.012,2.91,.02);
  }
  for (let j=0;j<10;j++) {
    const x=-13.14+j*2.907;
    box(m.frame,x,y+2.942,-6.11,.186,.085,3.192);
    box(m.light,x,y+2.894,-6.11,.09,.021,2.95);
  }
}

function glazing(k:Sk) {
  const {m,walls,panel,box}=k;
  for (const {w,pitch,f,count} of walls) {
    // Glazing sits on the same plane as the opaque, animated office
    // shader above and below. No back pane behind the clear storey.
    panel(m.wall,f,0,y+.216,-.151,w-.052,.435,.33);
    panel(m.frame,f,0,y+.039,-.32,w-.088,.073,.049);
    panel(m.wall,f,0,y+1.047,-.109,w-.039,.085,.137);
    panel(m.wall,f,0,y+2.31,-.098,w-.03,.118,.188);
    panel(m.wall,f,0,y+3.598,-.132,w-.08,1.597,.243);
    for (let i=0;i<count;i++) {
      const l=-w/2+i*pitch, r=l+pitch;
      panel(m.wall,f,l+.045,y+1.62,-.127,.18,2.49,.255);
      panel(m.wall,f,l+pitch*.717,y+2.569,-.104,pitch*.545,.513,.214);
      m.wall.triangle(f(l+.117,y+2.859,-.183),f(l+.456,y+2.859,-.183),f(l+.117,y+2.512,-.183));
      m.frame.strut(f(l+.114,y+2.498,-.181),f(l+.458,y+2.85,-.181),.025);
      if (i===count-1) panel(m.wall,f,r-.038,y+1.624,-.124,.154,2.488,.261);
    }
  }
  // Read the column rhythm directly from the high-zone floor plan.
  for (const d of pair) {
    for (const x of [5.64,16.94]) box(m.wall,x*d,y+1.505,23.45,1.045,3.042,1.078);
    for (const z of [-5.59,5.68,16.93]) {
      box(d>0 && z===5.68?m.fabric:m.wall,d*23.471,y+1.503,z,1.086,3.039,1.055);
    }
    for(const x of [4.67,12.88,21.09]) {
      const f=localFace(x*d,x-35.614,d*pi/4);
      panel(m.wall,f,0,y+1.51,0,1.036,3.049,1.057);
    }
  }
}

function ceiling(k:Sk) {
  const {m,box}=k;
  // Parallel ceiling channels run with the office fit-out grid. Clip
  // each run against the pentagonal perimeter and skip the lift core.
  function track(x:number,a:number,b:number) {
    if (b-a<.48) return;
    box(m.frame,x,y+2.985,(a+b)/2,.081,.033,b-a);
    for(let z=a+.27;z<b-.44;z+=2.81) {
      const l = Math.min(1.865,b-z-.08);
      // Only the flush diffuser is visible below the aluminium channel.
      const face = y+2.966;
      m.light.quad([x-.0465,face,z],[x+.0465,face,z],[x+.0465,face,z+l],[x-.0465,face,z+l]);
    }
  }
  for(let i=-13;i<=13;i++) {
    const x=i*1.72, u=Math.abs(x), z=u-36.2;
    if (u<=13.97) {
      track(x,z,u-22.99);
      track(x,14.27,24.04);
    } else track(x,z,24.04);
  }
  for (const d of pair) {
    for (let z=-19.86;z<=21;z+=4.8) {
      const x=Math.min(23.9,z+35.992);
      const a=z<14.11?Math.min(13.97,z+22.88):.05;
      if (x-a>.21) box(m.reveal,d*(x+a)/2,y+2.993,z,x-a,.017,.013);
    }
    for (let j=0;j<5;j++) {
      const z=-14.18+j*8.12;
      box(m.reveal,d*19.77,y+2.981,z,.527,.046,.528);
      for(let n=0;n<5;n++) box(m.frame,d*19.77,y+2.957,z-.18+n*.09,.391,.01,.024);
    }
  }
}

// One small occupied bay leaves the other sides open as in the leasing
// photographs. Local desk coordinates face the centre privacy divider.
function desk(k:Sk, f:Face) {
  const {m,panel,disc,turn}=k;
  panel(m.wall,f,0,y+.737,0,1.572,.051,.725);
  panel(m.reveal,f,0,y+.698,0,1.475,.046,.665);
  for (const d of pair) {
    panel(m.steel,f,d*.706,y+.346,.06,.05,.688,.47);
    panel(m.frame,f,d*.706,y+.022,.051,.064,.043,.521);
  }
  panel(m.steel,f,0,y+.78,-.113,.254,.025,.153);
  panel(m.steel,f,0,y+.887,-.184,.05,.247,.04);
  panel(m.black,f,0,y+1.098,-.184,.613,.371,.047);
  panel(m.frame,f,0,y+1.106,-.149,.572,.322,.014);
  panel(m.frame,f,0,y+.782,.191,.411,.032,.132);
  panel(m.reveal,f,.602,y+.901,.069,.149,.281,.107);
  disc(m.steel,f(-.61,y+.759,.148),.044,.182,10);
  disc(m.frame,f(-.61,y+.938,.148),.046,.017,10);
  turn(m.frame,f(0,y,.887),[[.038,.055],[.038,.429],[.128,.435],[.151,.457]],10);
  for(let i=0;i<5;i++) {
    const dx=.272*Math.cos(i*pi*.4), dz=.272*Math.sin(i*pi*.4);
    m.steel.strut(f(0,y+.147,.887),f(dx,y+.068,.887+dz),.032);
    disc(m.black,f(dx,y,.887+dz),.032,.063,6);
  }
  panel(m.frame,f,0,y+.465,.88,.483,.068,.465);
  panel(m.fabric,f,0,y+.512,.88,.48,.053,.46);
  panel(m.frame,f,0,y+.787,1.105,.466,.557,.065);
  for(const d of pair) {
    panel(m.black,f,d*.257,y+.577,.906,.029,.201,.045);
    panel(m.frame,f,d*.257,y+.692,.904,.068,.043,.242);
  }
}

export function office(k:Sk) {
  const {m,plan,slab,box}=k;
  slab(m.wall,plan,y,.215);
  slab(m.wall,scaled(plan,.999),y+3.24,.24);
  core(k);
  glazing(k);
  ceiling(k);
  for (const side of pair) for (const z of [6.71,8.331]) {
    desk(k,localFace(19.886+side*.423,z,-side*pi/2));
  }
  box(m.fabric,19.886,y+1.027,7.516,.066,.567,3.21);
  box(m.steel,19.886,y+1.322,7.516,.075,.029,3.229);
  box(m.frame,19.886,y+.533,7.516,.059,.405,3.17);
  box(m.steel,19.886,y+.731,7.516,.123,.087,3.197);
  box(m.reveal,19.886,y+.537,7.516,.075,.077,.07);
  box(m.frame,19.886,y+.231,7.516,.081,.415,.085);
  // Keep the triangular river brow uncluttered. The uninterrupted window
  // above the sill looks north toward Lupu Bridge from the marked camera.
  k.text(m.frame,ground,'60',[0,y+1.73,14.153],.71,.352,.028);
}
