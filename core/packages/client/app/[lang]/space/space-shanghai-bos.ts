import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { between, length, localFace, panel, planPoint, wall, type Face, type Lot, type Plan } from './space-shanghai-block';
import { bank } from './space-shanghai-bank';
import { outside, sheet } from './space-shanghai-residential';
import { up } from './space-shanghai-tower-layout';
import { reflectivePool } from './space-shanghai-glass';
import { blend } from './space-shanghai-loft';
import model from './space-shanghai-bos.json';

export function bankShanghai(lots:Lot,material:MaterialFactory){
  const k=bank('Bank of Shanghai',[116.78,1289.77],lots,material,0x8da6b7,'laminate');
  const {g,slab,satin,post,trim,granite}=k;
  const buff=k.finish('grey granite',0xc5bdb2,.129,.492,.104);
  const pale=k.finish('vertical reveal',0xdad6ca,.195,.418,.123);
  const crest=k.finish('crown lights',0xd9eeff,.278,.276,1.86);
  const base=localFace(0,0,-39.59*Math.PI/180);
  const {tiers,foot}=model;
  function curtain(f:Face,l:number,r:number,d:number,lo:number,hi:number,n:number,light=false){
    const rows=[lo,...tiers.filter(y=>y>lo+.1&&y<hi-.1),hi];
    const start=tiers.filter(y=>y<=lo).length;
    const m=light?k.entrance:k.windows;
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],h=rows[i];
      sheet(m,f,a,h,l,r,d,0,start+i-1,n,start+i);
      trim.strut(f(l,h-.117,d+.04),f(r,h-.117,d+.04),.187,4,.234);
    }
    for(let i=0;i<=n;i++){
      const x=l+(r-l)*i/n;
      post.strut(f(x,lo,d+.04),f(x,hi,d+.04),.133,4,.059);
    }
  }
  // From Central Green the centre is recessed several metres. Four
  // continuous stone piers flank the long panes on either side. The two
  // mechanical breaks line up with their returns around the corners.
  for(const [i,q] of model.faces.entries()){
    const [a,b]=q.edge as Plan,f=outside(a,b,q.n),r=length(a,b)/2;
    if(i>=2){
      curtain(f,-r,r,0,23.68,193.48,22);
      for(let j=0;j<=8;j++){
        const u=r*(j/4-1);
        panel(g,f,[j%2?1.485:.842,169.8,.982],[u,108.6,.303],buff);
        if(j%2)k.lamp.strut(f(u,68,.826),f(u,193,.826),.094);
      }
      for(const h of [65.4,68.2,128.72,133.6,185.33,193.61])
        granite.strut(f(-r,h,.292),f(r,h,.292),1.41,4,1.384);
      continue;
    }
    const half=10.34;
    const windowBase=i?17.73:38;
    curtain(f,-half,half,-3.78,windowBase,181.5,10);
    for(const y of tiers){
      if(y<=windowBase||y>181.5)continue;
      satin.strut(f(-half,y-.45,-3.29),f(half,y-.45,-3.29),1.006,4,.721);
      if(y>40)k.lamp.strut(f(-half,y-.842,-2.83),f(half,y-.842,-2.83),.045);
    }
    for(const side of [-1,1]){
      const x=side*(half+r)/2,w=r-half;
      curtain(f,x-w/2,x+w/2,-.286,i?17.74:23.71,193.45,12);
      panel(g,f,[.756,174.9,4.45],[side*half,105.75,-1.728],buff);
      for(const j of [0,.269,.734,1]){
        const u=side*(half+j*w);
        panel(g,f,[j===0||j===1?1.364:1.141,176.93,1.211],[u,106.21,.184],buff);
        panel(g,f,[.356,175.2,.405],[u,107.01,.782],pale);
        k.lamp.strut(f(u,66.1,1.03),f(u,194.23,1.03),.098);
      }
      for(const h of [65.8,68.34,90.9,107.28,128.55,134.5,150.7,167.1,185.33,193.46]){
        const large=h===68.34||h===134.5||h===193.46;
        granite.strut(f(x-w/2,h,.232),f(x+w/2,h,.232),1.61,4,large?1.75:.946);
        if(large)k.lamp.strut(f(x-w/2,h-.988,.694),f(x+w/2,h-.988,.694),.122);
      }
      for(const y of [129.35,186.09])panel(g,f,[w,y>185?6.14:4.41,.168],[x,y+(y>185?3.07:2.2),-.133],k.shade);
    }
    const inset=Array.from({length:19},(_,j)=>{
      const u=(j-9)*1.481;
      return planPoint(f,u,-3.041+3.14*(u/13.329)**2);
    });
    for(let j=0;j<18;j++){
      const a=inset[j],b=inset[j+1];
      for(let level=0;level<7;level++){
        const lo=181.5+level*5.12,h=lo+5.12;
        k.windows.quad(up(b,lo),up(b,h),up(a,h),up(a,lo),j+1,level,j,level+1);
        satin.strut(up(a,h),up(b,h),.153,4,.234);
      }
      trim.strut(up(a,181.5),up(a,219.32),.117);
      post.strut(up(a,211.28),up(a,220.05),.262);
      k.lamp.strut(up(a,217.51),up(b,217.51),.106);
    }
    // Boxed horns stand apart above a shallow arc. The published height
    // sets the parapets. Photos show a thin pole over each horn.
    for(const side of [-1,1]){
      const u=side*18.086;
      curtain(f,u-4.736,u+4.736,.112,194,224.42,5);
      panel(g,f,[4.95,21.4,.39],[u,205,.45],k.shade);
      for(const delta of [-3.542,3.542]){
        panel(g,f,[1.774,36.55,1.461],[u+delta,211.725,.852],pale);
        k.lamp.strut(f(u+delta,194.65,1.633),f(u+delta,229.42,1.633),.108);
      }
      panel(g,f,[5.4,9.26,1.29],[u,221.17,.825],buff);
      panel(g,f,[1.314,28.27,1.8],[u,207.63,1.049],pale);
      g.beam(f(u,218.62,1.297),f(u,221.28,1.631),.982,crest,.411);
    }
  }
  panel(g,base,[56.97,.397,35.93],[0,193.36,0],buff);
  panel(g,base,[29.47,.424,29.51],[0,217.149,0],k.alloy);
  for(const s of [-1,1]){
    const u=s*18.086;
    panel(g,base,[9.826,31.42,34.92],[u,209.421,0],buff);
    panel(g,base,[8.69,3.32,28.52],[u,226.65,0],k.shade);
    for(const d of [-1,1])panel(g,base,[1.011,36.484,35.384],[u+d*4.69,211.758,0],pale);
    for(const j of [-1,1])panel(g,base,[.271,26.846,9.91],[u+s*5.201,207.35,j*7.511],k.cladding);
    satin.strut(base(u,227.31,0),base(u,239.24,0),.296,8);
    satin.strut(base(u,239.24,0),base(u,252,0),.151,7);
    k.lamp.strut(base(u,251.79,0),base(u,252,0),.279,6);
  }

  // Keep the mapped front court and distinct north-western hall. The
  // principal opening aligns with both surviving stair edges.
  for(const [i,q] of model.front.entries()){
    if(i===2)continue;
    const [a,b]=q.edge as Plan,f=outside(a,b,q.n),r=length(a,b)/2;
    const h=i===5||i===6?24:65.71;
    curtain(f,-r,r,0,0,h,q.bays);
    const n=Math.max(1,Math.round(r/3.202));
    for(let j=0;j<=n;j++){
      const u=r*(2*j/n-1);
      panel(g,f,[1.161,h,1.221],[u,h/2,.259],buff);
      if(j<n)for(const off of [-1,1]){
        const x=u+r/n+off*r/(3*n);
        satin.strut(f(x,0,.135),f(x,h,.135),.299,4,.27);
      }
    }
    for(const y of [2.17,5.5,22,39.2,56.34,65.71])if(y<=h)
      granite.strut(f(-r,y,.177),f(r,y,.177),1.165,4,1.924);
  }
  for(const s of [-1,1]){
    const out=s===1?35.346:36.14;
    panel(g,base,[out-28.34,41.78,.801],[s*(out+28.34)/2,44.93,-11.85],buff);
    panel(g,base,[out-7.01,.49,3.56],[s*(out+7.01)/2,65.67,19.714],buff);
    panel(g,base,[out-28.34,.496,30.362],[s*(out+28.34)/2,65.67,2.924],buff);
    panel(g,base,[.953,27.47,3.62],[s*7.018,52.079,19.55],buff);
  }
  k.lobby(foot[1],model.low,1.823,.437);
  slab(foot[2],buff);
  // Barrel vault over the rear wing. Parallel ribs and transverse purlins
  // remain visible below the glass.
  const hoops:Vec3[][]=[];
  for(let i=0;i<=15;i++){
    const d=-40.98+i*1.525;
    const arc=Array.from({length:25},(_,j)=>{
      const t=(j-12)*.085;
      return base(23.34*Math.sin(t),6.38+23.34*Math.cos(t),d);
    });
    hoops.push(arc);
    trim.chain(arc,.206,4,false,.248);
    if(i)for(let j=0;j<24;j++){
      const prev=hoops[i-1];
      k.glass.quad(prev[j],arc[j],arc[j+1],prev[j+1]);
      post.strut(prev[j],arc[j],.07);
    }
    if(i===0||i===15)for(let j=0;j<24;j++){
      const [x,,z]=arc[j],[u,,v]=arc[j+1];
      k.glass.quad([x,18.14,z],arc[j],arc[j+1],[u,18.14,v]);
      post.strut([x,18.14,z],arc[j],.144);
    }
  }
  // The long portal lintel spans the glazed court above the front stair.
  for(const y of [23.918,37.86]){
    panel(g,base,[21.91,1.519,3.909],[0,y,19.323],buff);
    k.lamp.strut(base(-10.066,y-.812,20.694),base(10.066,y-.812,20.694),.119);
  }
  for(let i=-6;i<=6;i++){
    const u=i*1.612;
    satin.strut(base(u,24.077,20.531),base(u,37.92,20.967),.268,4,.43);
    satin.strut(base(u,37.8,17.031),base(u,38.11,21.969),.22,4,.39);
  }
  sheet(k.cap,base,24.075,37.91,-10.29,10.29,18.291,0,0,13,1);
  for(const s of [-1,1]){
    panel(g,base,[3.447,24,3.63],[s*8.986,12,19.534],buff);
    panel(g,base,[.418,21.462,1.46],[s*7.295,12.429,21.77],pale);
    k.lamp.strut(base(s*7.098,2.32,22.52),base(s*7.098,23.197,22.52),.082);
  }
  for(const [i,row] of (model.steps as Vec3[][]).entries()){
    if(!i)continue;
    const [a,b]=row,[p,q]=model.steps[i-1] as Vec3[];
    const [x,,z]=a,[u,,v]=b;
    slab({xz:[[p[0],p[2]],[q[0],q[2]],[u,v],[x,z]],y:[0,a[1]]},buff);
  }
  for(const side of [0,1]){
    const line=(model.steps as Vec3[][]).map(row=>row[side]);
    const rail=line.map(([x,y,z]):Vec3=>[x,y+1.116,z]);
    post.chain(rail,.067,6);
    for(let i=0;i<line.length;i+=2)trim.strut(line[i],rail[i],.063);
  }
  const hall=model.recess as Plan;
  const threshold=model.portal as Plan;
  const balcony=model.glass as Vec3[][];
  slab({xz:threshold,y:[0,2.3]},buff);
  slab({xz:hall,y:[0,2.3]},k.stone);
  wall(g,[hall[1],hall[2],hall[3],hall[0]],2.3,38,buff,undefined,false);
  for(const [i,line] of balcony.entries()){
    if(i&&i<=3)for(let j=0;j<10;j++){
      const last=balcony[i-1];
      k.glass.quad(last[j],line[j],line[j+1],last[j+1]);
      trim.strut(last[j],line[j],.136);
    }
    satin.chain(line,.172);
  }
  for(const s of [-1,1]){
    const a=threshold[s<0?0:1];
    granite.strut(up(a,.13),up(a,37.99),1.432);
    const b=between(hall[0],hall[1],s<0?.16:.84);
    k.lamp.strut(up(b,2.32),up(b,37.89),.13);
  }
  for(let j=0;j<10;j++){
    const p=between(hall[2],hall[3],j/10),q=between(hall[2],hall[3],(j+1)/10);
    trim.strut(up(p,2.37),up(p,37.89),.376);
    k.glass.quad(up(p,2.41),up(p,36),up(q,36),up(q,2.41));
  }
  const pool=reflectivePool(k.finish('cascade water',0x729caa,.491,.147,.001));
  const [[mx,,mz],[nx,,nz]]=model.steps.at(-1)!;
  trim.strut([mx,2.38,mz],[nx,2.38,nz],.179);
  for(let i=0;i<5;i++){
    const p=blend(up(hall[0],2.3),up(hall[3],2.3),.41+i*.102);
    const q=blend(up(hall[1],2.3),up(hall[2],2.3),.41+i*.102);
    const y=2.6+.39*i;
    granite.strut([p[0],(2.3+y)/2,p[2]],[q[0],(2.3+y)/2,q[2]],1.32,4,y-2.3);
    g.beam([p[0],y+.054,p[2]],[q[0],y+.054,q[2]],1.28,pool,.092);
  }
  return k.assemble();
}
