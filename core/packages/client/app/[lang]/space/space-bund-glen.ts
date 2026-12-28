import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, localFace, planPoint, type Face, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { at, glenKit, pair, series, type GlenKit, type Mould } from './space-bund-glen-kit';
import { pierced, rustication, sconce, stoneRail, wallLights, type Light } from './space-bund-glen-windows';
import { crest, entrance, portalWidth } from './space-bund-glen-porticos';
import { dentils, frontLintel, pilasters, projection } from './space-bund-glen-carving';
import { glenRoof, railGallery } from './space-bund-glen-roof';

// Bund 28. Shanghai Clearing House Year Book 2025, pp. 2–3 and 82–83, and
// the restoration photographs published by Shanghai Culture & Tourism in 2022.
// The two entrances are different. Zhongshan Road has a recessed bronze
// revolving door. The main entrance and its clock face Beijing East Road.
const east = localFace(0,-.31,-Math.PI/2);
const eastLimits = [-7.71,8.74] as const;
const eastBays = [-6.221,-2.267,0,2.267,6.221];
const southBays = [7.473,10.786,14.099,17.412,20.725,24.038];

function ground(k:GlenKit, f:Face, l:number, r:number, lights:Light[], portico?:boolean) {
  const cut: [number,number,number]|undefined = portico===undefined ? undefined : [0,portalWidth(portico),4.26];
  pierced(k,f,l,r,-.465,9.912,k.granite,lights,cut);
  const sconces = portico===undefined ? [] : portico ? [-3.907,3.907,8.015] : [-31.031,-26.556,26.556];
  rustication(k,f,l,r,lights,cut,portico===true,sconces);
  if(portico!==undefined) entrance(k,f,portico);
}

function fanlight(x:number,fanWidth=.58):Light {
  return {x,y:1.063,w:1.812,h:3.073,arch:.906,fanWidth,dressing:'fan',depth:.274};
}

function riverFront(k:GlenKit) {
  const [l,r]=eastLimits;
  const base: Light[] = [fanlight(-6.221,.53),fanlight(6.221)];
  const upper: Light[]=[];
  for(const x of eastBays) {
    const outer=Math.abs(x)>5;
    base.push({x,y:6.124,w:outer?1.216:1.286,h:2.411,depth:.232});
    upper.push({x,y:10.363,w:1.314,h:2.335,dressing:outer?'lintel':'plain'});
    if(x!==0) {
      upper.push({x,y:14.387,w:1.314,h:2.293,dressing:outer?'lintel':'plain'});
      upper.push({x,y:18.074,w:1.297,h:2.085,dressing:'frieze'});
    }
  }
  ground(k,east,l,r,base,true);
  pierced(k,east,l,r,9.912,21.057,k.stone,upper);
  // Smooth second-storey centre under the English inscription, terminated by
  // deep rusticated corner blocks at the two ends of the elevation.
  for(const x of [-3.767,-1.131,1.131,3.767]) {
    const w=Math.abs(x)>2?1.503:.678;
    k.panel(east,x,7.508,w,2.874,.062,.101,k.granite);
  }
  for(const x of [-7.315,-5.144,5.144,7.581]) {
    k.panel(east,x,14.764,.519,9.183,.051,.104,k.stone);
  }
  pilasters(k,east,3.883);
  projection(k,east,true);
  frontLintel(k,east);
  dentils(k,east,l,-1.403,20.624,.563,.557);
  dentils(k,east,1.403,r,20.624,.563,.557);
  wallLights(k,east,[-7.138,-5.03,-3.658,3.658,5.03,7.138],6.018,.296);
  for(const s of pair) {
    const x=6.221*s;
    k.panel(east,x,5.085,2.828,.231,.356,.362,k.granite);
    for (const dx of pair) {
      k.panel(east,x+dx*1.184,5.656,.718,.763,.234,.241,k.granite);
      k.fillet(east,x+dx*1.182,5.637,.568,.554,.269,.04,k.bead);
    }
  }
}

