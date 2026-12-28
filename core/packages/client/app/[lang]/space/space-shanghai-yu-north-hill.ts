import { frame, offset, type Finish, type P, type V, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { rock, shrub, tree } from './space-shanghai-yu-flora';

// The 2018 Tongji survey (Yang / Han, figs 4–7) puts the summit at
// 7.40 m, the pavilion at 7.00 and the southern shelves at 4.70 / 2.50.
// The origin is the centre of Wangjiang, with the viewer on the pond (+z).
const hill = frame(-1130.4, 2648.5);
const tau = Math.PI * 2;
const stairs: [V,V,number][] = [
  [[4.9,.74,18.93],[3.95,2.5,14.92],1.12],
  [[2.26,2.5,14.06],[.29,4.7,9.41],1.09],
  [[-1.66,4.7,8],[-1.43,7,2.45],1.02],
  [[22.74,0,-2.4],[17.55,2.58,-1.51],.96],
  [[18.93,2.58,-.11],[17.72,2.98,.02],.85],
  [[7.39,3.2,.74],[5.48,4.7,-1.04],.86],
  [[3.14,3.75,-11.71],[2.34,5.75,-8.77],.88],
  [[.58,5.75,-8.83],[.73,7,-6.12],.98],
  [[-12.71,3.4,-3.82],[-12.38,4.1,-2.28],.9],
  [[-11.66,4.1,.25],[-9.29,5.2,.13],.87],
  [[-5.96,.44,20.28],[-6.62,1.36,22.32],.97],
  [[1.32,.44,19.48],[2.15,.74,19.37],1.21],
  [[16.84,.12,18.26],[14.1,.74,17.46],1.18],
];

function plan(f: YFrame, points: P[]): P[] {
  return points.map(([u,v]) => {
    const [x,,z] = f(u,0,v);
    return [x,z];
  });
}

function nearSteps([x,y,z]:V) {
  return stairs.some(([a,b,w])=>{
    if (y<a[1]-.24 || y>b[1]+.6) return false;
    const u=x+1130.4-a[0], v=z-2648.5-a[2], dx=b[0]-a[0], dz=b[2]-a[2];
    const t=Math.min(1,Math.max(0,(u*dx+v*dz)/(dx*dx+dz*dz)));
    return (u-t*dx)**2+(v-t*dz)**2 < (.5*w+.32)**2;
  });
}

// A spall sits in the exposed face of its parent stone. Keep the fractured
// long edge and the two chipped ends, without modelling another whole rock.
function spall(k:YuKit, [x,y,z]:V, w:number, h:number, d:number, angle:number) {
  const f=frame(x,z,angle,y);
  const rim=[f(-w,.36*h,-d),f(-w,-.24*h,.43*d),f(.17*w,-h,.68*d),
    f(w,-.54*h,.34*d),f(.75*w,.57*h,-.63*d)];
  const crown=f(-.34*w,.84*h,.21*d), back=f(0,-h*.51,-d);
  for (let i=0;i<5;i++) {
    const a=rim[i],b=rim[(i+1)%5];
    k.tri(i%3?'rock':'rockLight',a,crown,b);
    k.tri('rockDark',a,b,back);
  }
}

// Low, spreading shoots root directly in rock fissures. A small shaded core
// keeps the clump readable at a distance with the same atlas as the trees.
function cushion(k:YuKit, [x,y,z]:V, h:number, w:number, a:number, pine=false) {
  const foliage=pine?'pine':'leaf';
  k.ball(pine?'pine':'moss',[x,y+h*.237,z],[.326*w,h*.363,w*.264],5,2);
  for(let i=0;i<11;i++) {
    const t=a+2.39*i, f=frame(x,z,t,y);
    const r=(.48-.021*i)*w, q=.157*w, height=h*(.23+i*.072), roll=q*Math.sin(t*3.07);
    k.spray(foliage,f(-q*.72,h*.13,.018),f(-q,height-roll,r),f(q,height+roll,r),f(q*.72,h*.11,.03));
  }
}

// Gardeners have trained these low pines into shelves. Long exposed elbows
// and broad needle pads distinguish them from the tall trees above the cave.
function shapedPine(k:YuKit, [x,y,z]:V, h:number, spread:number, a:number) {
  const w=spread*.5, f=frame(x,z,a,y);
  const base=f(0,0,0), crook=f(-w*.11,h*.36,.084*w), shoulder=f(w*.124,h*.62,0), top=f(.022*w,h*.9,-w*.13);
  k.beam('bark',base,crook,.117*h,6);
  k.beam('bark',crook,shoulder,.084*h,5);
  k.beam('bark',shoulder,top,.053*h,5);
  for(let i=0;i<7;i++) {
    const t=a+i*2.39, c=w*Math.cos(t), s=w*Math.sin(t), r=.662-.049*i;
    const root=i<3?crook:shoulder;
    const elbow=f(.31*c,h*(.36+i*.068),s*.278);
    const tip=f(c*r,h*(.438+i*.067),s*r);
    k.line('bark',[root,elbow,tip],h*(.044-i*.0036),5);
    cushion(k,tip,.141*h,(.918-.041*i)*w,t,true);
    cushion(k,elbow,.121*h,.563*w,t+.321,true);
  }
  cushion(k,top,.14*h,w*.888,a,true);
}

// A crevice fan, not a plant sitting on the platform above it. A second
// fold at the tips lets the foliage trail over the mouth of a fissure.
function fern(k: YuKit, base:V, size:number, angle:number) {
  const f=frame(base[0],base[2],angle,base[1]);
  for(let i=0;i<7;i++) {
    const a=(i-3)*.476, w=(i%3+1)*.023*size;
    const x=Math.sin(a)*size, z=Math.cos(a)*size;
    const joint=f(x*.6,size*(.21+Math.sin(i*4)*.11),z*.5);
    const rib=f(x*.59+w,size*.125,z*.53-.018);
    const tip=f(x*.98,size*(-.44+.32*Math.sin(i*2.61)),z*.725);
    const mid=f(x*.65-w,size*.16,z*.54+.023);
    const m=i%3===0?'leaf':i%3===1?'grass':'bamboo';
    k.tri(m,base,joint,rib);
    k.tri(m,base,mid,joint);
    k.tri('leaf',joint,mid,tip);
    k.tri(m,joint,tip,rib);
  }
}

// Large split yellow sandstones rather than the pierced limestone of the
// other rooms. Each ledge has a continuous core and individual projecting
// beds, with a sloping crown, broken arrises and an undercut dark sole.
function escarpment(k: YuKit, outline: P[], bottom: number, level: number, scale = 1) {
  k.slab('rockDark', plan(hill,outline),bottom,level - bottom);
  const sign = Math.sign(outline.reduce((sum,[x,z],i) => {
    const [u,v] = outline[(i+1)%outline.length];
    return sum + u*z - v*x;
  },0));
  let seed = Math.round(911*level + 7181*outline[0][0] + 23*outline[0][1]);
  const rand = () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  };
  for (let i = 0; i < outline.length; i++) {
    const [x,z] = outline[i], [u,v] = outline[(i+1)%outline.length];
    const yaw = Math.atan2(v-z,u-x), len = Math.hypot(u-x,v-z);
    const at = sign > 0 ? offset(hill,x,0,z,yaw) : offset(hill,u,0,v,yaw + Math.PI);
    const face = (z+v)>.15 && (x+u)>-26;
    const columns = Math.max(1,Math.round(len/(scale*((face?.69:.95) + .53*rand()))));
    let left=0;
    for (let j=0; j<columns; j++) {
      const runs = Math.max(1,Math.round((level-bottom)/(scale*((face?.407:.65)+.69*rand()))));
      const right=(j+1===columns?columns:j+1+.52*(rand()-.5))*len/columns;
      const w=right-left, x0=(left+right)/2, depth=scale*(.26 + .52*rand());
      const lean=(rand()-.5)*.62;
      const clear=nearSteps(at(x0,level,depth*.52));
      left=right;
      let base = bottom;
      for (let row=1; row<=runs; row++) {
        const crest = row===runs ? level+(clear?-.083:(.077+.5*rand()**2)*scale)
          : bottom + (level-bottom)*(row+.56*(rand()-.5))/runs;
        const h=crest-base, r=w*(.477+.27*rand()), dx=lean*w;
        const roll=.37*(rand()-.5), tilt=.52*(rand()-.5), stagger=(rand()-.5)*w*.38;
        const cut=depth*(clear?.25:.56+rand()*.72);
        const p = (a:number,b:number,c:number) =>
          at(x0+r*a+dx*b+stagger,base+h*(b+a*roll),cut*(c+a*tilt));
        const a=p(-1,-.11,-.38), b=p(1,-.23,-.3), c=p(.77,1,-.37), d=p(-1.06,.97,-.48);
        const lip=p(.03+rand()*.58,-.12,.47+rand()*.2), toe=p(-.92+rand()*.45,.03,.52);
        const l=p(-1.04,.1+rand()*.29,.56+.45*rand()), m=p(.21-rand()*.61,.13,1.237);
        const n=p(.87,-.02+rand()*.29,.48+.36*rand()), s=p(-.81-.17*rand(),.73+.27*rand(),.64);
        const t=p(-.56+.93*rand(),.72+rand()*.36,1.07), q=p(.75+.31*rand(),.68+.29*rand(),.86);
        const chip=p(.21+rand()*.44,.24+.33*rand(),.68+rand()*.67);
        const tone=rand();
        const stone:Finish = tone<.18?'rockLight':tone<.39?'rockDark':tone<.435?'granite':'rock';
        k.quad('rockDark',a,b,lip,toe);
        k.tri('rockDark',b,n,lip);
        k.tri('rockDark',toe,lip,m);
        k.tri('rockDark',lip,n,m);
        k.tri('rockDark',toe,m,l);
        k.tri(stone,l,m,s);
        k.tri(stone,m,t,s);
        k.tri(stone,m,n,chip);
        k.tri(rand()>.72?'rockDark':stone,n,q,chip);
        k.tri(rand()<.21?'rockLight':stone,q,t,chip);
        k.tri(stone,t,m,chip);
        k.tri(stone,a,toe,l);
        k.quad(stone,a,l,s,d);
        k.quad('rockDark',b,c,q,n);
        k.quad(rand()<.23?'moss':row===runs?'rockLight':'rock',d,s,t,c);
        k.tri(stone,c,t,q);
        k.quad('rockDark',a,d,c,b);
        if (!clear && face && rand()<.45) {
          // Displaced chips break up the joints across the face of a bed.
          const w=.137+.194*rand();
          spall(k,p(rand()*1.4-.7,.43+rand()*.45,.96),w,.076+rand()*.24,.121+rand()*.16,yaw+(sign>0?0:Math.PI));
        }
        if (!clear && row===runs && rand()<.35) {
          cushion(k,p(.13,.863,.165),.16+.46*rand(),.65+rand()*.627,seed%1039);
        } else if (!clear && face && rand()<.23) {
          const foot=p(.051,.806,.917);
          k.ball('moss',foot,[r*.59,.089,depth*.21],5,2);
          fern(k,foot,.127+rand()*.337,yaw+(sign>0?0:Math.PI));
        }
        base=crest;
      }
    }
  }
}

