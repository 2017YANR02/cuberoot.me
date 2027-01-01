import { SphereGeometry } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { type Plan, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Canopy, Crew } from './space-shanghai-huabin-yuannan-lane';
import {
  annexEave, bikes, civicTrees, gardenBeds, hallEntry, hallGates, links, mainEave,
  oval, parkingPosts, redHall, sideAnnex, signWidth,
} from './space-shanghai-huabin-yuannan-lane-plan';
import { sheet } from './space-shanghai-residential';
import signs from './space-shanghai-inscriptions.json';
import { Members } from './space-shanghai-tower-members';

// Pingfu Road. The pink public building has a wide corner sunshade
// on the ground floor. Keep the two rear wings inside the school wall.
function home({site,m,panel,local}:Crew,plan:Plan,height:number,red:boolean) {
  const wall=site.finish(red?'Terracotta stucco':'Pale cement',red?0xc6574c:0xd7d3c9,.068,.746,.06);
  const points=plan.map(local);
  site.g.extrude({points},-.286,height+.286,wall);
  const roof=site.finish('Flat concrete',0xb4ac9e,.114,.673,.04);
  site.g.extrude({points},height-.044,.157,roof);
  for(const span of links([...plan,plan[0]])) {
    const f=shift(panel(span),0,0,Math.PI),w=span.width;
    box(f,m.white,0,height+.171,-.047,w+.035,.371,.204);
    box(f,m.steel,0,height+.383,-.047,w+.059,.071,.259);
    box(f,m.grey,0,.277,.015,w,.417,.17);
    if(red&&span.a[0]===hallEntry.a[0]&&span.b[0]===hallEntry.b[0])continue;
    if(w<3.62)continue;
    const count=Math.max(1,Math.floor(w/3.822));
    const pitch=w/count;
    for(let j=0;j<count;j++) {
      const x=(j+.5)*pitch-w*.5,half=Math.min(1.144,pitch*.303);
      for(const y of [1.12,1.12+height*.5]) {
        sheet(m.white,f,y-.074,y+1.935,x-half-.072,x+half+.072,.055);
        sheet(m.window,f,y,y+1.843,x-half,x+half,.085,j*3,1,j*3+3,2);
        for(const s of [-1,1])
          sheet(m.white,f,y,y+1.849,x+s*half/3-.031,x+s*half/3+.031,.103);
        sheet(m.white,f,y+1.432,y+1.492,x-half,x+half,.114);
        box(f,m.grey,x,y-.092,.129,half*2+.186,.098,.316);
        if((j+Math.round(y))%4===0) {
          const edge=x+half+.604;
          box(f,m.white,edge,y+.023,.271,.803,.626,.444);
          sheet(m.grey,f,y-.177,y+.226,edge-.329,edge+.15,.507);
          for(let k=0;k<3;k++)sheet(m.steel,f,y-.118+k*.116,y-.078+k*.116,edge-.329,edge+.15,.525);
        }
      }
    }
    if(w>9.6)m.white.strut(f(-w*.5+.226,.28,.133),f(-w*.5+.226,height,.133),.131,5);
  }
}

function roofing({m,site,frame}:Crew) {
  const metal=new Members(site.g,site.finish('Blue metal',0x89a6b5,.281,.587,.039));
  function ridge(p:Point,yaw:number,w:number,d:number) {
    const f=frame(p,yaw);
    const e=mainEave+.168,h=mainEave+.802;
    for(const s of [-1,1]) {
      metal.quad(f(-w*s,e,d*s),f(w*s,e,d*s),f(w*s,h),f(-w*s,h));
      metal.triangle(f(w*s,e,d*s),f(w*s,e,-d*s),f(w*s,h));
      for(let u=-w+.311;u<w;u+=1.523)m.steel.strut(f(u,e,d*s),f(u,h),.041);
    }
    box(f,m.steel,0,h,0,w*2+.054,.071,.164);
  }
  ridge([-30.18,-65.327],0,17.196,3.651);
  ridge([-53.633,-74.739],Math.PI*.5,8.493,5.571);
  ridge([-43.711,-57.885],Math.PI*.25,7.378,5.543);
  const end=frame([-8.31,-81.251],-Math.PI/2);
  box(end,m.grey,0,3.775,.352,4.71,7.34,.237);
  box(end,m.blue,0,2.681,.816,4.777,.174,1.217);
  for(let j=0;j<18;j++)
    sheet(m.steel,end,.413+j*.372,.442+j*.372,-2.344,2.344,.488);
  metal.flush();
}