function roundCorner(k:GlenKit, arc: Plan) {
  // Treat the curved returns as a single course. Dividing one stone at each
  // tessellation edge produces conspicuous false vertical mortar joints.
  for(const side of [arc.slice(0,5),arc.slice(5)]) {
    const mid=length(side[0],side[1])+length(side[1],side[2]);
    sconce(k,at(front(side[1],side[3]),0,.026),0);
    for(const [a,b,n,relief] of [[.98,3.23,5,.097],[3.23,4.76,3,.084],[6.07,9.16,6,.049]]) {
      const h=(b-a)/n;
      for(let i=0;i<n;i++) {
        const y=a+h*i;
        k.profile(side,[[y+.012,-.002,k.shade],[y+.034,relief,k.shade],
          [y+h-.034,relief,k.granite],[y+h-.012,-.002,k.granite]],false,a<5?[mid,2.976]:undefined);
      }
    }
    k.profile(side,[[21.143,.358,k.granite],[21.838,.358,k.granite],[21.879,.405,k.bead],
      [21.962,.405,k.dressed],[21.983,.098,k.bead],[21.158,.098,k.dressed]]);
  }
  for(let i=0;i<arc.length-1;i++) {
    const a=arc[i], b=arc[i+1], f=front(a,b), half=length(a,b)*.5;
    if(i===4) {
      ground(k,f,-half,half,[fanlight(0,.281),{x:0,y:6.109,w:1.281,h:2.29,depth:.206}]);
      pierced(k,f,-half,half,9.912,21.057,k.stone,[
        {x:0,y:10.374,w:1.278,h:2.313,dressing:'lintel'},
        {x:0,y:14.39,w:1.278,h:2.292,dressing:'lintel'},
        {x:0,y:18.083,w:1.269,h:2.05,dressing:'frieze'},
      ]);
      crest(k,f,0,5.065,.521,.684,true);
      k.panel(f,0,9.041,1.58,.631,.068,.146,k.granite);
      k.inscription(f,'1921',0,9.028,.102,1.17,.443,k.dressed,.056);
      dentils(k,f,-half,half,20.624,.557,.539);
      stoneRail(k,f,0,21.549,3,.336,.64);
      for(const s of pair) {
        k.solid(f,s*1.167,21.556,.417,.762,.372,.345,k.granite);
        k.solid(f,s*1.167,21.947,.472,.091,.416,.411,k.bead);
      }
    } else {
      k.rect(f,0,4.7235,2*half,10.377,0,k.granite);
      k.rect(f,0,15.4845,2*half,11.145,0,k.stone);
      if(i%2===0) k.panel(f,0,20.624,.239,.204,.538,.273,k.dressed);
      if(i===1 || i===7) wallLights(k,f,[0],10.102,.202);
    }
  }
  for(const s of pair) {
    const u=s>0 ? 8.069 : -7.563;
    k.solid(east,u,21.561,s>0?1.358:.606,.733,.332,.363,k.granite);
    k.solid(east,u,21.947,s>0?1.391:.673,.081,.396,.397,k.bead);
  }
}

