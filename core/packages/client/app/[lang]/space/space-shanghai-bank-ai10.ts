import { block, type Plan, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Deheng Road at Jiming Road, south of the Jingyao apartments.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214330/439051
// Adjacent z19 tiles x439050-54 y214329-32 show two lines of street trees,
// the long grass strip between the ramps, a break around the service hut,
// and the staggered flowering border. Leave the fenced lots to the south bare.
// https://www.openstreetmap.org/way/1251516399
// https://m.thepaper.cn/newsDetail_forward_20726287 (aerial, southeast view)
// The planting heights, hedge depth, retaining edges and lights are estimated.
const centre: Point = [-2477,9404];
const at = (x:number,y:number,z:number):Vec3 => [x-centre[0],y,z-centre[1]];
const local = ([x,z]:Point):Point => [x-centre[0],z-centre[1]];
const pair = [-1,1] as const;
const tau = Math.PI * 2;

export const bankAI10: ShanghaiSite = {
  key: 'bankAI10', ways: [],
  build(lots, material, _font, roads) {
    const {g,finish,group} = block('Deheng and Jiming planted verges',centre,lots,material);
    const turf = new Members(g,bedding(finish('Median turf',0x718649,.02,.95,.028)));
    const deep = new Members(g,bedding(finish('Evergreen lower crown',0x234a36,.01,.96,.017)));
    const green = new Members(g,bedding(finish('Street canopy',0x47773c,.014,.91,.022)));
    const flower = new Members(g,bedding(finish('Pink hedge',0xa75d68,.02,.9,.035)));
    const leaf = new Members(g,plantMaterial(finish('Leaf tips',0xc2df97,.013,.88,.026)));
    const bark = new Members(g,finish('Plane tree bark',0x65584a,.04,.84,.029));
    const stone = new Members(g,finish('Paving and coping',0xb6b1a3,.07,.7,.08));
    const iron = new Members(g,finish('Metal railing',0x40484a,.37,.55,.044));
    const light = new Members(g,finish('Warm road lamp',0xffe0ad,.11,.36,2.08));
    let state = 169120743;
    const rand = () => {
      state = (Math.imul(1664525,state)+1013904223)>>>0;
      return state/4294967296;
    };

    // Test stems and every ground fixture against the actual line widths,
    // including the service lane and the separate pedestrian crossing.
    const segments:{a:Point;b:Point;half:number}[]=[];
    for(const road of roads) {
      if(road.bridge)continue;
      for(let i=1;i<road.points.length;i++){
        const a=road.points[i-1], b=road.points[i];
        if(Math.min(a[0],b[0])>-2330 || Math.max(a[0],b[0])<-2595 ||
           Math.min(a[1],b[1])>9560 || Math.max(a[1],b[1])<9290)continue;
        segments.push({a,b,half:road.width/2});
      }
    }
    const clearance = (x:number,z:number) => segments.reduce((gap,{a,b,half})=>{
      const dx=b[0]-a[0], dz=b[1]-a[1];
      const t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
      return Math.min(gap, Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz) - half);
    }, Infinity);
    function bed(m:Members,points:Plan,top=.082) {
      g.extrude({points:points.map(local)},-.54,top+.54,m.material);
    }
    function crown(m:Members,x:number,z:number,y:number,r:number,h:number,phase:number,n=5) {
      const low:Vec3[]=[], high:Vec3[]=[];
      const start=at(x,y-h,z),end=at(x+.12*r,y+h,z-.077*r);
      for(let i=0;i<n;i++){
        const a=phase+tau*i/n, w=r*(.86+.23*rand());
        low.push(at(x+Math.cos(a)*w,y-(.2+.23*rand())*h,z+Math.sin(a)*w));
        high.push(at(x+Math.cos(a+.33)*w*.89,y+(.26+.27*rand())*h,z+Math.sin(a+.33)*w*.89));
      }
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        m.triangle(start,low[i],low[j]);
        m.quad(low[i],high[i],high[j],low[j]);
        m.triangle(end,high[j],high[i]);
      }
    }
    function plane([x,z]:Point,height:number,r:number,young=false) {
      const gap = clearance(x,z);
      if(gap<.84)return;
      // The tips and lateral forks extend beyond the primary lobe.
      r = Math.min(r,(gap-.087)/1.29);
      const a=rand()*tau, h=height*(.91+.17*rand());
      const fork=at(x+.096*Math.cos(a),h*.373,z+.096*Math.sin(a));
      bark.strut(at(x,-.49,z),fork,.031*h,5);
      for(let j=0;j<(young?2:3);j++){
        const t=a+2.31*j, reach=(j===0 ? .12 : .55)*r;
        const u=x+reach*Math.cos(t), v=z+reach*Math.sin(t),y=h*(j===0 ? .756 : .592+rand()*.094);
        bark.strut(fork,at(u,y,v),h*(j===0 ? .022 : .015),3);
        crown(j===0?(rand()<.24?turf:green):j===1?deep:green,u,v,y,r*(j===0 ? .85 : .618),h*(.23+.044*rand()),t);
      }
      for (let i=0;i<(young?4:8);i++) {
        const t=a+i*2.41,dx=Math.cos(t),dz=Math.sin(t),level=rand();
        const u=x+dx*r*(.86-level*.24),v=z+dz*r*(.86-level*.24),y=h*(.58+level*.28);
        const tip=(side:number,k:number)=>at(u+(dx*k-dz*side)*r*.29,y+k*h*.166,v+(dz*k+dx*side)*r*.29);
        leaf.quad(tip(-1,-1),tip(-1,1),tip(1,1),tip(1,-1),.002,.997,.444,.008);
      }
    }
    function luminaire([x,z]:Point,dx:number,dz:number,h:number) {
      const gap = clearance(x,z);
      if(gap<.6)return;
      const reach = Math.min(1,(gap-.188)/2.31);
      dx *= reach;
      dz *= reach;
      const foot=at(x,-.41,z),top=at(x,h,z),knee=at(x+dx*.63,h+.28,z+dz*.63);
      const tail=at(x+dx*1.44,h+.43,z+dz*1.44);
      iron.strut(foot,at(x,.83,z),.247,6);
      iron.strut(at(x,.83,z),top,.132,5);
      iron.strut(top,knee,.106);
      iron.strut(knee,tail,.104);
      iron.strut(tail,at(x+dx*2.31,h+.43,z+dz*2.31),.378,4,.17);
      light.strut(at(x+dx*1.49,h+.323,z+dz*1.49),at(x+dx*2.26,h+.323,z+dz*2.26),.315,4,.074);
    }

    // The northern footpath runs between the forecourt lane and the avenue.
    // Break the trees at the pedestrian crossings and the gate to the flats.
    const north = (x:number) => 9352.5-(x+2505.3)*41.9/176.1;
    const south = (x:number) => 9398-(x+2494.6)*39.6/178.4;
    for(const x of [-2522,-2516,-2508,-2477,-2466,-2453,-2436,-2427,-2417,-2406,-2397,-2390,-2377,-2361]) {
      const z=north(x)-(x<-2490 ? 12.05 : 9.07);
      if(z>9313)plane([x,z],7.15+1.25*rand(),2.38+.67*rand());
    }
    for(const x of [-2501,-2460,-2421,-2383]) luminaire([x,north(x)-8.34],.231,.973,7.8);
    // The median comprises a blunt nose, two parallel open cuts and a strip
    // of grass. No deck is placed over a vehicle lane or across a footpath.
    bed(turf,[[-2525.9,9361.3],[-2504,9356.97],[-2501.4,9367.92],
      [-2494.74,9384.56],[-2491.55,9391.96],[-2514.83,9400.46],[-2520.5,9381.3],[-2527.43,9366.12]]);
    const verge = (x:number,s:number):Point=>[x,s<0?north(x)+14.08:south(x)-13.72];
    const a=-2501.4,b=-2352.86;
    const island:Plan=[verge(a,-1),verge(-2383,-1),[-2383,9349],[-2366,9347],
      verge(-2366,-1),verge(b,-1),verge(b,1),verge(-2494.74,1)];
    bed(turf,island,.093);
    function retaining(start:number,end:number,s:number) {
      const [x0,z0]=verge(start,s),[x1,z1]=verge(end,s);
      const n=Math.ceil((end-start)/6.18);
      const rail=(f:number,y:number)=>at(x0+f*(x1-x0),y,z0+f*(z1-z0));
      stone.strut(rail(0,-.075),rail(1,-.075),.41,4,.77);
      for(const y of [.82,1.26])iron.strut(rail(0,y),rail(1,y),.068);
      for(let j=0;j<=n;j++)iron.strut(rail(j/n,.284),rail(j/n,1.295),.097);
    }
    retaining(a,-2383,-1);
    retaining(-2366,b,-1);
    retaining(-2494.74,b,1);
    for (const x of [-2491,-2479,-2463,-2443,-2425,-2402,-2386,-2361]) {
      const z=(north(x)+south(x))*.5+2.6*Math.sin(x*.294);
      plane([x,z],4.35+1.5*rand(),1.75,true);
      for(const s of pair) crown(s===1?green:deep,x+s*1.3,z+s*.44,.48,1.22,.57,rand()*tau,4);
    }
    // A grass verge and low guard finish the island nose at the crossing.
    for (const side of pair) {
      const post = (k:number,y:number) => at(-2501+side*5.61+1.366*k,y,9369.88+4.64*k);
      for(let k=0;k<4;k++)iron.strut(post(k,.046),post(k,.98),.078);
      for(const y of [.48,.957])iron.strut(post(0,y),post(3,y),.066);
    }
    for(let j=0;j<15;j++) {
      const x=-2497+j*9.96;
      const l=x-3.96,r=x+3.96;
      bed(stone,[[l,south(l)+4.36],[r,south(r)+4.36],[r,south(r)+7.63],[l,south(l)+7.63]],.063);
      if (j%3!==2) {
        bed(deep,[[l+.24,south(l)+4.59],[r-.24,south(r)+4.59],[r-.24,south(r)+6.86],[l+.24,south(l)+6.86]],.48);
        for(let i=-2;i<=2;i++)crown(j%4===3?green:flower,x+i*1.32,south(x+i*1.32)+5.69,.71,1.09,.464,rand()*tau,4);
      } else plane([x,south(x)+5.93],5.88,2.14,true);
      if(j%4===0)luminaire([x-4.45,south(x)+7.37],-.217,-.976,7.58);
    }
    // The neighbouring west verge ends at x=-2575. Continue around the
    // corner only as far as the Jiming crossing before the vacant lot.
    bed(stone,[[-2575,9399.31],[-2555.9,9394.86],[-2554.5,9398.3],[-2575,9402.91]],.051);
    bed(turf,[[-2575,9402.91],[-2554.5,9398.3],[-2550.66,9404.36],[-2548.66,9413.3],[-2575,9415.31]]);
    for(const x of [-2571.3,-2564.46,-2556.72]) plane([x,9408.35-(x+2572)*.24],7.6,3.03);

    // Jiming Road runs between undeveloped plots south of the intersection.
    // Both tree rows follow its survey tangent and stop before Dezhou Road.
    const dx=46.5/Math.hypot(46.5,126.3),dz=126.3/Math.hypot(46.5,126.3);
    const side=(t:number,q:number):Point=>[-2519.2+dx*t+dz*q,9440.6+dz*t-dx*q];
    for(const s of pair) {
      bed(green,[side(-10,s*4.73),side(100,s*3.84),side(100,s*8.82),side(-10,s*8.82)],.075);
      for(let j=0;j<15;j++) {
        const k=-7.24+j*7.31+(rand()-.5)*1.08;
        plane(side(k,s*(6.43+rand()*.48)),8.21+rand()*2.29,3.23+rand()*.53);
        if (j%2===0) {
          const [x,z]=side(k+2.39,5.96*s);
          crown(deep,x,z,.47,1.58,.65,rand()*tau);
        }
        if (s===1&&j%5===0)luminaire(side(k+3.73,4.62),-dz,dx,7.93);
      }
    }
    for(const m of [turf,deep,green,flower,leaf,bark,stone,iron,light])m.flush();
    return group();
  },
};
