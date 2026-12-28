import { localFace } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { deckU, deckZ, diagonal as f, endDeck, gallery as y, ground, halfDeck as w,
  signs, type Ship } from './space-shanghai-expo-ship-kit';

const left=-49.3, right=-42.3;
const bridgeStart = deckU(left, -w), bridgeEnd = deckU(right, -w);
const doorL = bridgeStart+.93, doorR = bridgeEnd-.93;
const edge = w-.057;
const westWall = 10.6;
const ceiling = 21.73;

// Set out from the 14 m crane level and the 19 degree bearing documented
// in Economic Daily https://finance.sina.cn/sa/2010-08-06/detail-ikkntiam5567837.d.html
export function shipGallery(k: Ship) {
  const { m, stock, glassRail } = k;
  stock(m.web,f,endDeck/2,y-.21,0,endDeck,.38,w*2);
  m.parquet.quad(f(westWall,y,-w),f(westWall,y,w),f(endDeck,y,w),f(endDeck,y,-w));
  m.yard.quad(f(0,y,-w),f(0,y,w),f(westWall,y,w),f(westWall,y,-w),0,-w,westWall,w);
  stock(m.iron,f,endDeck/2,ceiling+.32,0,endDeck,.64,w*2);
  for (const side of signs) {
    stock(m.web,f,endDeck/2,y-.78,w*side,endDeck+.035,1.54,.22);
    stock(m.zinc,f,endDeck/2,ceiling+.34,w*side,endDeck+.03,.77,.24);
    stock(m.wash,f,endDeck/2,y-.18,(w+.116)*side,endDeck-.02,.123,.057);
    // Transoms are above eye height, the only cut in the long sides
    // opens directly onto the western access bridge.
    const spans = side<0 ? [[westWall,doorL],[doorR,endDeck]] : [[westWall,endDeck]];
    const v = edge*side;
    for (const [a,b] of spans) {
      m.clear.quad(f(a,y,v),f(a,ceiling,v),f(b,ceiling,v),f(b,y,v),a,y,b,ceiling);
      const posts = Math.round((b-a)/2.91);
      for (let i=0; i<=posts; ++i) {
        const u=a+(b-a)*i/posts;
        m.dark.strut(f(u,y,v),f(u,ceiling,v),.065,4,.087);
      }
      for (const h of [.107,1.04,5.76,7.395]) {
        m.zinc.strut(f(a,y+h,v),f(b,y+h,v),h===1.04?.07:.117);
      }
    }
    glassRail(f,.083,westWall-.04,y,side*(edge-.12));
    // Slender white tie at the free corner of the glass balcony.
    m.zinc.strut(f(.21,y,side*(edge-.136)),f(.21,ceiling,side*(edge-.136)),.21,8);
  }
  m.clear.quad(f(doorL,y+3.08,-edge),f(doorR,y+3.08,-edge),
    f(doorR,ceiling,-edge),f(doorL,ceiling,-edge));
  m.zinc.strut(f(doorL,y+3.086,-edge),f(doorR,y+3.086,-edge),.166);
  // The soffit is seen from the entire hall. A pair of diagonals and a
  // downstand follow every bay of the original transverse floor beams.
  for (let i=0; i<=31; ++i) {
    const u=.131+(endDeck-.262)*i/31;
    m.web.strut(f(u,y-.84,-w),f(u,y-.84,w),.197,4,.934);
    m.zinc.strut(f(u,y-1.307,-w),f(u,y-1.307,w),.36,4,.096);
    if (i<31) {
      const next=.131+(endDeck-.262)*(i+1)/31;
      for (const s of signs) {
        m.web.strut(f(u,y-.467,0),f(next,y-.467,s*(w-.204)),.111);
      }
    }
    if (i%3===1) m.wash.strut(f(u,y-1.376,-w+.4),f(u,y-1.376,w-.4),.12,4,.055);
  }
  // West-facing return and open glass doors to the terrace.
  const end = localFace(-67.26,26.695,Math.PI/2+Math.PI*19/180);
  glassRail(end,-edge+.13,edge-.13,y,-.104);
  stock(m.zinc,end,0,y-.65,-.023,2*w+.2,1.315,.184);
  stock(m.zinc,end,0,ceiling+.319,-.021,2*w+.217,.705,.182);
  for (const sign of signs) {
    const u = sign*1.6;
    m.clear.quad(end(u,y,-westWall),end(u,ceiling,-westWall),
      end(sign*edge,ceiling,-westWall),end(sign*edge,y,-westWall));
    for (const j of [1.6,3.3,5.03,6.75]) {
      m.dark.strut(f(westWall,y,j*sign),f(westWall,ceiling,j*sign),.106);
    }
    m.clear.quad(end(u,y+.026,-westWall+.1),end(u,y+2.948,-westWall+.1),
      end(sign*3.17,y+2.948,-westWall+.1),end(sign*3.17,y+.026,-westWall+.1));
    m.bronze.strut(end(sign*1.861,y+.77,-westWall+.193),end(sign*1.861,y+1.49,-westWall+.193),.056,6);
  }
  m.clear.quad(end(-1.6,y+3,-westWall),end(-1.6,ceiling,-westWall),
    end(1.6,ceiling,-westWall),end(1.6,y+3,-westWall));
  for (const h of [3,5.76]) {
    m.dark.strut(end(-edge,y+h,-westWall),end(edge,y+h,-westWall),.127);
  }
  m.clear.quad(end(-edge,y,-endDeck),end(-edge,ceiling,-endDeck),
    end(edge,ceiling,-endDeck),end(edge,y,-endDeck));
  for (let i=-3; i<=3; ++i) {
    const v=i*2.14;
    m.zinc.strut(f(endDeck,y,v),f(endDeck,ceiling,v),.147);
  }
  stock(m.zinc,f,endDeck,y-.677,0,.19,1.366,2*w+.066);
  stock(m.web,f,endDeck,ceiling+.351,0,.181,.73,2*w+.181);
  for (let i=0; i<16; ++i) {
    const a=.14+(endDeck-.28)*i/16, b=.14+(endDeck-.28)*(i+1)/16;
    for (const s of signs) {
      m.web.strut(f(a,ceiling-.087,s*(w-.21)),f(b,ceiling-.087,0),.187,4,.163);
      m.web.strut(f(a,ceiling-.087,0),f(b,ceiling-.087,s*(w-.21)),.187,4,.163);
    }
    m.dark.strut(f(a,ceiling-.088,-w),f(a,ceiling-.088,w),.239,4,.215);
  }
  stock(m.dark,f,endDeck*.5,ceiling-.12,0,endDeck,.25,.198);
  accessBridge(k);
  stair(k);
  panoramicLift(k);
}