// The path follows the gully between two separate abutments. A thin stone
// course spans their heads to form a real tunnel with daylight at both ends.
function terraces(k: YuKit) {
  escarpment(k,[[-2.9,12],[-3.25,8.5],[-6.9,7.1],[-9.6,9],[-12,5],[-14.8,1],[-15.7,-8],
    [-12,-12],[-8,-13.7],[-5.8,-13.9],[-5.8,-7],[-5.48,-3],[-4.65,2.3],[-3.58,6.9],[-2.56,10]],-.12,2.49,1.16);
  escarpment(k,[[-2.74,-13.8],[1.9,-14.1],[4.8,-12.4],[5.6,-7.2],[6.2,-3.3],[7.63,.7],[8.64,3.85],
    [10.3,6.55],[13.2,9.55],[13.8,12],[13.2,14.2],[9,15.4],[4.8,14.9],[2.3,15.54],[.25,13.1],
    [1.1,10],[-.7,6.8],[-1.68,2.9],[-2.45,-3.7]],-.11,2.5,1.06);
  // The north edge rolls back to the foot of the garden wall.
  escarpment(k,[[-14.8,-9.2],[-11.8,-13.7],[-7.4,-15.3],[2.6,-15],[5.1,-10.5],[4.2,-7.6],
    [.2,-5.3],[-8.8,-6.1],[-12.4,-5.3]],2.26,3.75,1.22);
  escarpment(k,[[-15.55,-8.1],[-11.9,-10.1],[-8.8,-6],[-9.76,2.9],[-8.5,6.8],[-10.35,7.4],
    [-14.6,1.2]],2.36,3.4,1.23);
  escarpment(k,[[-12.8,-7.1],[-10.1,-8.9],[-7.8,-7.4],[-7.31,-4.6],[-7.2,4.36],[-9.4,5.5],
    [-11.6,3.6],[-12.8,-1.1]],3.26,4.1,1.19);
  escarpment(k,[[-9.3,-5.8],[-5.5,-6.7],[2.8,-6],[5.93,-1.05],[6.5,2.7],[8,5.1],[8.42,8.42],
    [6.51,10.16],[3.31,9.53],[.04,9.42],[-2.65,8.59],[-6.7,6.3],[-9.2,2.4]],2.37,4.7,1.16);
  escarpment(k,[[-10.75,-5.92],[-8.98,-7.5],[-5.55,-6.9],[-3.48,-4.7],[-4.25,1.31],
    [-6.5,3.96],[-9.1,2.74],[-10.7,.14]],4,5.2,1.18);
  escarpment(k,[[-9.41,-8.5],[-6.3,-10],[-1.2,-9.9],[2.63,-8.85],[3.9,-6.1],
    [2.25,-3.1],[-3.65,-3.4],[-6.54,-3.77]],3.54,5.75,1.12);
  escarpment(k,[[-6.31,-4.9],[-4.8,-7],[-1,-6.27],[1.72,-6.31],[3.69,-3.32],[4.35,-.31],
    [3.67,2.5],[1.03,2.97],[-1.91,2.53],[-5.58,2.1],[-6.84,-.34]],4.57,7,1.02);
  escarpment(k,[[-6,-2.32],[-4.8,-3.34],[-3.34,-2.5],[-2.94,-.25],[-4.7,.69],[-5.99,.01]],6.91,7.16,.58);

  // The low island and the three bends of the bridge follow the inner
  // shore of 428179908. The two branches leave a funnel to the cave.
  escarpment(k,[[-3.32,11.9],[-3.11,15.14],[-.19,18.52],[2.35,21.14],[6.2,23.1],[8.19,22.66],
    [10.11,21.46],[12.9,22.21],[15.52,22.39],[16.16,21.63],[15.89,19.82],[14.44,17.78],[13.28,14.53],[9.81,13.1],
    [1.75,12.68],[1.6,14.75],[-.12,16],[-1.46,14.24],[-1.84,11.74]],-.36,.74,.94);
  escarpment(k,[[-6.5,6.95],[-9,6],[-11.3,12.8],[-10,18.8],[-8.7,23.3],[-8,27.52],[-6.19,31.24],
    [-3.25,28.7],[-2.65,24.65],[-4.63,21.61],[-7.37,22.47],[-7.3,19.46],[-5.83,18.63],[-5.97,16.55],[-6.84,12.28]],-.28,1.36,1.28);
  escarpment(k,[[-7.92,18.16],[-7.75,23.55],[-5.03,21.23],[-4.57,19],[-6.11,18.27]],-.27,.43,.793);
  escarpment(k,[[-11.57,5.12],[-9.77,6.2],[-7.48,7.51],[-8.25,12.24],[-7.41,17.1],[-8.84,20.6],
    [-10.24,18.57],[-11.63,13.5]],1.14,2.89,1.07);

  // East spur. Leave the valley entirely clear except for the overhead
  // slab at +3.20. The shorter bore opens through the spur to Cuixiu Hall.
  escarpment(k,[[11.01,-1.17],[13.88,-1.79],[14.61,-.45],[14.54,3.13],[13.02,3.53],[12.1,2.47]],-.07,3.15,.83);
  escarpment(k,[[17.25,-1.66],[17.95,-1.44],[18.1,-.32],[21.24,.12],[22.08,.88],[18.96,2.63],[16.82,2.94]],-.08,2.58,.86);
  escarpment(k,[[13.82,-1.4],[17.88,-1.43],[18.35,.12],[17.6,2.4],[14.01,2.74]],2.31,2.98,.86);
  escarpment(k,[[6.6,-.99],[7.04,-.33],[8.05,1.36],[8.24,3.1],[6.53,3.92],[5.59,.31]],2.29,3.19,.64);
  k.panel('granite',hill,[9.49,2.91,.62],[5.5,.42,1.48]);
  k.panel('stone',hill,[9.47,3.155,.62],[5.56,.09,1.61]);
  for(const side of [-1,1]) {
    const z=.62+side*.69;
    for (const x of [7.16,9.45,11.67]) k.panel('stone',hill,[x,3.51,z],[.17,.72,.17]);
    for (const y of [3.38,3.75]) k.beam('wine',hill(7.16,y,z),hill(11.67,y,z),.088,7);
    k.beam('rockDark',hill(7,2.71,z),hill(8.6,2.87,z),.18);
    k.beam('rockDark',hill(12,2.71,z),hill(10.48,2.87,z),.18);
  }
}

