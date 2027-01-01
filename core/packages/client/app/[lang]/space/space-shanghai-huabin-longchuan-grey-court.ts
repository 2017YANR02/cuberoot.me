import { block, front, length, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import {
  courtEdge, greyCourtGrade, greyCourtHedge, greyCourtKey, greyCourtLawn, greyCourtOrigin, greyCourtPaths,
  greyCourtPathGrade, greyCourtTrees, greyCourtWings, greyVestibule, type CourtWing,
} from './space-shanghai-huabin-longchuan-grey-court-plan';
import { condenser, surfaces } from './space-shanghai-huabin-longchuan-rows';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const local=([x,z]:Point):Point=>[x-greyCourtOrigin[0],z-greyCourtOrigin[1]];
function finish(site:ReturnType<typeof block>){
  const m=surfaces(site);
  const tile=new Members(m.g,exteriorFinish(m.finish('Grey tile',0x5f676b,.061,.783,.034),'tile'));
  const face=new Members(m.g,exteriorFinish(m.finish('Fired brick',0xb8b8b5,.058,.836,.039),'brick'));
  // No architectural uplights on this roadside wall or its piers.
  const plinth=new Members(m.g,m.finish('Basalt plinth',0x777670,.063,.83,.052));
  m.batches.push(tile,face,plinth);
  return {...m,tile,face,plinth};
}
type Trim=ReturnType<typeof finish>;

// The taller gable faces the road. The smaller northern volume has a
// separate eave set back from the almost blank brick end wall.
function ridge(m:Trim,f:Face,{width,depth,h,top}:CourtWing){
  const r=8.79/2,back=-width-.312;
  const cap=(v:number)=>[f(-r-.242,h,v),f(-.184,top,v),f(r+.232,h,v)];
  const [a,b,c]=cap(.278),[p,q,s]=cap(back);
  m.tile.quad(a,b,q,p,0,0,4,width);
  m.tile.quad(b,c,s,q,0,0,4,width);
  m.chalk.strut(b,q,.117,6);
  // The end wall closes at the actual facade, behind the projecting
  // bargeboards. Moving it out to the fascia exposes sky from below.
  for(const d of [0,-width]){
    const [l,v,r]=cap(d);
    if(!d)m.dark.triangle(l,r,v);
    else m.dark.triangle(r,l,v);
  }
  for(const d of [.238,back+.037]){
    const [l,v,r]=cap(d);
    for(const [x,y]of [[l,v],[v,r]]){
      m.enamel.strut(x,y,.246);
      m.chalk.strut([x[0],x[1]-.169,x[2]],[y[0],y[1]-.169,y[2]],.111);
    }
  }
  const step=depth-r+.192;
  m.enamel.strut(f(-r-.222,h,.141),f(-r-.222,h,back),.183);
  m.enamel.strut(f(step,h,-3.49),f(step,h,back),.183);
  const x=f(r-.438,h+.256,-3.49),y=f(step,h+.044,-3.49);
  m.tile.quad(x,y,f(step,h+.044,back),f(r-.438,h+.256,back),0,0,4,width);
  m.enamel.quad(f(r-.438,h-.143,-3.49),f(step,h-.143,-3.49),y,x);
  m.enamel.quad(f(step,h-.143,back),f(r-.438,h-.143,back),
    f(r-.438,h+.256,back),f(step,h+.044,back));
  m.chalk.strut(x,y,.203);
}

function strip(m:Trim,f:Face,n:number,w:number,h:number,levels:number,sunny:boolean){
  const dx=(w-.316)/n,pitch=(h-.235)/levels;
  for(let j=0;j<n;j++){
    const u=(n*.5-j-.5)*dx,bay=sunny&&j%3!==1;
    const d=bay?.612:.065,r=bay?dx*.414:dx*.284;
    if(bay){
      box(f,m.face,u,h*.494,.229,dx-.122,h*.988,.688);
      box(f,m.chalk,u,h-.21,.413,dx+.056,.212,.916);
    }
    for(let k=0;k<levels;k++){
      const a=k*pitch+(bay?.861:1.122),b=a+(bay?2.037:1.654);
      const frame=(k+j)%3?m.chalk:m.coal;
      sheet(frame,f,a-.031,b+.071,u-r-.048,u+r+.048,d+.034);
      sheet(m.windows[(j*7+k)%3],f,a,b,u-r,u+r,d+.061,0,k,2,k+1);
      sheet(frame,f,a,b,u-.037,u+.037,d+.088);
      sheet(frame,f,b-.407,b-.355,u-r,u+r,d+.096);
      if(bay){
        sheet(frame,f,a,b,u-r*.55-.029,u-r*.55+.029,d+.089);
        box(f,m.enamel,u,a-.098,d+.084,2*r+.274,.137,.37);
        if((k+j)%4===1)for(let q=0;q<3;q++){
          const y=a+.106+.147*q;
          sheet(m.grey,f,y,y+.044,u-r,u+r,d+.211);
        }
      }else if(sunny&&j<6&&k>0)condenser(m,f,u+.564,a-.483,d);
    }
    if((j+1)%3===1)m.grey.strut(f(u-dx*.486,.147,.139),f(u-dx*.486,h,.139),.111,6);
  }
}

function taller(m:Trim,wing:CourtWing){
  const points=wing.ring.map(local),h=wing.h;
  botanySlab(m.g,points,7.743,m.plinth.material);
  m.g.extrude({points},7.697,12.308,m.face.material);
  m.g.extrude({points},19.964,h-19.964,m.dark.material);
  const f=front(points[3],points[4]);
  ridge(m,f,wing);
  for(const y of [7.731,19.983])box(f,m.grey,0,y,.076,8.873,.131,.239);
  m.chalk.strut(f(-4.281,.102,.129),f(-4.281,h,.129),.114,6);
  strip(m,front(points[4],points[5]),9,wing.width,h,wing.levels,true);
  strip(m,front(points[0],points[1]),8,wing.width-3.735,h,wing.levels,false);
  strip(m,front(points[5],points[0]),2,wing.depth,h,wing.levels,false);
  const returning=front(points[1],points[2]);
  for(let j=0;j<8;j++){
    const y=1.25+3.225*j;
    box(returning,m.face,.037,y+.571,.168,3.278,3.152,.492);
    sheet(m.coal,returning,y,y+1.676,-.848,.793,.422);
    sheet(m.windows[1],returning,y+.054,y+1.597,-.796,.719,.451);
    box(returning,m.chalk,.028,y+1.712,.297,3.545,.122,.694);
  }
}

function rear(m:Trim,{ring,h,levels,width}:CourtWing){
  const pts=ring.map(local),pitch=(h-.35)/levels;
  botanySlab(m.g,pts,h,m.enamel.material);
  const f=front(pts[2],pts[3]);
  box(f,m.dark,0,h-.035,-7.119,width-.258,.129,13.604);
  for(let j=0;j<4;j++){
    const a=pts[j],b=pts[(j+1)%4],g=front(a,b),w=length(a,b);
    const n=j%2?2:8,step=(w-.741)/n;
    box(g,m.plinth,0,.417,.036,w,.948,.154);
    box(g,m.enamel,0,h+.179,.014,w+.071,.447,.231);
    box(g,m.grey,0,h+.423,.021,w+.115,.123,.294);
    for(let k=0;k<levels;k++){
      const y=.857+pitch*k;
      box(g,m.dark,0,y-.132,.148,w,.142,.337);
      for(let l=0;l<n;l++){
        const x=step*(l+.5-n*.5),r=step*(j%2?.091:.361);
        const top=y+pitch-.819;
        sheet(m.coal,g,y-.043,top+.102,x-r-.093,x+r+.091,.069);
        sheet(m.windows[(k+3*l+j)%3],g,y,top,x-r,x+r,.107,0,k,j%2?1:2,k+1);
        sheet(m.chalk,g,y,top,x-.032,x+.032,.142);
        if(j%2)continue;
        sheet(m.chalk,g,top-.529,top-.465,x-r,x+r,.149);
        if(j===2&&(k+3*l)%6===3)condenser(m,g,x+r-.342,y-.461,.054);
      }
    }
    if(j%2===0)for(const u of [-.253,.246])box(g,m.face,u*w,h*.497,.121,.414,h-.062,.339);
  }
  for(const u of [-.292,.255])box(f,m.grey,u*width,h+.122,-7.312,3.982,.331,2.417);
}
function porch(m:Trim){
  const p=greyVestibule.map(local),h=2.791;
  const cx=(p[0][0]+p[2][0])/2,cz=(p[0][1]+p[2][1])/2;
  const peak: [number,number,number]=[cx,4.037,cz];
  botanySlab(m.g,p,h,m.plinth.material);
  const rim=p.map(([x,z]):[number,number,number]=>[cx+(x-cx)*1.185,h+.123,cz+(z-cz)*1.185]);
  for(let i=0;i<4;i++){
    const j=(i+1)%4,g=front(p[i],p[j]),w=length(p[i],p[j]);
    const a=rim[i],b=rim[j];
    m.tile.triangle(b,a,peak);
    m.chalk.strut(a,b,.219);
    m.grey.strut(a,peak,.089);
    box(g,m.enamel,0,h-.042,.121,w+.253,.194,.523);
    box(g,m.plinth,w*.5-.082,h/2,.071,.378,h+.082,.357);
    if(i===1||i===2)continue;
    sheet(m.coal,g,1.058,2.632,-w*.379,w*.379,.048);
    sheet(m.windows[2],g,1.117,2.579,-w*.368,w*.368,.067,0,0,3,1);
    for(const u of [-1,1])box(g,m.grey,u*w*.119,1.865,.069,.058,1.501,.133);
    box(g,m.grey,0,1.043,.112,.834*w,.092,.287);
    box(g,m.grey,0,2.243,.098,.752*w,.061,.093);
  }
}
function boundary(m:Trim,plants:Plants){
  const path=courtEdge.map(local);
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],w=length(a,b),f=front(a,b),t=i===1?4.283:2.887;
    box(f,m.plinth,0,.298,0,w+.116,.891,.261);
    const n=Math.ceil(w/2.968);
    for(let j=0;j<=n;j++){
      const x=w*(j/n-.5);
      box(f,m.coal,x,t*.49,0,.122,t,.12);
    }
    for(const y of [.764,t*.525,t-.081])box(f,m.coal,0,y,0,w,.076,.084);
    const bars=Math.round(w/.248);
    for(let j=0;j<bars;j++){
      const x=w*((j+.5)/bars-.5);
      m.grey.strut(f(x,.77,.014),f(x,t-.093,.014),.031);
    }
  }
  const [a,b]=greyCourtHedge.map(local),w=length(a,b),f=front(a,b);
  box(f,m.plinth,0,.414,-.17,w,.947,.431);
  box(f,m.grey,0,.924,-.161,w,.123,.482);
  const n=Math.ceil(w/3.36);
  for(let j=0;j<=n;j++){
    const x=w*(j/n-.5);
    box(f,m.plinth,x,1.179,-.164,.392,2.382,.413);
    box(f,m.chalk,x,2.402,-.173,.431,.124,.465);
    const [u,,v]=f(x,.061,-1.096);
    plants.tuft(leaf.privet,u,-.078,v,3.284,1.683,4);
  }
  for(let j=0;j<w/.144;j++){
    const u=w/2-.073-j*.144;
    m.coal.strut(f(u,.954,-.193),f(u,2.239,-.193),.038);
  }
  box(f,m.coal,0,2.196,-.196,w,.082,.078);
}

export const longchuanGreyCourt:ShanghaiSite={
  key:greyCourtKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Longchuan lane gable',greyCourtOrigin,lots,material),m=finish(site);
    const plot=new Plot(material,font,0,0,greyCourtKey+' planting'),plants=new Plants(plot);
    plot.surface('bark-ridge','bark',0x584737,.04,.879,.016);
    const turf=plot.surface('Court grass','turf',0x667449,.019,.922,.014);
    botanySlab(m.g,greyCourtLawn.map(local),.65+greyCourtGrade,turf);
    for(const p of greyCourtPaths)botanySlab(m.g,p.map(local),.65+greyCourtPathGrade,m.dark.material);
    taller(m,greyCourtWings[0]);
    for(const row of greyCourtWings.slice(1))rear(m,row);
    porch(m);
    boundary(m,plants);
    for(const [j,p]of greyCourtTrees.entries()){
      const [x,z]=local(p);
      plants.tree(j%3?'camphor':'plane',x,-.052,z,7.493+1.051*Math.cos(j),2.62+.243*Math.sin(z));
      plants.tuft(leaf.privet,x,-.129,z,3.356,1.438);
    }
    plants.flush();
    site.g.group.add(...plot.finish().children);
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
};