function accessBridge({ m, box }: Ship) {
  const back = -30.83, top = y+5.12;
  const last = (x: number) => deckZ(x,-w)+.016;
  for (const [p,h] of [[m.zinc,y],[m.web,y-.371],[m.header,top],[m.iron,top+.416]] as const) {
    p.quad([left,h,back],[left,h,last(left)],[right,h,last(right)],[right,h,back]);
  }
  for (const x of [left,right]) {
    const z = last(x), mid=(z+back)/2, span=z-back;
    box(m.web,x,y-.81,mid,.228,1.62,span);
    box(m.zinc,x,top+.176,mid,.245,.519,span);
    box(m.wash,x,y-.2,mid,.242,.123,span-.125);
    const segments = x===right ? [[back,.82],[3.08,z]] : [[back,z]];
    for (const [a,b] of segments) {
      m.clear.quad([x,y,a],[x,top,a],[x,top,b],[x,y,b]);
      const n=Math.ceil((b-a)/3.12);
      for (let i=0; i<=n; ++i) {
        const u=a+(b-a)*i/n;
        m.dark.strut([x,y,u],[x,top,u],.114);
      }
      for (const h of [1.05,4.36]) m.zinc.strut([x,y+h,a],[x,y+h,b],.085);
    }
  }
  m.clear.quad([right,y+2.73,.82],[right,top,.82],[right,top,3.08],[right,y+2.73,3.08]);
  box(m.dark,right,y+2.728,1.95,.195,.19,2.26);
  box(m.zinc,(right+left)/2,y-.73,back,right-left,1.457,.19);
  box(m.base,(right+left)/2,y+2.56,back,right-left,5.12,.189);
  for (let z=back+.61; z<last(left); z+=3.43) {
    m.web.strut([left,y-.71,z],[right,y-.71,z],.221,4,.752);
    m.lamp.strut([left+.71,top-.073,z],[right-.71,top-.073,z],.096,4,.084);
  }
  for (const z of [-26,-8,11.7]) {
    for (const x of [left+.22,right-.22]) {
      box(m.iron,x,6.55,z,.478,13.04,.511);
      box(m.base,x,.53,z,.95,.711,.88);
      m.web.strut([x,10.71,z],[x,12.91,z+1.86],.282);
    }
    m.iron.strut([left,12.79,z],[right,12.79,z],.44,4,.627);
  }
  // The north end meets the cross-over to the closed service core.
  for (const s of signs) {
    const h = s<0 ? y-.073 : top+.197;
    m.zinc.quad([-49.32,h,back],[-49.32,h,back-3.62],[-7.5,h,-42.12],[-7.5,h,-38.5]);
  }
  for (const d of [0,-3.62]) {
    const q = (x: number, h: number): Vec3 => [x,h,back+d-(x+49.32)*7.67/41.82];
    m.clear.quad(q(-49.32,y),q(-7.5,y),q(-7.5,top),q(-49.32,top));
    for (const h of [y,top]) m.web.strut(q(-49.32,h),q(-7.5,h),.37);
    for (let j=0; j<=12; ++j) {
      const x=-49.32+41.82*j/12;
      m.zinc.strut(q(x,y),q(x,top),.122);
    }
  }
}