// Use the end levels for the step count. A short flight has no implied
// ramp and the last tread reaches the adjoining shelf exactly.
function flight(k: YuKit, a: V, b: V, width: number) {
  const [x,y,z]=a, dx=b[0]-x, dz=b[2]-z, h=b[1]-y;
  const count=Math.ceil(h/.162), run=Math.hypot(dx,dz)/count;
  const f=offset(hill,x,y,z,Math.atan2(-dx,dz));
  for (let i=0;i<count;i++) {
    const top=h*(i+1)/count+.004, w=width+.122*Math.sin(1.1*i), c=(i+.5)*run;
    const shift=.12*Math.sin(tau*i/count);
    k.panel(i%3===1?'granite':'rockDark',f,[shift,top/2-.033,c],[w,top+.066,run+.009]);
    k.panel(i%4===1?'rockLight':'paving',f,[shift,top-.026,c-.015],[w+.039,.067,run+.035]);
    if (i%5===2) {
      for(const s of [-1,1]) k.panel('amber',f,[shift+s*.365*w,top-.095,c-run*.5-.009],[.127,.028,.025]);
    }
    if (z>1 && !(i%2) && count>3) for (const s of [-1,1]) {
      const r=.215+.152*Math.sin(i*2.63+s*.26)**2;
      const edge=shift+s*(width*.5+r*.68), at=f(edge,top-.027,c);
      spall(k,at,r,r*1.62,r*1.16,Math.atan2(-dx,dz)-Math.PI*s/2);
      if((i/2+s)%4===2) fern(k,f(edge,top+r*1.15,c),.282,i);
    }
  }
}