function hall({m,frame,site}:Crew,font:Font) {
  const w=hallEntry.width,f=frame(hallEntry.mid,-Math.PI/2);
  const edge=w*.5;
  box(f,m.grey,0,.246,.103,w,.309,.214);
  box(f,m.white,-1.042,3.794,1.153,w-1.668,.524,2.463);
  box(f,m.steel,-1.042,4.107,1.156,w-1.527,.107,2.541);
  for(const i of [-6.082,-2.951,6.013]) {
    box(f,m.white,i,4.375,.198,.841,.666,.437);
    sheet(m.grey,f,4.103,4.661,i-.342,i+.169,.429);
  }
  box(f,m.white,-2.967,2.284,.186,.865,.736,.414);
  sheet(m.iron,f,1.991,2.592,-3.336,-2.812,.41);
  const window=(x:number,y:number,half:number)=>{
    sheet(m.white,f,y-.087,y+1.841,x-half-.083,x+half+.083,.054);
    sheet(m.window,f,y,y+1.757,x-half,x+half,.091,2,1,5,2);
    for(const s of [-1,1])sheet(m.white,f,y,y+1.78,x+s*half/3-.038,x+s*half/3+.038,.121);
    sheet(m.white,f,y+1.271,y+1.343,x-half,x+half,.141);
    box(f,m.steel,x,y-.091,.151,half*2+.289,.122,.314);
  };
  window(-1.36,1.088,1.039);
  window(.061,5.257,.792);
  for(let j=-4;j<=4;j++)sheet(m.grey,f,5.203,7.023,j*.163+.047,j*.163+.076,.225);
  const door=1.113;
  box(f,m.grey,door,1.624,.098,1.333,2.949,.143);
  sheet(m.iron,f,1.342,2.899,door-.615,door+.615,.203);
  for(let i=-4;i<=4;i++)sheet(m.steel,f,1.344,2.902,door+i*.135-.014,door+i*.135+.014,.236);
  const name=shift(f,edge-signWidth*.5,.093);
  box(name,m.grey,0,1.412,.074,signWidth,2.451,.143);
  for(let i=-8;i<=8;i++)
    sheet(m.steel,name,.202,2.627,i*.313-.008,i*.313+.008,.152);
  for(let j=0;j<6;j++)
    sheet(m.steel,name,.489+j*.381,.507+j*.381,-signWidth*.49,signWidth*.49,.159);
  printSign(site.g,name,font,signs.pingfuYangguang,[-.049,1.87,.193],4.878,.387,m.gold.material);
}

function entrance({m,frame}:Crew) {
  const f=frame(hallGates.mid,-Math.PI/2);
  const r=hallGates.width/2;
  m.iron.strut(f(0,.121),f(0,2.421),.081);
  for(const s of [-1,1]) {
    box(f,m.edge,s*r,1.227,0,.807,2.354,.821);
    box(f,m.grey,s*r,.323,0,.828,.443,.856);
    box(f,m.grey,s*r,2.411,0,.897,.144,.888);
    box(f,m.iron,s*r,2.596,0,.398,.203,.406);
    box(f,m.lamp,s*r,2.811,0,.288,.286,.278);
    box(f,m.iron,s*r,3.004,0,.426,.11,.42);
    const offset=(u:number)=>s*u*(r-.404);
    const top=(t:number)=>2.39-.227*(1-Math.cos(Math.PI*t));
    for(let j=0;j<17;j++) {
      const u=offset((j+.5)/17),h=top((j+.5)/17);
      m.iron.strut(f(u,.187),f(u,h+.137),.046);
      if(j%2)box(f,m.gold,u,h+.163,0,.073,.103,.072);
    }
    const arch=Array.from({length:13},(_,i)=>f(offset(i/12),top(i/12)));
    m.iron.chain(arch,.092);
    for(const y of [.233,.514,1.811])
      box(f,m.iron,offset(.5),y,0,r-.392,y<.3?.219:.066,.092);
    for(const u of [.206,.501,.796])
      m.gold.chain([f(offset(u)-.102,.378,.065),f(offset(u),.499,.065),
        f(offset(u)+.102,.378,.065),f(offset(u),.267,.065),f(offset(u)-.102,.378,.065)],.033);
  }
  const entry=frame([-6.628,-75.52]);
  for(const s of [-1,1])m.yellow.strut(entry(-1.132,.103,s*2.802),entry(1.132,.103,-s*2.802),.087,4,.012);
  for(const v of parkingPosts) {
    const p=frame([-5.584,v]);
    m.iron.strut(p(0,.08),p(0,1.071),.113,6);
    for(const y of [.476,.852])m.white.strut(p(0,y),p(0,y+.094),.12,6);
  }
  box(frame([-7.124,-81.234]),m.shade,0,1.006,0,2.381,1.936,4.69);
  box(frame([-6.92,-55.744]),m.sand,0,1.053,0,3.148,1.916,2.823);
}