function beijingFront(k:GlenKit,f:Face,span:number) {
  const half=span/2;
  const base:Light[]=[{x:0,y:6.151,w:2.23,h:2.663,arch:1.053}];
  const upper:Light[]=[];
  for(const s of pair) {
    base.push(fanlight(28.931*s),{x:s*28.931,y:6.072,w:1.472,h:2.53,arch:.735});
    base.push({x:s*4.377,y:1.048,w:1.048,h:3.149,cols:3},{x:s*3.424,y:6.109,w:1.279,h:2.451});
    for(const u of southBays) {
      const x=u*s;
      base.push({x,y:1.061,w:1.856,h:3.109,cols:6,rows:7,depth:.294},
        {x,y:6.104,w:1.394,h:2.405});
      upper.push({x,y:10.359,w:1.419,h:2.339},{x,y:14.369,w:1.419,h:2.33},{x,y:18.056,w:1.416,h:2.019,dressing:'frieze'});
    }
    const x=s*3.281;
    upper.push({x,y:10.371,w:1.017,h:2.316,cols:3},{x,y:14.38,w:1.017,h:2.324,cols:3},{x,y:18.047,w:1.053,h:2.077,cols:3});
    upper.push({x:s*28.931,y:18.528,w:1.404,h:1.631,dressing:'frieze'});
  }
  upper.push({x:0,y:18.584,w:1.618,h:1.596,dressing:'frieze'});
  ground(k,f,-half,half,base,false);
  pierced(k,f,-half,half,9.912,21.057,k.stone,upper);
  pilasters(k,f,5.257);
  for(const s of pair) {
    const x=s*28.931;
    projection(k,at(f,x),false);
    pilasters(k,at(f,x),1.719);
    railGallery(k,f,s*15.756,19.471,14.257,.735);
    stoneRail(k,f,x,5.616,3,.263);
    for(const a of southBays) {
      const x=s*a;
      k.panel(f,x,4.285,2.166,.19,.147,.182,k.granite);
      k.panel(f,x,4.451,2.319,.103,.164,.184,k.dressed);
      for(const dx of pair) k.panel(f,x+dx*.983,2.619,.097,3.119,.117,.167,k.dressed);
      for(const y of [1.526,3.141]) k.panel(f,x,y,1.758,.056,-.142,.054,k.iron);
      for (const dx of [-.591,0,.591]) k.panel(f,x+dx,2.645,.047,3.082,-.102,.045,k.iron);
    }
    k.shelf(f,15.761*s,14.052,[[4.681,-.027,k.shade],[4.824,.393,k.dressed],[4.91,.493,k.bead],
      [5.122,.493,k.dressed],[5.239,.53,k.bead],[5.28,.024,k.dressed]]);
    for(const u of series(5,9.177,22.368)) {
      k.panel(f,s*u,4.622,.274,.273,.309,.316,k.dressed);
      k.panel(f,s*u,4.453,.187,.073,.221,.186,k.bead);
      for(const dx of pair) k.panel(f,s*u+dx*.128,4.721,.099,.12,.447,.282,k.bead);
    }
    for (const u of [6.045,9.13,15.757,22.383,25.482]) {
      k.panel(f,s*u,13.858,.307,.214,.598,.644,k.dressed);
      k.g.beam(f(s*u,13.33,.109),f(s*u,13.874,.537),.207,k.shade,.241);
      k.panel(f,s*u,13.311,.24,.132,.199,.251,k.bead);
    }
    wallLights(k,f,[5.156,12.51,18.987,26.968,30.491].map(u=>s*u),6.034,.219);
    for(const x of southBays.slice(1,-1)) {
      k.fillet(f,x*s,5.619,2.841,.598,.094,.042,k.dressed);
      for(const dx of [-.994,-.497,0,.497,.994]) {
        k.roundel(f,x*s+dx,5.621,.171,.081,k.shade,10);
        k.roundel(f,x*s+dx,5.621,.139,.109,k.granite,10);
      }
    }
  }
  projection(k,f,false);
  dentils(k,f,-half,half,20.624,.716,.55);
}

function serviceWalls(k:GlenKit, back:Plan) {
  const {granite,stone,iron,metal}=k;
  for(let i=0;i<back.length-1;i++) {
    const a=back[i], b=back[i+1], f=front(a,b);
    const span=length(a,b), half=span/2;
    const west=i===0, north=i===back.length-2;
    const count=span>5? Math.floor(span/3.397) : 0;
    const lights:Light[]=[];
    for(const x of count ? series(Math.max(2,count),-half+(north?4.19:1.753),half-1.757) : []) {
      for(const [y,h] of [[1.16,2.862],[6.213,2.196],[10.506,2.182],[14.511,2.223],[18.217,1.871]]) {
        if(west && y<2 && Math.abs(x)<2.2) continue;
        lights.push({x,y,h,w:1.388,cols:3,rows:4,dressing:'service',depth:.143});
      }
    }
    pierced(k,f,-half,half,-.465,9.912,granite,lights.filter(w=>w.y<9),west?[0,2.592,3.966]:undefined);
    pierced(k,f,-half,half,9.912,21.057,stone,lights.filter(w=>w.y>9));
    if (west) {
      rustication(k,f,-half,half,lights.filter(w=>w.y<9),[0,2.592,3.966]);
      k.rect(f,0,1.783,2.593,4.384,-.208,k.joint);
      for(const s of pair) {
        const jamb:Face=(u,y,d=0)=>f(s*(1.296-d),y,-.105+s*u);
        k.rect(jamb,0,1.769,.214,4.415,0,granite);
      }
      for(const s of pair) {
        k.panel(f,s*.63,1.682,1.222,3.294,-.126,.143,iron);
        k.rect(f,s*.63,2.275,.902,1.647,-.107,k.glass[1]);
        k.fillet(f,s*.63,2.275,.989,1.749,-.068,.048,metal);
        k.fillet(f,s*.63,.842,.985,.881,-.071,.054,metal);
        k.panel(f,s*1.297,2.044,.137,3.892,.091,.309,granite);
        k.panel(f,s*.123,1.342,.048,.664,-.012,.139,metal);
      }
      for(const y of series(6,3.42,3.87)) k.panel(f,0,y,2.494,.038,-.086,.118,metal);
      k.panel(f,0,4.014,3.192,.167,.237,.627,k.dressed);
    }
    if(span>12) {
      for(const x of [-half+.722,half-.62]) {
        k.g.beam(f(x,.12,.163),f(x,20.181,.163),.119,metal,.124,true);
        for(const y of [1.816,5.936,10.433,14.288,18.126]) k.panel(f,x,y,.158,.052,.24,.241,iron);
      }
    }
    if(north) {
      // Short grated landings are visible in the gap to the bank at No. 29.
      for(const y of [5.825,10.165,14.166,17.875]) {
        const x=-half+6.167;
        k.panel(f,x,y,5.86,.134,1.025,1.162,k.shade);
        for(const u of series(14,x-2.893,x+2.893)) k.g.beam(f(u,y+.051,.984),f(u,y+.967,.984),.025,iron);
        for(const h of [.416,.953]) k.g.beam(f(x-2.94,y+h,.984),f(x+2.94,y+h,.984),.043,iron);
        for(const s of pair) {
          const end=x+s*2.883;
          k.g.beam(f(end,y+.951,0),f(end,y+.951,.99),.041,iron);
          k.g.beam(f(end,y-.539,.024),f(end,y-.04,.941),.077,metal);
        }
      }
    }
  }
}