// Small bronze hooded fittings, visible from below. Their apertures face
// the tread or water. The sun and the site lighting own the actual wash.
function nightWalk(k: YuKit) {
  for (const [x,y,z] of [
    [2.87,.74,20.61],[4.82,.74,21.37],[8.4,.74,21.57],[11.96,.74,21.17],
    [-6.47,1.36,24.24],[-8.03,1.36,20.58],[5.08,2.5,14.71],[.43,2.5,13.09],
    [-3.49,4.7,7.47],[2.06,4.7,8.94],[-.59,7,2.29],[2.19,7,1.93],
    [7.9,3.2,.64],[12.1,3.15,.92],[10.8,2.5,12.58],
  ]) {
    const f=offset(hill,x,y,z);
    k.panel('rockDark',f,[0,.017,0],[.28,.087,.249]);
    k.panel('ebony',f,[0,.231,-.04],[.083,.415,.1]);
    k.panel('black',f,[0,.423,.037],[.261,.104,.243]);
    k.beam('amber',f(-.104,.355,.113),f(.104,.355,.113),.066,6);
  }
}

function threeBends(k: YuKit) {
  const posts:P[]=[[-5.41,20.33],[-2.72,19.61],[-.74,20.79],[1.97,19.54]];
  const edge=(i:number,s:number):P=>{
    const [x,z]=posts[i], [a,b]=posts[Math.max(0,i-1)], [u,v]=posts[Math.min(3,i+1)];
    const t=Math.atan2(v-b,u-a);
    return [x-s*.71*Math.sin(t),z+s*.71*Math.cos(t)];
  };
  const side=(d:number)=>posts.map((_,i)=>edge(i,d));
  k.slab('stone',plan(hill,[...side(1),...side(-1).reverse()]),.26,.18);
  for(const s of [-1,1]) {
    const rail=side(s);
    rail.forEach(([x,z],i)=>{
      k.panel('granite',hill,[x,-.05,z],[.21,.81,.22]);
      k.panel('stone',hill,[x,.815,z],[.145,.94,.145]);
      k.panel('marble',hill,[x,1.29,z],[.171,.09,.17]);
      if(!i) return;
      const [a,b]=rail[i-1];
      for(const y of [.62,.87,1.12]) k.beam('wine',hill(x,y,z),hill(a,y,b),.079,6);
      k.beam('granite',hill(x,.266,z),hill(a,.266,b),.12,4,.21);
      k.beam('amber',hill(x,.185,z+.052*s),hill(a,.185,b+.052*s),.036);
    });
  }
}