function stair({ m, box }: Ship) {
  // Four flights and three intermediate landings climb the full fourteen
  // metres. Tread noses overlap by 4 mm so the walker's shoe crosses seams.
  const n=20, pitch=.31, rise=(y-ground)/(4*n);
  const width=2.295, north=3.048, south=north+pitch*n;
  const stairX=[-38.54,-40.995], wall=-42.297, outside=-37.246;
  const rail=(a: Vec3,b: Vec3, first=0, last=3) => {
    for (const h of [.586,1.067]) m.zinc.strut([a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],h>.6?.065:.034);
    for (let i=first; i<=last; ++i) {
      const x=a[0]+(b[0]-a[0])*i/3, y=a[1]+(b[1]-a[1])*i/3, z=a[2]+(b[2]-a[2])*i/3;
      m.web.strut([x,y-.084,z],[x,y+1.08,z],.043);
    }
  };
  for (let i=0; i<4; ++i) {
    const x=stairX[i%2], dir=i%2===0 ? 1 : -1, a=dir>0 ? north : south, b=dir>0 ? south : north;
    const h=ground+i*n*rise, h1=h+n*rise;
    for (let j=0; j<n; ++j) {
      const z=a+dir*(j+.5)*pitch, tread=h+(j+1)*rise;
      box(m.web,x,tread-.09,z,width,.18,pitch+.004);
      m.zinc.quad([x-width*.49,tread+.003,z-dir*.144],[x-width*.49,tread+.003,z-dir*.108],
        [x+width*.49,tread+.003,z-dir*.108],[x+width*.49,tread+.003,z-dir*.144]);
    }
    for (const s of signs) {
      const u=x+s*width/2;
      m.iron.strut([u,h-.077,a],[u,h1-.077,b],.154,4,.307);
      rail([u,h+.092,a],[u,h1+.092,b]);
    }
    const end=b+dir*2.16;
    box(m.web,(outside+wall)/2,h1-.143,(b+end)*.5,outside-wall,.286,2.16);
    rail([wall,h1,end],[outside,h1,end]);
    rail([outside,h1,b],[outside,h1,end],0,2);
    if (i<3) rail([wall,h1,b],[wall,h1,end],0,2);
    else rail([outside,h1,b],[stairX[0]-width*.5,h1,b],1);
  }
  for (const x of [wall,outside]) {
    for (const z of [north-2.16,south+2.16]) {
      const height = z<north ? y : y-n*rise;
      box(m.iron,x,(height+.08)/2,z,.204,height-.08,.211);
      box(m.web,x,.376,z,.312,.34,.358);
    }
  }
}

function panoramicLift({ m, stock }: Ship) {
  const u=62.75,v=-w-2.247,h=23.33;
  const lift = (x: number, y: number, z: number) => f(u+x,y,v+z);
  // Edge supports and closed upper landing. The stairs connect the two
  // walking levels. No interactive lift is assumed.
  stock(m.web,f,u,y-.421,v+1.43,4.13,.883,1.722);
  stock(m.web,f,u,y+1.501,v+2.286,2.311,3.17,.147);
  for (const s of signs) stock(m.zinc,f,u+s*.501,y+1.434,v+2.393,.968,2.868,.079);
  stock(m.lamp,f,u,y+2.922,v+2.433,.651,.061,.083);
  stock(m.base,f,u,.362,v,4.59,.412,4.504);
  stock(m.iron,f,u,h,v,4.53,.355,4.48);
  for (const side of signs) {
    for (const dx of [-2.16,0,2.16]) m.iron.strut(lift(dx,.48,side*2.126),lift(dx,h,side*2.126),.162);
    m.clear.quad(lift(-2.16,.531,side*2.126),lift(2.16,.531,side*2.126),
      lift(2.16,h,side*2.126),lift(-2.16,h,side*2.126));
    m.clear.quad(lift(side*2.16,.531,-2.126),lift(side*2.16,.531,2.126),
      lift(side*2.16,h,2.126),lift(side*2.16,h,-2.126));
    m.zinc.strut(lift(1.59*side,3.18,0),lift(1.59*side,h,0),.073);
    m.iron.strut(lift(side*1.01,.43,-2.201),lift(side*1.01,3.177,-2.201),.156);
  }
  for (let i=0; i<=8; ++i) {
    const h0=.59+2.82*i;
    m.web.chain([lift(-2.16,h0,-2.126),lift(-2.16,h0,2.126),
      lift(2.16,h0,2.126),lift(2.16,h0,-2.126)],.099,4,true);
  }
  stock(m.blue,f,u,1.78,v,3.64,2.534,3.43);
  stock(m.zinc,f,u,3.145,v,3.86,.205,3.65);
  stock(m.iron,f,u,3.151,v-2.201,2.16,.217,.161);
  for (const s of signs) stock(m.zinc,f,u+.466*s,1.698,v-2.222,.915,2.665,.065);
  stock(m.lamp,f,u,3.165,v-2.3,.3,.073,.041);
}
