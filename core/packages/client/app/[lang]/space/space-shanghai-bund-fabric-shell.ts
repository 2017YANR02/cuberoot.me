import * as THREE from 'three';
import { front, length, localFace, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { arcLength, corner, level, parapet, pi, route, topFloor, type Market } from './space-shanghai-bund-fabric-kit';
import { inscription } from './space-shanghai-bund-fabric-signs';
import type { Members } from './space-shanghai-tower-members';

export const opening: Plan = [[38,17.7],[46.16,17.7],[46.16,21.02],[38,21.02]];

function podium(k: Market, footprint: Plan) {
  const {m,slab} = k;
  const plate = (ring: Plan, bottom: number, y: number, skin: Members, holes: Plan[] = [], roof=false) => {
    const cap = new THREE.ShapeGeometry(shanghaiShape({points:ring,holes})).rotateX(-pi/2);
    k.g.add(cap,roof ? m.paving.material : m.floor.material,[0,y,0]);
    const back = new THREE.ShapeGeometry(shanghaiShape({points:ring,holes})).rotateX(-pi/2);
    const idx=back.index!;
    for (let i=0;i<idx.count;i+=3) {
      const tmp=idx.getX(i); idx.setX(i,idx.getX(i+2)); idx.setX(i+2,tmp);
    }
    back.computeVertexNormals();
    k.g.add(back,skin.material,[0,bottom,0]);
    // The facade closes the outer slab edge. A second vertical surface
    // here would sit on top of the copper panel, even across the windows.
    const sides=ring===footprint ? holes : [ring,...holes];
    for (const loop of sides) loop.forEach(([x,z],j)=>{
      const [a,b]=loop[(j+1)%loop.length];
      skin.quad([x,bottom,z],[x,y,z],[a,y,b],[a,bottom,b]);
    });
  };
  const apron: Plan = [[0,0],[63.30,0],[63.30,30.8]];
  for (let j=1;j<=32;j++) apron.push(planPoint(corner, arcLength*(1-j/32),2.3));
  apron.push([0,42.9]);
  plate(apron,0,level[0],m.granite);

  // A continuous opening over both banks of escalators. The ceiling drops
  // below the floor structure but never bridges the escalator well.
  const lower: Plan = [[.08,.08],[61,.08],[61,30.8]];
  for (let j=1;j<=32;j++) lower.push(planPoint(corner,arcLength*(1-j/32)));
  lower.push([.08,40.6]);
  plate(footprint,5.59,level[1],m.plaster,[opening]);
  slab(m.plaster,lower,4.58,5.585,[opening]);
  plate(footprint,level[2]-1.21,level[2],m.plaster,[opening]);
  plate(footprint,13.58,topFloor,m.plaster,[],true);
}

function elevation(k: Market, f: Face, span: number, bays: [number,number][], name: [number,number]) {
  const {m,facePanel,across,up} = k;
  const wall = (a:number,b:number,lo:number,hi:number) => {
    const rows=[lo,...[7.29,7.88,11.05,11.74,14.65,15.25].filter(y=>y>lo && y<hi),hi];
    for (let i=1;i<rows.length;i++) {
      const y=(rows[i]+rows[i-1])/2;
      const coat = (y>7.29 && y<7.88 || y>11.05 && y<11.74 || y>14.65 && y<15.25) ? m.band : m.copper;
      facePanel(coat,f,(a+b)/2,y,0,b-a,rows[i]-rows[i-1]);
    }
  };
  let last=-span/2;
  for (const [center,width] of bays) {
    const broad=width>6, left=center-width/2, right=center+width/2;
    const y0=broad ? 5.59 : 6.36, y1=broad ? 16.39 : 14.65;
    if (left>last) wall(last,left,5.59,parapet);
    if (y0>5.59) wall(left,right,5.59,y0);
    wall(left,right,y1,parapet);
    last=right;
    // Deep reveals, narrow operable joinery and the diamond inside the bays.
    for (const [u,v] of [[left,right],[right,left]]) {
      const out=broad ? .034 : -.24;
      m.band.quad(f(u,y0),f(u,y1),f(u,y1,out),f(u,y0,out));
      m.band.quad(f(u,u<v?y0:y1),f(v,u<v?y0:y1),f(v,u<v?y0:y1,out),f(u,u<v?y0:y1,out));
    }
    const d=broad ? .039 : -.223;
    facePanel(m.pane,f,center,(y0+y1)/2,d,width,y1-y0);
    const n=broad ? 8 : 4;
    for (let j=0;j<=n;j++) up(m.silver,f,left+width*j/n,y0,y1,d+.069,.101);
    for (let j=0;j<=(broad?7:6);j++) {
      const y=y0+(y1-y0)*j/(broad?7:6);
      across(m.silver,f,left,right,y,d+.059,.112,.096);
    }
    if (!broad) {
      const y=(y1+y0)/2, a=width*.278;
      const loop=[f(center-a,y,-.076),f(center,y+a,-.076),f(center+a,y,-.076),f(center,y-a,-.076)];
      m.steel.chain(loop,.095,4,true);
      across(m.silver,f,center-a*.48,center+a*.48,y+.47,-.032,.079);
      for (const side of [-1,1]) up(m.silver,f,center+side*a*.48,y-.698,y+.679,-.032,.076);
      for (const s of [-1,1]) {
        const y2=y+s*2.31;
        across(m.silver,f,center-width*.235,center+width*.235,y2,-.089,.067);
      }
    }
  }
  if (last<span/2) wall(last,span/2,5.59,parapet);
  across(m.steel,f,-span/2,span/2,parapet-.013,0,.22,.084);
  // The old market sign is still in the district's October exterior view.
  const [mid,len]=name;
  const logo=mid-len*.5-1.58;
  m.gold.chain(route(24,i=>f(logo+.824*Math.cos(2*pi*i/24),16.06+.824*Math.sin(2*pi*i/24),.091)),.068);
  m.gold.chain(route(14,i=>f(logo+.433*Math.sin(pi*i/7),15.37+.098*i,.101)),.169);
  inscription(k,m.gold,f,'上海南外滩轻纺面料市场',mid,16.1,.103,len,Math.min(1.31,.086*len),true);
}

function serviceWalls(k: Market) {
  const {m,plan,box,facePanel,across,up} = k;
  const [ne,ee,v,,,se,sw,nw] = plan;
  const wall = (a:Point,b:Point,n:number,ground:Point) => {
    const f=front(a,b), w=length(a,b);
    const lower=a===nw ? front(nw,ground) : front(ground,nw), span=length(ground,nw);
    facePanel(m.copper,f,0,(parapet+5.59)/2,0,w,parapet-5.59);
    facePanel(m.copper,lower,0,(level[0]+5.59)/2,0,span,5.59-level[0]);
    for (const y of [5.62,10.12,14.65,17.39]) across(m.band,f,-w/2,w/2,y,.049,.153,.25);
    for (let i=0;i<n;i++) {
      for (let j=0;j<3;j++) {
        const edge=j===0 ? lower : f, u=(i+.5-n/2)*(j===0 ? span : w)/n;
        const y=level[j]+1.98;
        if (i===1 && j===0) {
          box(m.steel,edge,u,level[0]+1.32,.068,2.74,2.64,.109);
          for (let l=0;l<10;l++) across(m.silver,edge,u-1.34,u+1.34,level[0]+.19+.235*l,.139,.05);
        } else {
          facePanel(m.pane,edge,u,y,.034,2.35,1.815);
          up(m.silver,edge,u,y-.908,y+.908,.081,.073);
          across(m.steel,edge,u-1.24,u+1.24,y-.901,.078,.135);
        }
      }
    }
  };
  wall(nw,ne,10,[61,0]);
  wall(sw,nw,7,[0,40.6]);
  // The back of the east and south wings step into the cylindrical corner.
  for (const [a,b] of [[ee,v],[plan[4],se]]) {
    const f=front(a,b);
    facePanel(m.copper,f,0,(parapet+5.59)/2,0,length(a,b),parapet-5.59);
    across(m.band,f,-length(a,b)/2,length(a,b)/2,parapet-.085,0,.18,.19);
  }
  up(m.granite,localFace(.117,40.52,0),0,level[0],5.59,0,.252);
  up(m.granite,localFace(60.92,.117,0),0,level[0],5.59,0,.252);
}

// Original cut-paper tailoring study. The two jacket silhouettes and the
// sewing machine are projected onto the curved panel as narrow, planar
// strips so chords cannot cut through the billboard. There is no photo map.
function sewingPanel(k: Market, f: Face) {
  const {m} = k;
  function print(b:Members, ring:Plan, depth:number) {
    const xs = ring.map(p=>p[0]);
    const steps = [...new Set(xs)].sort((a,b)=>a-b);
    for (let j=1;j<steps.length;j++) {
      const low=steps[j-1], high=steps[j], centre=(low+high)*.5;
      const section: [number,number][]=[];
      for (let i=0;i<ring.length;i++) {
        const [x,y]=ring[i], [u,v]=ring[(i+1)%ring.length];
        if ((x<centre)===(u<centre)) continue;
        const h=(s:number)=>y+(s-x)*(v-y)/(u-x);
        section.push([h(low),h(high)]);
      }
      section.sort((a,b)=>(a[0]+a[1])-(b[0]+b[1]));
      for (let i=0;i<section.length;i+=2) {
        const [a,b0]=section[i], [c,e]=section[i+1];
        const count=Math.ceil((high-low)/.42);
        const at=(s:number,t:number,p:number)=>f(low+p*(high-low),6.16+s+p*(t-s),depth);
        for (let n=0;n<count;n++) {
          const p=n/count,q=(n+1)/count;
          const v0=at(a,b0,p),v1=at(a,b0,q),v2=at(c,e,q),v3=at(c,e,p);
          if ((c-a)*(1-q)+(e-b0)*q>1e-5) b.triangle(v0,v1,v2);
          if ((c-a)*(1-p)+(e-b0)*p>1e-5) b.triangle(v0,v2,v3);
        }
      }
    }
  }
  const ink=m.steel, shadow=m.band;
  print(m.taupe,[[-5.61,0],[-5.61,12.96],[-4.22,12.96],[-4.45,7.2],[-3.12,6.5],[-2.24,0]],.046);
  print(m.copper,[[-4.94,0],[-4.9,8.7],[.85,8.7],[.85,0]],.065);
  // Plinth, wheel and arm of the sewing machine.
  print(shadow,[[-1.92,8.9],[1.62,8.9],[1.62,9.2],[-1.92,9.2]],.049);
  print(ink,[[-1.54,9.33],[-1.54,10.55],[.78,10.55],[.94,10.37],[1.04,9.26],[.25,9.26],
    [.23,9.89],[-1,9.89],[-1,9.33]],.067);
  m.steel.chain(route(18,i=>f(1.35+.385*Math.cos(2*pi*i/18),16.41+.612*Math.sin(2*pi*i/18),.073)),.11);
  for(let j=0;j<3;j++) {
    const s=.37*Math.sin(j*pi/3), h=.604*Math.cos(j*pi/3);
    ink.strut(f(1.35+s,16.41+h,.076),f(1.35-s,16.41-h,.076),.046);
  }
  print(m.gold,[[-1.435,10.20],[.844,10.20],[.851,10.289],[-1.435,10.289]],.084);
  print(ink,[[-1.321,9.184],[-1.289,9.494],[-1.238,9.494],[-1.25,9.184]],.092);
  print(shadow,[[.188,10.48],[.188,11.443],[.286,11.443],[.286,10.48]],.09);
  print(m.wine,[[.015,10.609],[.015,11.32],[.452,11.32],[.452,10.609]],.106);
  m.steel.strut(f(.014,17.432,.131),f(-1.277,16.799,.115),.028);
  print(m.ivory,[[-2.89,0],[-3.13,8.91],[-2.51,9.56],[-1.82,9.56],[-1.39,9.21],[-1.08,0]],.085);
  print(ink,[[-4.64,.02],[-4.48,7.06],[-4.23,8.17],[-2.77,8.74],[-1.92,4.16],[-1.14,8.59],
    [.02,8.04],[.51,6.51],[.83,.02]],.099);
  print(shadow,[[-3.33,8.55],[-2.88,8.85],[-2.04,3.1],[-3.71,7.07],[-3.07,7.43]],.118);
  print(m.taupe,[[-1.28,8.78],[-.66,7.66],[-1.13,7.3],[-.4,7.05],[-1.94,3.12]],.122);
  print(m.taupe,[[-2.59,8.997],[-2.577,9.986],[-1.811,9.986],[-1.814,8.997]],.125);
  print(m.box,[[-2.834,9.034],[-2.112,8.318],[-2.53,7.665]],.144);
  print(m.box,[[-1.46,9.03],[-2.177,8.319],[-1.699,7.66]],.144);
  print(m.wine,[[-2.46,8.15],[-1.84,8.15],[-2.04,7.63],[-1.82,5.9],[-1.97,4.94],[-2.28,5.96],[-2.17,7.64]],.139);
  // Pocket square, welt, sleeve seam and the pinstripes in the swatch panel.
  print(m.box,[[-.997,4.882],[-.821,5.19],[-.625,5.009],[-.422,5.338],[-.163,4.992]],.148);
  print(m.taupe,[[-1.121,4.709],[-1.114,4.899],[.014,5.045],[.041,4.839]],.159);
  print(m.taupe,[[-4.094,.066],[-3.832,5.228],[-3.724,4.887],[-4.014,.038]],.138);
  for(let n=0;n<8;n++) {
    const x=-4.323+.213*n;
    print(m.band,[[x,.384],[x+.33,3.658],[x+.36,3.66],[x+.029,.387]],.125);
  }
  print(m.canvas,[[.17,0],[1.26,5.92],[2.18,7.16],[2.9,7.62],[3.57,7.62],[4.71,6.57],[5.36,3.19],[5.61,0]],.157);
  print(shadow,[[.22,0],[.98,5.52],[2.47,6.99],[2.85,2.26],[3.77,6.93],[4.94,5.71],[5.48,.03]],.179);
  print(m.steel,[[2.01,6.23],[2.48,7.07],[2.78,2.18],[1.35,5.26],[2.17,5.77]],.2);
  print(m.taupe,[[3.8,6.96],[4.31,6.19],[3.7,5.73],[4.2,5.59],[2.95,2.07]],.21);
  print(m.copper,[[2.914,7.609],[2.914,8.272],[3.57,8.272],[3.57,7.609]],.174);
  print(m.steel,[[2.799,7.214],[3.193,7.06],[3.564,7.222],[3.584,6.729],[3.183,6.897],[2.751,6.681]],.218);
  print(m.gold,[[1.29,3.95],[1.64,4.31],[3.91,2.67],[3.74,2.31]],.235);
  for(let j=0;j<16;j++) {
    const x=1.674+.133*j,y=10.432-.096*j,t=j%4 ? .111 : .22;
    m.steel.strut(f(x,y,.249),f(x-.716*t,y-t,.249),.033);
  }
  for (let i=0;i<2;i++) m.gold.strut(f(2.866,7.739-i*.764,.219),f(2.866,7.739-i*.764,.253),.135,6);
  for (let i=0;i<3;i++) m.gold.strut(f(-1.93,8.41-i*.74,.145),f(-1.93,8.41-i*.74,.17),.11,6);
}

function cornerDrum(k: Market) {
  const {m,plan,slab} = k;
  const [a,b] = [plan[2],plan[4]], r=5.63;
  const l=length(a,b), t=Math.sqrt(r*r-l*l/4)/l;
  const cx=(a[0]+b[0])*.5-(b[1]-a[1])*t, cz=(a[1]+b[1])*.5+(b[0]-a[0])*t;
  const t0=Math.atan2(a[0]-cx,a[1]-cz), t1=Math.atan2(b[0]-cx,b[1]-cz), mid=(t0+t1)/2;
  const f: Face = (s,y,d=0) => [cx+(r+d)*Math.sin(mid+s/r),y,cz+(r+d)*Math.cos(mid+s/r)];
  const limit=(t0-t1)*r/2;
  const arc=(b:Members,y0:number,y1:number,d:number,half=limit,n=32) => {
    for (let i=0;i<n;i++) {
      const x=half*(2*i/n-1), u=half*(2*(i+1)/n-1);
      b.quad(f(x,y0,d),f(u,y0,d),f(u,y1,d),f(x,y1,d));
    }
  };
  const outline: Plan = [plan[7],plan[0],plan[1],a];
  for (let i=1;i<32;i++) outline.push(planPoint(f,limit*(1-i/16)));
  outline.push(b,plan[5],plan[6]);
  podium(k,outline);
  arc(m.band,5.59,6.16,0);
  arc(m.ivory,6.16,parapet,0);
  arc(m.ivory,parapet,19.56,0,pi*r,96);
  arc(m.steel,19.56,19.78,.006,pi*r,96);
  arc(m.copper,19.78,21.76,.006,pi*r,96);
  const cap = Array.from({length:96},(_,i)=>planPoint(f,pi*r*(i/48-1),.122));
  slab(m.band,cap,21.76,21.85);
  const lip=(y:number,d:number,h:number)=>m.steel.chain(route(96,i=>f(pi*r*(i/48-1),y,d)),h);
  lip(19.62,.082,.134);
  lip(21.83,.116,.083);
  sewingPanel(k,f);
  inscription(k,m.gold,f,'SOUTH BUND SOFT SPINNING MATERIAL MARKET',0,20.94,.108,15.65,.58);
}

function rooftop(k: Market) {
  const {m,rect,up,across,plan,facePanel} = k;
  // Rear parapets hide the plant. Only a trellis and a few tree crowns
  // rise past the street wall in the street-level photographs.
  for (const [a,b] of [[plan[5],plan[6]],[plan[0],plan[1]],[plan[6],plan[7]],[plan[7],plan[0]]]) {
    const f=front(a,b);
    facePanel(m.band,f,0,(parapet+topFloor)/2,-.195,length(a,b),parapet-topFloor);
    across(m.copper,f,-length(a,b)/2,length(a,b)/2,parapet-.047,-.097,.218,.09);
  }
  rect(m.silver,21,15.92,10.5,23,2.26,9);
  rect(m.steel,21,17.08,10.5,23.22,.068,9.19);
  for(let j=0;j<5;j++) {
    rect(m.granite,13+j*4,16.01,15.04,3.65,1.35,.14);
    for(let n=0;n<4;n++) rect(m.steel,13+j*4,15.6+n*.27,15.16,3.4,.11,.115);
  }
  const f=localFace(5,41,0);
  for (let j=0;j<=7;j++) {
    for (const d of [-5,0]) up(m.steel,f,j*4.92,topFloor,18.64,d,.119);
    m.steel.strut(f(j*4.92,18.64,-5),f(j*4.92,18.64,0),.125);
    if (j!==7) m.glass.quad(f(j*4.92,18.61,-5),f(j*4.92,18.61,0),f((j+1)*4.92,18.61,0),f((j+1)*4.92,18.61,-5));
  }
  for (const d of [0,-2.5,-5]) across(m.steel,f,0,34.44,18.62,d,.126);
  for (const [x,z] of [[8,33],[43,38],[56.5,22.7],[58.3,17.1],[58.1,8.3]]) {
    rect(m.granite,x,15.19,z,2.5,.8,2.18);
    m.wood.strut([x,15.52,z],[x,18.32,z],.185,6);
    for (let j=0;j<5;j++) {
      const a=j*2.4;
      const geo=new THREE.IcosahedronGeometry(1,0).scale(1.41,1+.057*j,1.25);
      k.g.add(geo,j%3?m.green.material:m.grass.material,[x+Math.cos(a),17.76+j*.208,z+Math.sin(a)]);
    }
  }
}

export function shell(k: Market) {
  const {plan} = k;
  const south = front(plan[5],plan[6]), east=front(plan[0],plan[1]);
  const a=length(plan[5],plan[6]), b=length(plan[0],plan[1]);
  elevation(k,south,a,[[5.52-a/2,9.14],[16.37-a/2,5.03],[26.11-a/2,5.03],[35.67-a/2,5.03],[45.18-a/2,5.03]],
    [31.48-a/2,30.51]);
  elevation(k,east,b,[[4.54-b/2,4.75],[12.96-b/2,4.75],[20.42-b/2,4.75],[28.32-b/2,7.86]],
    [12.21-b/2,18.52]);
  serviceWalls(k);
  cornerDrum(k);
  rooftop(k);
}