// Both pavilions are six-sided. The eaves of Yixiu rise more sharply at
// each hip. Its silhouette remains visible against the eastern gully wall.
function pavilion(k: YuKit, f: YFrame, upper: boolean) {
  const eave=upper?2.33:2.77, rise=upper?1.62:2.11;
  const radius=upper?2.11:2.38, feet=upper?1.32:1.47;
  const pt=(i:number,r:number,h:number)=>f(r*Math.cos(i*tau/6),h,r*Math.sin(i*tau/6));
  k.post('granite',f(0,-.25,0),feet+.31,.21,6);
  k.post('stone',f(0,-.04,0),feet+.25,.057,6);
  const roofPoint=(i:number,u:number,t:number):V=>{
    const r=radius*(1-t), kick=(upper?.27:.57)*(1-t)**2*Math.abs(2*u-1)**2.45;
    const a=pt(i,r,0), b=pt(i+1,r,0);
    return [a[0]*(1-u)+b[0]*u,a[1]+eave+rise*(.32*t+.68*t*t)+kick,a[2]*(1-u)+b[2]*u];
  };
  for (let i=0;i<6;i++) {
    k.post('granite',pt(i,feet,.015),.135,.148,8,.115);
    k.post('wine',pt(i,feet,.14),.093,eave-.154,8,.082);
    k.beam('ebony',pt(i,feet,eave-.075),pt(i+1,feet,eave-.075),.156,4,.22);
    k.beam('wood',pt(i,feet,eave-.26),pt(i+1,feet,eave-.26),.074);
    k.beam('wine',pt(i,feet,eave-.15),pt(i,radius-.19,eave+(upper?.089:.28)),.112);
    if(upper ? i!==1 && i!==4 : i!==5 && i!==2) {
      for(const y of [.36,.69,.82]) k.beam('wood',pt(i,feet,y),pt(i+1,feet,y),y===.36?.29:.066,4,.066);
    }
    for(let j=0;j<8;j++) {
      const u=j/8, v=(j+1)/8;
      for(let m=0;m<5;m++) {
        const t=m/5, s=(m+1)/5;
        const a=roofPoint(i,u,t), b=roofPoint(i,v,t), c=roofPoint(i,u,s);
        if(m===4) k.tri('tile',a,c,b);
        else k.quad('tile',a,c,roofPoint(i,v,s),b);
        if (m<4 || !j) k.beam(j?'tileEdge':'tileLight',a,c,j?.039:.126,4,j?.053:.17);
        if (!m) {
          k.beam('tileEdge',a,b,.121,4,.144);
          const under=(v:number):V=>{
            const [x,y,z]=roofPoint(i,v,0);
            return [x,y-.079,z];
          };
          k.tri('wood',under(v),under(u),f(0,eave+.075,0));
          k.beam('ebony',under(u),pt(0,0,eave+.055),.049);
          if(j>0 && j<7) k.beam('paper',under(u),under(v),.019);
        }
      }
    }
    const [a,h,b]=roofPoint(i,0,0);
    k.beam('tileLight',roofPoint(i,0,.18),[a,h+.22,b],.071);
    k.beam('amber',pt(i,feet,eave-.142),pt(i+1,feet,eave-.142),.039);
  }
  const tip=eave+rise;
  k.post('tileEdge',f(0,tip-.09,0),.216,.14,8,.157);
  k.post('tileLight',f(0,tip+.05,0),.123,.226,6,.153);
  k.post('tile',f(0,tip+.27,0),.191,.105,6,.058);
  k.beam('ebony',f(0,eave+.03,0),f(0,eave-.25,0),.04);
  k.lantern(f(0,eave-.45,0),.18,.41,'silk');
}

