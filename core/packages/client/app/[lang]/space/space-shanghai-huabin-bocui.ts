import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { between, block, front, length, localFace, planPoint, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { civicFinishes } from './space-shanghai-civic-materials';
import { exteriorFinish } from './space-shanghai-finishes';
import { curtain } from './space-shanghai-curtain';
import {
  bocuiAngle, bocuiPaving, bocuiBase, bocuiCourt, bocuiGallery, bocuiOrigin, bocuiTowers, bocuiTrees, bocuiWays,
  bailongAxis,bailongCores,bailongLevels,bailongRamp,bailongRampFaces,bailongStreetTrees,bailongTrees,
  bailongLifts,bocuiAt,bocuiHeights,liftDepth,liftHeight,liftWidth,officeTrees,
} from './space-shanghai-huabin-bocui-plan';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import signs from './space-shanghai-inscriptions.json';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';
import { Members } from './space-shanghai-tower-members';

function finishes({g,finish}:ReturnType<typeof block>) {
  const batch=(role:string,color:number,metal=.16,rough=.63)=>new Members(g,finish(role,color,metal,rough,.041));
  return {
    tile:new Members(g,exteriorFinish(finish('Maroon tiles',0x8e403c,.03,.81,.03),'tile')),
    rose:batch('Salmon loggias',0xcb7874,.04,.76),render:batch('Pearl grey paint',0xd7d7cd,.04,.76),
    cream:batch('Cream faces',0xebdfcb,.04,.76),sand:batch('Carved sandstone',0xc3aa8b,.12,.59),
    cherry:batch('Brick red fascia',0xad3934),ochre:batch('Caramel fascia',0xb18151),
    windows:new Members(g,curtain(finish('Residential glass',0x526a72,.32,.21,.001),'apartment')),
    silver:batch('Anodized fins',0xd7dfdf,.51,.37), grey:batch('Grey fins',0x717f8a,.48,.4),
    roof:batch('Concrete roof',0xb8b7ad), stone:batch('Limestone',0xe6decd),
    dark:batch('Manganese steel',0x4c5356,.36,.51), screen:batch('Service screens',0x969793,.25),
    bronze:batch('Bronze walls',0x8c6c63,.38,.416), paver:batch('Stone inlays',0x898d8c),
    sapphire:new Members(g,curtain(finish('Blue glass',0x416385,.42,.226,.001),'laminate')),
    mirror:new Members(g,curtain(finish('Pale glass',0x7396aa,.35,.249,.001),'laminate')),
    foyer:new Members(g,curtain(finish('Lobby glazing',0x627d84,.31,.251,.001),'entrance')),
  };
}
type Finishes=ReturnType<typeof finishes>;

function framedLobby(m:Finishes,f:Face,w:number,h:number,index:number) {
  const panes=Math.max(2,Math.round(w/1.68));
  const k=index*31;
  sheet(m.foyer,f,.09,h,-w/2,w/2,.083,k,0,k+panes,h>7?2:1);
  for(let i=1;i<panes;i++)
    box(f,m.grey,w*(i/panes-.5),h*.5,.112,.059,h,.15);
  box(f,m.silver,0,h-.18,.19,w,.52,.41);
  box(f,m.dark,0,.165,.08,w,.16,.23);
}

// The top edges of the pale and darker fins follow the same diagonal
// as the colour split in the glass. Reverse the slope on the opposite tower.
function foldedFace(m:Finishes,f:Face,width:number,up:boolean,index:number) {
  const low=10,top=64,half=width/2;
  const count=Math.round(width/1.64),x=index*37,y=index*7;
  const lb=f(-half,low,.095),rb=f(half,low,.095),lt=f(-half,top,.095),rt=f(half,top,.095);
  if (up) {
    m.sapphire.triangle(lb,rb,rt,x,y,x+count,y,x+count,y+12);
    m.mirror.triangle(lb,rt,lt,x,y,x+count,y+12,x,y+12);
  } else {
    m.mirror.triangle(lb,rb,lt,x,y,x+count,y,x,y+12);
    m.sapphire.triangle(rb,rt,lt,x+count,y,x+count,y+12,x,y+12);
  }
  for(let i=0;i<=count;i++) {
    const u=width*(i/count-.5),split=low+(top-low)*(up?i:count-i)/count;
    const bottom=up?m.grey:m.silver,upper=up?m.silver:m.grey;
    if(split>low) box(f,bottom,u,(split+low)/2,.22,up?.17:.52,split-low,.29);
    if(split<top) box(f,upper,u,(split+top)/2,.22,up?.52:.17,top-split,.29);
  }
  m.silver.strut(f(-half,up?low:top,.455),f(half,up?top:low,.455),.86,4,.33);
  box(f,m.silver,0,top+.47,.15,width+.24,1.14,.33);
}

function officeTowers(m:Finishes,frame:Face,site:ReturnType<typeof block>) {
  const points=site.outline(bocuiBase);
  site.g.extrude({points},-.44,10.44,m.dark.material);
  sides(points,(a,b,i,w)=>framedLobby(m,front(a,b),w,10,i));
  bocuiTowers.forEach(({x,z,width,depth},i)=>{
    const f=shift(frame,x,z,-.007);
    box(f,m.dark,0,36.96,0,width,54,depth);
    const faces=[
      shift(f,0,depth/2),shift(f,width/2,0,-Math.PI/2),
      shift(f,0,-depth/2,Math.PI),shift(f,-width/2,0,Math.PI/2),
    ];
    faces.forEach((face,j)=>foldedFace(m,face,j%2?depth:width,(i+j)%2===1,i*4+j));
    box(f,m.roof,0,64.05,0,width-.02,.2,depth-.02);
    box(f,m.screen,-3,64.81,.2,14.1,1.38,8);
    box(f,m.stone,-3,65.56,.2,14.3,.15,8.2);
    for(const sign of [-1,1]) {
      box(f,m.screen,11,64.78,sign*6.5,6.3,1.35,9.5);
      for(let k=0;k<8;k++) box(f,m.dark,11,65.52,sign*6.5+(k-3.5)*1.11,5.87,.16,.36);
      for(let k=0;k<5;k++)
        box(f,m.grey,-width/2+5.3,64.49,sign*(k*1.38+4.6),7.1,.44,.82);
    }
    const portal=faces[1];
    box(portal,m.silver,0,5,1.74,13.6,.42,3.92);
    for (const s of [-1,1]) box(portal,m.silver,s*5.93,2.42,2.64,.3,4.84,.33);
  });
}

function exhibitionHall(m:Finishes,site:ReturnType<typeof block>) {
  const points=site.outline(bocuiGallery);
  site.g.extrude({points},-.45,18.77,m.roof.material);
  sides(points,(a,b,i,w)=>{
    const f=front(a,b),side=f(0,0,1)[0]-f(0,0)[0];
    framedLobby(m,f,w,4.8,10+i);
    if (side>.77) {
      box(f,m.bronze,0,11.59,.13,w,13.71,.26);
      const bays=Math.round(w/1.08);
      for(let j=1;j<bays;j++)box(f,m.dark,w*(j/bays-.5),11.59,.306,.058,13.71,.113);
    }
    else {
      const n=Math.round(w/1.72);
      sheet(m.sapphire,f,4.8,18.32,-w/2,w/2,.118,i*31,12,i*31+n,15);
      for (let j=0;j<n;j++)
        box(f,m.silver,(j+.5)*w/n-w/2,11.59,.21,.57,13.63,.37);
    }
    box(f,m.grey,0,18.51,0,w+.27,.57,.48);
  });
}

const centre:ShanghaiSite={
  key:'huabinBocui',ways:bocuiWays.huabinBocui,
  build(lots,material,font) {
    const site=block('Bocui Centre',bocuiOrigin,lots,material),m=finishes(site);
    const frame=localFace(0,0,bocuiAngle),city=civicFinishes(site.finish);
    const xy=([u,v]:Point)=>planPoint(frame,u,v);
    const planting=neighboringTrees(material,font,'Bocui forecourt');
    courtyard(site,city,'huabinBocui',bocuiOrigin);
    officeTowers(m,frame,site);
    exhibitionHall(m,site);
    const {u,v,w,d}=bocuiCourt;
    // A glazed perimeter marks the opening in the entrance plaza.
    box(frame,m.dark,u,.14,v,w,.16,d);
    for(const s of [-1,1]) {
      box(frame,m.foyer,u+s*w/2,.72,v,.12,.96,d);
      box(frame,m.foyer,u,.72,v+s*d/2,w,.95,.12);
      box(frame,m.silver,u+s*w/2,1.19,v,.16,.08,d);
      box(frame,m.silver,u,1.19,v+s*d/2,w,.08,.16);
    }
    for(let i=0;i<7;i++) box(frame,m.paver,u,.063,29+i*3.9,28,.037,.62);
    box(frame,m.dark,24.2,.64,49.2,6.12,1.16,.55);
    printSign(site.g,frame,font,signs.baiseBocui,[23.12,.714,49.56],3.19,.75,m.silver.material);
    printSign(site.g,frame,font,'88',[25.75,1.034,49.53],1.69,1.23,m.silver.material);
    const turf=new Members(site.g,city('park-grass'));
    box(frame,turf,-35,.02,10,15,.16,67);
    box(frame,turf,-41,.02,-43,26,.16,23);
    bocuiTrees.forEach(([x,z],i)=>{
      const [a,b]=xy([x,z]);
      planting.tree([a,.11,b],6.62+i*7%11*.28,2.93,5);
      if(i%3!==1)planting.plants.bush(a,.083,b,1.45,.78);
    });
    for(const member of [...Object.values(m),turf]) member.flush();
    return site.group().add(...planting.finish());
  },
};
// The northern offices rise four floors. The narrow link between two
// neighbours at Longwu Road is a low covered passage in the aerial.
function offices(site:ReturnType<typeof block>,m:Finishes,id:number) {
  const points=site.outline(id),top=bocuiHeights[id],link=top<6;
  site.g.extrude({points},-.4,top+.4,link?m.roof.material:m.stone.material);
  if(link)return;
  sides(points,(a,b,i,w)=>{
    const f=front(a,b),n=Math.max(1,Math.round(w/4.25));
    for(let j=0;j<n;j++) {
      const k=id%92+i*17+j*3,x=((j+.5)/n-.5)*w,r=w*.37/n;
      sheet(m.sapphire,f,.5,17.79,x-r,x+r,.118,k,0,k+3,4);
      box(f,m.bronze,x-r,9.1,.178,.1,17.78,.22);
      box(f,m.bronze,x+r,9.1,.178,.1,17.78,.22);
    }
    for(let j=1;j<=4;j++)box(f,m.cream,0,j*4.5,.15,w,.44,.36);
    box(f,m.paver,0,.054,.59,w,.071,1.26);
    if(i===0) {
      const doorWidth=Math.min(w*.65,5.4);
      box(f,m.stone,0,.084,1.66,doorWidth+1,.12,3.56);
      box(f,m.bronze,0,4.25,1.16,doorWidth+1.7,.24,2.5);
      sheet(m.foyer,f,.15,4.2,-doorWidth/2,doorWidth/2,.3,1,0,4,1);
      for(const s of [-1,1])box(f,m.grey,s*doorWidth/2,2.13,.3,.19,4.06,.16);
    }
  });
  const [x,z]=between(points[0],points[2],.5),[u,v]=points[0];
  const size=length(points[0],points[1]),depth=length(points[1],points[2]);
  const f=localFace(x,z,Math.atan2(points[1][1]-v,points[1][0]-u));
  box(f,m.roof,0,top+.04,0,size-.8,.13,depth-.85);
  box(f,m.screen,-size*.13,top+.57,0,size*.35,1.06,depth*.37);
  const count=Math.max(2,Math.floor((depth-3)/2.78));
  for(let j=0;j<count;j++)
    box(f,m.grey,size*.32,top+.39,(j+.5-count/2)*2.78,size*.22,.45,1.77);
}

function dormer(face:Face,m:Finishes,x:number,y:number) {
  box(face,m.cream,x,y+.64,-2.18,1.97,1.54,2.34);
  sheet(m.windows,face,y+.5,y+1.14,x-.54,x+.54,-.88,2,2,4,3);
  m.stone.triangle(face(x-.99,y+1.38,-1),face(x+.99,y+1.38,-1),face(x,y+2.03,-1));
  for(const s of [-1,1]) {
    const near=face(x+s*1.14,y+1.36,-.88),far=face(x+s*1.14,y+1.36,-3.49);
    const back=face(x,y+2.09,-3.49),tip=face(x,y+2.09,-.88);
    if(s>0)m.tile.quad(near,far,back,tip);
    else m.tile.quad(far,near,tip,back);
  }
}

function curvedRoof(site:ReturnType<typeof block>,m:Finishes,points:Plan) {
  const long=points.length===16;
  const outside=points.slice(0,long?9:6),inside=points.slice(outside.length).reverse();
  if (long) {
    inside.splice(2,0,between(inside[1],inside[2],.5));
    inside.splice(6,0,between(inside[5],inside[6],.5));
  }
  // The outer arc has shorter facets than the inner edge. Join both
  // eaves to one ridge through the matched cross-sections of the bend.
  const eave=18.72,top=21.43;
  const pt=([x,z]:Point,y:number):Vec3=>[x,y,z];
  const crest=outside.map((p,i)=>pt(between(p,inside[i],.5),top));
  site.g.extrude({points},18.45,.27,m.tile.material);
  for(let i=1;i<outside.length;i++) {
    const a=pt(outside[i-1],eave),b=pt(outside[i],eave);
    const c=pt(inside[i-1],eave),d=pt(inside[i],eave);
    m.tile.quad(b,a,crest[i-1],crest[i],0,0,10,length(outside[i],outside[i-1]));
    m.tile.quad(c,d,crest[i],crest[i-1],0,0,10,length(inside[i],inside[i-1]));
    m.tile.strut(crest[i-1],crest[i],.18);
  }
  for(const i of [0,crest.length-1]) {
    const a=pt(outside[i],eave),b=pt(inside[i],eave);
    if(i===0)m.stone.triangle(a,b,crest[i]);
    else m.stone.triangle(b,a,crest[i]);
  }
  for(let i=1;i<outside.length;i++) {
    const a=outside[i-1],b=outside[i],face=front(a,b);
    const span=length(a,b),n=Math.floor(span/11.5);
    for(let k=0;k<n;k++) {
      const x=((k+.5)/n-.5)*span;
      dormer(face,m,x,eave);
    }
  }
}

// Post-renovation street view, November 2024. The stepped badges
// sit on the two long wings and across the centre of the curved corner.
function badge(m:Finishes,f:Face,w:number) {
  const edge=w*.48;
  box(f,m.sand,0,18.69,.358,2*edge,.97,.953);
  box(f,m.sand,0,19.77,.452,edge*1.39,1.38,.864);
  box(f,m.cream,0,20.53,.484,edge*1.47,.119,.94);
  for(let j=0;j<3;j++)for(const s of [-1,1])
    m.bronze.strut(f(0,19.321+j*.303,.91),f(s*edge*.48,19.57+j*.303,.91),.052);
}
function cornerBadge(site:ReturnType<typeof block>,m:Finishes,points:Plan,font:Font) {
  const [x,z]=points[4],[a,b]=points[3],[c,d]=points[5];
  const f=localFace(x,z,Math.atan2(b-d,a-c));
  box(f,m.sand,0,18.962,-.06,7.02,1.929,1.56);
  box(f,m.sand,0,20.564,.069,3.421,1.612,1.46);
  box(f,m.cream,0,21.413,.097,3.62,.115,1.637);
  for(const s of [-1,1]) {
    box(f,m.cream,s*2.662,19.96,.099,1.869,.132,1.434);
    box(f,m.cream,s*1.735,19.67,.818,.099,3.456,.162);
    for(let j=0;j<3;j++)for(const t of [-1,1])
      m.bronze.strut(f(s*2.57,18.491+j*.48,.806),f(s*2.57+t*.76,18.826+j*.48,.806),.055);
  }
  box(f,m.bronze,0,19.765,.805,3.31,2.944,.116);
  box(f,m.sand,0,19.78,.879,3.13,2.783,.105);
  printSign(site.g,f,font,'百',[0,20.013,.977],1.63,1.71,m.bronze.material);
  printSign(site.g,f,font,'BLHQ',[0,18.824,.977],1.482,.284,m.bronze.material);
}
function windowBand(m:Finishes,f:Face,i:number,w:number,corner:boolean) {
  const frontBay=corner && (i===3 || i===4);
  const narrow=corner && i>=1 && i<=6 && !frontBay;
  const count=narrow?1:frontBay?2:Math.max(1,Math.round(w/4.03));
  const pitch=w/count;
  for(let j=0;j<count;j++) {
    const x=(j+.5-count/2)*pitch;
    const trim=!narrow && !frontBay && count>=7 && (j===Math.floor(count*.318)||j===Math.floor(count*.681));
    const bronze=frontBay||narrow||trim;
    const side=narrow?Math.min(1.06,w*.19):pitch*.493;
    const post=bronze?m.sand:m.stone;
    const cell=41*i+5*j;
    if(trim)badge(m,shift(f,x,0),pitch*.786);
    if(narrow) {
      box(f,m.sand,x,18.014,.499,1.327,.846,.432);
      box(f,m.sand,x,18.548,.489,.672,.459,.52);
    }
    for(const s of [-1,1])
      cap(f,post,x+s*side,11.137,.47,.112,14.321,.352);
    for(let floor=0;floor<5;floor++) {
      const y=4.04+floor*2.862;
      const low=y+1.04,high=y+2.576;
      const left=x-side+.048,right=x+side-.048;
      sheet(post,f,y,low,left,right,.439);
      sheet(m.windows,f,low,high,left,right,.486,cell,floor,cell+(narrow?2:4),floor+1);
      const panes=narrow?2:4;
      for(let bar=1;bar<panes;bar++) {
        const u=left+(right-left)*bar/panes;
        sheet(m.grey,f,low,high,u-.028,u+.028,.517);
      }
      if(!j)box(f,narrow||frontBay?m.sand:m.stone,0,y+.106,.418,narrow?2*side:w,.139,.788);
      if(!narrow && (floor*11+j+2*i)%6===0)continue;
      const ac=x+(narrow?0:(side-.734)*((i+j)%2?1:-1));
      box(f,bronze?m.sand:m.stone,ac,y+.576,.633,1.02,.695,.577);
      for(let stripe=0;stripe<3;stripe++)
        sheet(m.screen,f,y+.389+.149*stripe,y+.453+.149*stripe,ac-.369,ac+.369,.94);
    }
    box(f,post,x,18.213,.365,side*2,.238,.816);
  }
  box(f,m.dark,0,18.452,.35,w,.199,.63);
}

// Street balconies form a continuous band. The courtyard has smaller
// punched windows and deep sills between the added lift lobbies.
function backWindows(m:Finishes,f:Face,w:number,seed:number) {
  box(f,m.paver,0,.512,.021,w,.99,.104);
  box(f,m.stone,0,18.425,.19,w,.181,.5);
  const count=Math.max(1,Math.round(w/3.884));
  for(let j=0;j<count;j++) {
    const cell=seed+3*j,x=(j+.5-count/2)*w/count;
    const normal=cell%4!==0,span=normal?.929:.621;
    for(let k=0;k<6;k++) {
      const low=k===0?1.14:4.937+2.862*(k-1),high=low+(k===0?1.796:1.611);
      sheet(m.windows,f,low,high,x-span,x+span,.063,cell,k,cell+2,k+1);
      sheet(m.dark,f,low,high,x-.038,x+.038,.085);
      sheet(m.dark,f,high-.44,high-.39,x-span,x+span,.092);
      sheet(m.stone,f,low-.143,low,x-span-.124,x+span+.124,.197);
      if((seed+j+5*k)%6!==0)continue;
      box(f,m.silver,x,low-.383,.232,.977,.544,.394);
      for(let l=0;l<3;l++)
        sheet(m.screen,f,low-.57+l*.132,low-.501+l*.132,x-.39,x+.39,.452);
    }
  }
}

function streetBlocks(site:ReturnType<typeof block>,m:Finishes,id:number,font:Font) {
  const points=site.outline(id);
  site.g.extrude({points},-.42,18.91,m.cream.material);
  curvedRoof(site,m,points);
  const corner=id===1267862869;
  const edge=points.slice(0,corner?9:6);
  if(corner)cornerBadge(site,m,points,font);
  sides(points,(a,b,i,w)=>{
    const face=front(a,b),shopCount=Math.max(1,Math.round(w/5.8)),span=w/shopCount;
    const street=i<edge.length-1;
    const seed=i*13+id%97;
    if(!street)return backWindows(m,face,w,seed);
    for(let j=0;j<shopCount;j++) {
      const x=(j+.5)*span-w/2;
      const fascia=corner && i>0 && i<7?m.cherry:[m.cherry,m.dark,m.ochre,m.cream,m.grey][(seed+j)%5];
      sheet(m.foyer,face,.08,2.91,x-span*.46,x+span*.46,.156,seed+j*4,0,seed+j*4+4,1);
      box(face,fascia,x,3.32,.22,span-.09,.8,.46);
      box(face,m.stone,x-span*.5,1.84,.18,.26,3.62,.41);
      box(face,m.dark,x,.28,.23,span-.18,.17,.27);
      box(face,m.dark,x,2.48,.25,span-.13,.08,.29);
      for (const sign of [-1,1]) {
        box(face,m.silver,x+sign*span*.244,1.35,.22,.082,2.24,.132);
        box(face,m.silver,x+sign*.104,1.16,.24,.042,.71,.062);
      }
    }
    box(face,m.stone,0,3.84,.34,w,.23,.86);
    windowBand(m,face,i,w,corner);
    box(face,m.stone,0,18.632,.329,w,.174,1.074);
  });
}

// The two lift towers have salmon-coloured loggias on the ends of all
// four arms. The nearer lift house is salmon, the northern one off-white.
function liftTower(site:ReturnType<typeof block>,m:Finishes,id:number) {
  const pts=site.outline(id),top=bocuiHeights[id];
  site.g.extrude({points:pts},-.4,top+.4,m.render.material);
  sides(pts,(a,b,i,w)=>{
    const f=front(a,b),end=i%3===2;
    const deep=end?.399:.286,half=end?w*.178:w*.141;
    const x=end?0:w*(i%3===0?.323:-.323);
    box(f,m.rose,x,top*.5,deep*.5-.01,2*half,top,deep);
    for(const s of [-1,1])
      box(f,m.render,x+s*half,top*.5,deep*.53,.121,top,.178+deep);
    for(let k=0;k<bailongLevels;k++) {
      const y=.33+(top-.72)*k/bailongLevels,n=id%101+i*17+3*k;
      const h=y+1.24;
      sheet(m.windows,f,h,h+1.46,x-half+.07,x+half-.07,deep+.052,n,k,n+4,k+1);
      for(let j=-1;j<=1;j++) {
        const u=x+half*j*.493;
        sheet(m.silver,f,h,h+1.468,u-.028,u+.028,deep+.086);
      }
      sheet(m.stone,f,h-.074,h,x-half,x+half,deep+.091);
      if(k>0 && n%5===1)box(f,m.roof,x+.23,y+.68,deep+.172,.83,.552,.38);
      for(const s of [-1,1]) {
        const u=end?s*.334*w:(s*.147-(x>0?.15:-.15))*w;
        const r=end?.69:.757,seed=n+s*6;
        sheet(m.windows,f,y+1.019,y+2.65,u-r,u+r,.084,seed,k,seed+2,k+1);
        sheet(m.silver,f,y+1.02,y+2.65,u-.031,u+.031,.112);
        sheet(m.stone,f,y+.943,y+1.017,u-r-.038,u+r+.038,.135);
        if(k>0 && (seed+11*k)%5===2) {
          box(f,m.roof,u,y+.525,.216,.897,.567,.491);
          for(let j=0;j<3;j++)sheet(m.grey,f,y+.348+j*.133,y+.418+j*.133,u-.305,u+.305,.477);
        }
      }
    }
    box(f,m.stone,0,top-.198,.12,w,.389,.46);
  });
  const [x,z]=bailongCores[id],origin=site.g.group.position;
  const f=localFace(x-origin.x,z-origin.z,bailongAxis);
  const shell=id===1267862868?m.rose:m.render;
  box(f,shell,0,top+3.89,0,8.35,7.86,8.35);
  box(f,m.roof,0,top+7.946,0,8.59,.26,8.59);
  for(let i=0;i<4;i++) {
    const side=shift(f,0,0,i*Math.PI/2);
    for(const y of [top+2.18,top+5.24]) {
      sheet(m.dark,side,y,y+1.034,-3.39,3.39,4.237);
      for(let j=-5;j<=5;j++)
        sheet(m.grey,side,y,y+1.036,j*.55-.036,j*.55+.036,4.269);
    }
  }
}

// The stepped low block consists of two intersecting hip roofs. Trace
// the two long ridges from the east edge and the shorter southern return.
function innerRoof(m:Finishes,pts:Plan,eave:number,top:number) {
  function hip(f:Face,a:number,b:number,rise:number) {
    const half=a/2+.12,depth=b/2+.17,ridge=half-depth*.73;
    box(f,m.cream,0,eave-.09,0,half*2,.184,depth*2);
    for(const s of [-1,1]) {
      const x=f(-s*half,eave,s*depth),y=f(s*half,eave,s*depth);
      const right=f(s*ridge,rise),left=f(-s*ridge,rise);
      m.tile.quad(x,y,right,left,0,0,a,depth);
      m.tile.triangle(y,f(s*half,eave,-s*depth),right,0,0,b,0,depth,depth);
      m.tile.strut(y,right,.139);
    }
    m.tile.strut(f(-ridge,rise),f(ridge,rise),.162);
  }
  const main=shift(front(pts[7],pts[0]),0,-length(pts[0],pts[1])/2);
  hip(main,length(pts[7],pts[0]),length(pts[0],pts[1]),top);
  const wing=shift(front(pts[3],pts[4]),0,-length(pts[4],pts[5])/2);
  hip(wing,length(pts[3],pts[4]),length(pts[4],pts[5]),top-.672);
  for(const s of [-1,1])dormer(shift(wing,0,4.76),m,s*4.28,eave);
}
function innerBlock(site:ReturnType<typeof block>,m:Finishes,id:number) {
  if(id!==1267862870)return liftTower(site,m,id);
  const pts=site.outline(id),eave=18.02;
  site.g.extrude({points:pts},-.4,eave+.4,m.cream.material);
  innerRoof(m,pts,eave,bocuiHeights[id]);
  sides(pts,(a,b,i,w)=>{
    const face=front(a,b),n=Math.max(1,Math.round(w/5.4));
    for(let j=0;j<n;j++) {
      const x=((j+.5)/n-.5)*w,r=.339*w/n;
      const cell=13*i+4*j;
      for(let k=0;k<6;k++) {
        const y=.33+(eave-.72)*k/6;
        sheet(m.windows,face,y+.83,y+2.55,x-r,x+r,.19,cell,k,cell+3,k+1);
        for(const s of [-1,1])
          sheet(m.silver,face,y+.83,y+2.55,x+s*r*.34-.041,x+s*r*.34+.041,.241);
        box(face,m.stone,x,y+.735,.148,r*2+.18,.17,.419);
      }
    }
    box(face,m.stone,0,eave-.18,.21,w,.26,.52);
  });
}

// 2023 courtyard retrofit. Opaque lift shaft on the left, return
// glazing around the stair landing on the right, grey plinth below.
function courtyardLifts(m:Finishes,[u,v]:Point) {
  const w=liftWidth/2,d=liftDepth/2;
  for(const {x,z,angle} of bailongLifts) {
    const f=localFace(x-u,z-v,angle);
    const side=shift(f,w,0,-Math.PI/2);
    box(f,m.stone,-.83,9.63,0,2.18,liftHeight-.25,liftDepth);
    box(f,m.cream,-.83,liftHeight-.085,0,2.389,.17,liftDepth+.217);
    box(f,m.paver,-.83,.53,.032,2.229,1.224,liftDepth+.047);
    box(f,m.stone,1.09,10.826,0,1.66,15.36,liftDepth-.031);
    box(f,m.stone,1.837,1.587,.965,.166,3.191,.244);
    box(f,m.grey,1.047,1.612,.194,1.593,3.222,.812);
    sheet(m.foyer,f,.121,2.704,.429,1.654,.623,0,0,2,1);
    sheet(m.silver,f,.121,2.704,1.023,1.071,.64);
    for(const a of [-1.574,-.057])sheet(m.roof,f,1.213,19.63,a,a+.036,d+.013);
    for(let i=0;i<5;i++) {
      const low=3.529+i*2.903,high=low+2.538;
      sheet(m.foyer,f,low,high,.33,1.791,d+.001,0,i,2,i+1);
      sheet(m.dark,f,low,high,1.029,1.079,d+.018);
      sheet(m.dark,f,low+1.589,low+1.674,.328,1.796,d+.021);
      sheet(m.foyer,side,low,high,-1.056,.501,.025,0,i,1,i+1);
      sheet(m.dark,side,low+1.589,low+1.674,-1.056,.501,.044);
      sheet(m.roof,f,low-.119,low-.083,-w,.274,d+.012);
      for(let j=0;j<5;j++) {
        const a=-.919+j*.293;
        sheet(m.silver,side,low,low+.864,a,a+.029,.053);
      }
    }
  }
}
function courtyard(site:ReturnType<typeof block>,city:ReturnType<typeof civicFinishes>,key:string,[u,v]:Point) {
  for(const {points,top,finish} of bocuiPaving[key]) {
    const local=points.map(([x,z]):Point=>[x-u,z-v]);
    site.g.extrude({points:local},-.41,top+.41,city(finish));
  }
  if(key==='huabinBailong') {
    const ramp=new Members(site.g,city('fine-granite'));
    const xyz=([x,y,z]:Vec3):Vec3=>[x-u,y+.65,z-v];
    for(const [a,b,c] of [...bailongRamp,...bailongRampFaces])ramp.triangle(xyz(a),xyz(b),xyz(c));
    ramp.flush();
  }
}
function frontage(key:'huabinBocuiCourt'|'huabinBailong'|'huabinBailongInner',
  centre:Point,build:(site:ReturnType<typeof block>,m:Finishes,id:number,font:Font)=>void,trees?:Plan):ShanghaiSite {
  return {
    key,ways:bocuiWays[key],
    build(lots,material,font) {
      const anchor=bocuiAt(centre);
      const frame=localFace(0,0,bocuiAngle),site=block(key,anchor,lots,material),m=finishes(site);
      const place=([x,z]:Point):Point=>planPoint(frame,x-centre[0],z-centre[1]);
      for(const id of bocuiWays[key])build(site,m,id,font);
      if(key==='huabinBailong')courtyardLifts(m,anchor);
      if(key==='huabinBailong')for(const p of bailongStreetTrees) {
        const base=localFace(...place(p),bocuiAngle);
        box(base,m.paver,0,.117,0,1.627,.061,1.638);
        for(const s of [-1,1]) {
          box(base,m.cream,s*.817,.136,0,.118,.124,1.752);
          box(base,m.cream,0,.136,s*.815,1.52,.124,.114);
        }
      }
      for(const member of Object.values(m)) member.flush();
      courtyard(site,civicFinishes(site.finish),key,anchor);
      if (!trees)return site.group();
      const planting=neighboringTrees(material,font,key+' trees');
      trees.forEach((p,i)=>{
        const [x,z]=place(p);
        if(key==='huabinBailong') {
          planting.tree([x,.146,z],8.39+i*5%11*.281,3.28+i*3%5*.273,5);
          return;
        }
        planting.tree([x,.03,z],7.1+i*9%13*.21,3.14+i*5%7*.122,5);
        if(i%2===1)planting.plants.bush(x,.08,z,1.73,.61);
      });
      return site.group().add(...planting.finish());
    },
  };
}
export const bocuiSites:ShanghaiSite[]=[
  centre,
  frontage('huabinBocuiCourt',[132,-88],offices,officeTrees),
  frontage('huabinBailong',[172,-16],streetBlocks,bailongStreetTrees),
  frontage('huabinBailongInner',[172,-16],innerBlock,bailongTrees),
];