function cycle({m,frame}:Crew,p:Point,s:number) {
  const f=frame(p,s*Math.PI/2);
  for(const x of [-.493,.493]){
    const rim=(a:number,r:number)=>f(x+r*Math.cos(a),.497+r*Math.sin(a));
    for(const [width,r] of [[.046,.311],[.021,.278]]) {
      const wheel=Array.from({length:17},(_,j)=>rim(j*Math.PI/8,r));
      (width>.032?m.iron:m.blue).chain(wheel,width);
    }
    for(let j=0;j<6;j++)m.steel.strut(rim(j*Math.PI/6,.29),rim(j*Math.PI/6,-.29),.009);
  }
  m.blue.chain([f(-.491,.497),f(-.153,.781),f(.031,.488),f(-.491,.497)],.053);
  m.blue.chain([f(.024,.488),f(.327,.938),f(.491,.497)],.062);
  m.iron.strut(f(-.149,.783),f(-.207,.991),.041);
  box(f,m.iron,-.196,1.021,0,.251,.078,.162);
  m.steel.strut(f(.331,.898),f(.287,1.169),.053);
  m.iron.strut(f(.287,1.169,-.216),f(.287,1.169,.216),.042);
  box(f,m.grey,.522,.901,0,.309,.196,.297);
  box(f,m.iron,.522,.998,0,.334,.037,.316);
  m.iron.strut(f(0,.497),f(.059,.174,.142),.028);
}

function smallCourt({site,m,frame,local,panel}:Crew,trees:Canopy) {
  for(const [i,[centre,r]] of gardenBeds.entries()) {
    const ring=oval(centre,r);
    site.g.extrude({points:ring.map(local)},.096,.326,m.shade.material);
    for(const span of links([...ring,ring[0]])) {
      const side=panel(span);
      box(side,m.white,0,.263,0,span.width+.014,.369,.163);
      box(side,m.grey,0,.464,0,span.width+.021,.076,.216);
    }
    for(let j=0;j<16;j++) {
      const a=j*Math.PI*.125,rad=r-.43;
      const [x,z]=local([centre[0]+rad*Math.cos(a),centre[1]+rad*Math.sin(a)]);
      trees.plants.bush(x,.393,z,.782,.442+(j%4)*.042,j%5===1);
    }
    const f=frame(centre,.196);
    if(i===1) {
      // A light-coloured ornamental stone beside the circular bed.
      const bevel=(j:number,l:number)=>f(.049+l*.282+(.938-l*.518)*Math.cos(j*Math.PI*.25),
        .405+l*(1.051+.154*Math.cos(j*1.571)),.031+(.699-l*.39)*Math.sin(j*Math.PI*.25));
      for(let j=0;j<8;j++) {
        m.white.quad(bevel(j,0),bevel(j,1),bevel(j+1,1),bevel(j+1,0));
        m.white.triangle(bevel(j+1,1),bevel(j,1),f(.29,1.788));
      }
      continue;
    }
    box(f,m.grey,0,.989,0,1.572,1.212,1.464);
    for(let j=0;j<4;j++)box(f,m.steel,0,.583+j*.295,0,1.589,.031,1.482);
    box(f,m.white,0,1.606,0,1.683,.089,1.634);
    m.steel.strut(f(0,1.63),f(.021,4.266),.094,7);
    for(const s of [-1,1]) {
      const ring=Array.from({length:29},(_,j)=>{
        const a=j*Math.PI/14;
        const u=s*(.68*Math.cos(a)+.386*Math.sin(a));
        return f(u,2.854+1.108*Math.sin(a),.439*Math.cos(a)+s*.093);
      });
      m.steel.chain(ring,.103,6);
    }
    site.g.add(new SphereGeometry(.248,16,9),m.gold.material,f(.024,4.293));
  }
  civicTrees.forEach((p,i)=>{
    const [x,z]=local(p);
    trees.tree([x,.038,z],6.42+i*.329,2.733+(i%3)*.274,5);
    trees.plants.bush(x,.083,z,1.645,.805,i%3===0);
  });
}

export function civicFrontage(scene:Crew,trees:Canopy,font:Font) {
  home(scene,redHall,mainEave,true);
  home(scene,sideAnnex,annexEave,false);
  roofing(scene);
  hall(scene,font);
  entrance(scene);
  bikes.forEach((p,i)=>cycle(scene,p,i?1:-1));
  smallCourt(scene,trees);
}