export function glenLine(lots: Lot, material: MaterialFactory, font: Font) {
  const k=glenKit(lots,material,font);
  const {granite,bead,dressed,shade,joint}=k;
  const lot=k.outline(177930858);
  const [nw,sw]=lot, ne=lot[7], north=lot.slice(8);
  // The source polygon's rectangular south jog crosses the Beijing carriageway.
  // Follow the photographed straight frontage 1.2 m behind the kerb, preserving
  // the west, north, lane notch and river anchors. The chord carries the 1921 bay.
  const arc: Plan=[0,6,12,18,24,67.424,73.424,79.424,85.424,91.424].map(deg=>{
    const t=deg*Math.PI/180;
    return [-3.25+3.25*Math.cos(t),7.4+3.25*Math.sin(t)];
  });
  const turn=arc[arc.length-1], south=front(turn,sw), span=length(turn,sw);
  const back:Plan=[sw,nw,...north.reverse(),ne];
  const plan:Plan=[...arc,...back];
  riverFront(k);
  roundCorner(k,arc);
  beijingFront(k,south,span);
  serviceWalls(k,back);

  const toe:Mould=[[-.348,.081,shade],[.407,.081,granite],[.491,.133,granite],
    [.771,.133,granite],[.815,.165,bead],[.973,.165,granite],[1.022,.028,bead]];
  for(const edge of [
    [planPoint(east,-portalWidth(true)/2),...arc,planPoint(south,portalWidth(false)/2)],
    [planPoint(south,-portalWidth(false)/2),sw,planPoint(front(sw,nw),1.298)],
    [planPoint(front(sw,nw),-1.298),nw,...back.slice(2),planPoint(east,portalWidth(true)/2)],
  ]) k.profile(edge,toe);
  k.profile(plan,[[4.704,.028,shade],[4.783,.185,dressed],[4.831,.232,bead],[5.157,.232,granite],
    [5.191,.299,bead],[5.249,.299,bead],[5.303,.017,dressed]],true);
  k.profile(plan,[[5.937,.013,shade],[5.976,.186,dressed],[6.073,.186,bead],[6.121,-.01,granite]],true);
  k.profile(plan,[[9.718,.018,shade],[9.839,.121,granite],[9.923,.103,dressed],
    [9.967,.202,dressed],[10.087,.202,bead],[10.124,-.01,dressed]],true);
  k.profile(plan,[[19.324,-.024,shade],[19.407,.068,dressed],[19.576,.079,dressed],[19.646,-.025,bead]],true);
  k.profile(plan,[[20.113,-.028,shade],[20.182,.164,dressed],[20.244,.164,bead],[20.297,.267,dressed],
    [20.433,.267,shade],[20.548,.381,joint],[20.612,.422,shade],[20.776,.718,shade],[20.877,.718,dressed],
    [20.914,.635,bead],[21.052,.635,dressed],[21.105,.761,bead],[21.196,.761,dressed],[21.254,-.23,bead],
    [21.092,-.23,dressed]],true);
  glenRoof(k,plan,back);
  return k.result();
}