function penjing(k: YuKit, f: YFrame, i: number) {
  const size=.107+(i%4)*.039;
  k.post(i%2?'wood':'granite',f(0,0,0),size*.78,.16,7,size*1.14);
  k.post(i%3?'cedar':'rockDark',f(0,.149,0),size*1.23,.039,7);
  k.post('moss',f(0,.18,0),size,.017,7);
  const h=.18+.119*(i%3);
  const stem=[f(0,.18,0),f(-.08,.18+h*.45,.03),f(.04,.21+h*.7,0),f(-.058,.25+h,.036)];
  k.line('bark',stem,.04);
  for(let j=0;j<4;j++) {
    const t=i*1.65+j*2.83, r=j===3?.056:.173;
    const p=f(r*Math.cos(t),.24+h*(.47+j*.237),r*Math.sin(t));
    k.beam('bark',stem[Math.min(3,j+1)],p,.023);
    k.ball(j<3?'pine':'leaf',p,[size,.067+.018*Math.sin(i*2.1),size*.79],6,3);
  }
}

function planting(k: YuKit) {
  // The tall trees flank the view of Wangjiang. The stepped hollies and
  // bonsai are kept below the sightline from the north porch of Yangshan.
  const pines = [
    [-8.2,5.12,-1.4,7.8,6.2],[3.44,6.89,-.47,6.18,5.7],[-7.3,2.42,6.62,7.1,5.9],
    [6.09,2.47,14.18,3.43,4.28],[9.8,2.45,10.9,4.14,3.55],[11.73,.7,20.1,2.7,3.16],
    [19.14,2.5,1.69,5.05,4.15],[-10.57,2.83,14,6.22,4.85],
    [-4.67,4.63,5.92,3.51,3.94],[9.58,2.46,14.02,3.31,3.21],
    [7.07,4.66,7.28,4.4,3.97],[-7.58,1.32,25.33,4.1,3.43],
  ];
  pines.forEach(([x,y,z,h,d],i)=>{
    if (h>5.5) tree(k,hill(x,y,z),h,d,'pine',83+i);
    else shapedPine(k,hill(x,y,z),h,d,i*2.43);
  });
  tree(k,hill(-6.17,4.61,4.58),9.48,6.91,'maple',106);
  tree(k,hill(-4.14,2.31,8.77),8.96,6.7,'camphor',107);
  tree(k,hill(-9.6,3.68,-11.35),8.42,7.48,'camphor',135);
  tree(k,hill(-7.54,1.33,24.29),8.7,5.7,'maple',76);
  tree(k,hill(15.99,2.87,.74),5.31,4.39,'maple',1064);
  tree(k,hill(-12.22,4.03,-.29),10.81,8.31,'camphor',143);
  tree(k,hill(3.65,3.71,-10.11),10.71,7.54,'maple',149);
  tree(k,hill(-11.05,0,24.64),10.18,7.54,'camphor',140);
  for (const [i,[x,y,z]] of [
    [4.7,.7,18.36],[1.25,2.48,14.36],[6.05,2.48,13.59],[2.46,4.67,8.94],[4.74,4.65,7.9],
    [-4.96,4.65,6.4],[-5.2,6.93,1.39],[-5.68,5.69,-7.26],[-11.64,4.04,-3.55],[.36,3.63,-12.4],
    [9.5,.72,21.5],[-6.7,1.27,25.41],[-7.71,1.34,21.3],[-9.06,2.87,18.6],[-7.86,1.32,28.62],
    [13.2,3.07,2.46],[17.92,2.54,1.28],[10.52,2.44,12.49],[-6.21,4.63,3.02],
    [3.45,.66,20.52],[.82,2.46,12.73],[11.23,2.45,8.37],[7.43,.69,19.32],[-4.58,2.39,8.58],
    [-10.32,2.83,12.89],[-11.03,2.52,14.29],[-10.91,2.8,11.76],[-7.04,1.25,29.18],
    [-4.99,1.23,25.62],[-3.97,1.31,27.3],[-6.1,1.29,25.7],[-5.42,1.34,23.78],
    [-9.01,4.96,-1.08],[-5.74,5.72,-6.71],[-5.03,6.95,1.41],[.68,6.81,-5.63],
    [2.35,6.95,-2.64],[4.55,4.63,5.1],[6.36,4.6,4.43],[6.75,4.68,6.3],[6.36,4.69,8.52],
    [-3.78,4.67,5.39],[-4.3,4.63,6.74],[-1.69,2.4,3.9],[9.23,2.48,12.99],[8.56,2.48,13.41],
    [12.09,2.49,11.66],[10.36,2.43,13.52],[7.05,2.44,11.43],[5.04,2.48,12.16],[8.79,.719,18.93],
  ].entries()) {
    const h=.68+(i%4)*.18,w=1.24+(i%6)*.26;
    if (i%4===0) shrub(k,hill(x,y,z),h,w,220+i);
    else cushion(k,hill(x,y,z),h,w,i*2.39);
  }
  for (const [i,[x,y,z,w,h,d]] of [
    [-4.22,6.64,1.6,.65,.79,.41],[3.52,5.59,2.76,.47,1.15,.6],[4.52,4.73,2.1,.77,.74,.69],
    [6.34,3.2,9.77,.78,1.7,.69],[.9,3.5,9.88,.68,1.37,.53],[-1.26,3.39,9.02,.76,1.35,.81],
    [-3.28,1.23,11.19,.82,1.31,.89],[1.12,1.44,13.56,.73,1.21,.75],[7.32,1.77,15.24,.88,1.05,.61],
    [-2.41,2.77,8.79,1.62,.58,1.11],[-6.21,1.24,22.22,.79,1.38,.65],[14.67,.56,18.71,.89,1.03,.88],
    [14.35,1.14,4.67,1.26,1.87,1.49],[13.91,2.7,4.06,1.64,.63,.87],
    [12.7,2.76,3.71,1.46,.65,.91],[9.27,1.5,4.52,.71,1.54,.83],
    [-3.47,5.27,3.44,.97,.87,1.21],[3.27,4.77,3.92,.82,1.62,.88],[3.76,4.83,5.07,1.06,1.17,1.27],
    [3.41,4.63,7.79,.79,1.29,1.31],[4.13,4.74,7.16,1.18,.74,.91],[-2.94,3.07,8.84,.66,1.06,.81],
    [8.62,2.77,11.47,1.18,1.18,.74],[8.02,2.72,12.22,1.21,.87,.95],
    [5.38,2.64,14.07,.95,1.18,1.21],[8.25,1.11,16.01,1.03,1.39,1.11],[6.99,1.22,16.39,1.02,.87,.83],
    [12.47,1.83,15.07,.83,1.36,.84],[11.51,.85,16.65,1.36,.54,.93],
    [-8.31,2.97,15.76,1.28,.93,.88],[-6.94,1.69,23.42,1.24,.84,.89],
    [-4.83,1.26,25.57,.68,1.04,1.13],[-7.21,1.14,27,.91,.79,1.39],
  ].entries()) rock(k,hill(x,y,z),[w,h,d],760+i,i%3===2?1:0);
  // Low stone stands and differently trained trees above the waterline.
  for (const [i,[x,z,top]] of [
    [3.66,19.72,.092],[4.21,20.6,.35],[5.74,20.95,.212],[6.23,21.54,.118],[6.86,21.67,.284],
    [7.25,20.97,.372],[8.58,21.29,.112],[9.49,20.624,.176],[10.25,20.32,.056],[10.67,21.42,.213],
  ].entries()) {
    const f=offset(hill,x,.74,z,.51*Math.cos(i*1.2));
    rock(k,f(0,top*.49,0),[.473,top*.643+.01,.42],8691+i,0);
    k.panel('granite',f,[0,top,0],[.531,.086,.439]);
    penjing(k,offset(f,0,top+.043,0),i);
  }
}

export function greatRockery(k: YuKit): void {
  terraces(k);
  threeBends(k);
  for(const [a,b,w] of stairs) flight(k,a,b,w);
  nightWalk(k);
  pavilion(k,offset(hill,0,7,0,-.19),true);
  pavilion(k,offset(hill,14.39,.77,20.85,.18),false);
  planting(k);
}
