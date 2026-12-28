// From the repository root, run node <this file> [--write] [--inspect] [launch ...].
// The default mode verifies without changing the source. --write is explicit.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { scanCity } from './flight-city.mjs';

const client=resolve('core/packages/client'), space=resolve(client,'app/[lang]/space');
const req=createRequire(client+'/package.json');
const args=process.argv.slice(2);
const source='space-shanghai-flight-path.ts';
const local=resolve(import.meta.dirname,source);
const input=existsSync(local)?local:resolve(space,source);
const original=readFileSync(input,'utf8');
const marker=/  \/\/ BEGIN SURVEY\n[^]*?  \/\/ END SURVEY/;
assert(marker.test(original));
function compile(code) {
  const {outputFiles}=req('esbuild').buildSync({
    stdin:{resolveDir:space,loader:'ts',contents:code+'\nexport {views, paths, curve, visitForView};'},
    platform:'node',target:'node22',bundle:true,format:'cjs',write:false,
  });
  const module={exports:{}};
  Function('exports','module','require',outputFiles[0].text)(module.exports,module,req);
  return module.exports;
}
const lib=compile(original.replace(marker,''));
const {views,visitForView,shanghaiFlightLaunch,curve}=lib;
const extra=['panoramaCrown','redHall','receptionHall','heroes','regentSky','broadwayCrown','astorSky','unionSky',
  'pearl','pearlPark','chenCourtyard','shanghaiTower','jinmao','swfc',
  'peace','customs','hsbc','aurora','citigroup','mirae','grandTower','ifc','superBrand','wanxiang','pudongCustoms','conferenceGlobe',
  'museumPudong','westTunnel','oceanAquarium','infoCenter','foxconnPlaza','xingzhan','grandKempinski','merchants','twinStar','bocTower',
  'bocomTower','tomson','noahsClub','skylineMansion','oceanOne','yanlordRiver','fortuneSeaview','fortunePlaza','comac','shanghaiArch',
  'bea','taipingCrown','brics','pingAn','bankShanghai','azia','golden','oneLujiazui','jasper','portBuilding','galaHall','pufaTower',
  'icbc','chinaLife','ruiming','uob','minsheng','huaxia','liangyou','artMuseum','shimaoNorth','shimaoThree','shimaoSeven','shimaoSouth'];
const keys=Object.keys(views);
// A copied subject can redirect all rooms in a building to an unrelated
// camera added earlier in the file. Check the door against the actual aim.
for(const visit of new Set(keys.map(visitForView))) {
  if (!visit?.outside) continue;
  const [x,,z]=views[visit.door].camera, [tx,,tz]=views[visit.outside].target;
  assert(Math.hypot(tx-x,tz-z)<250,'Check subject: '+visit.door+' -> '+visit.outside);
}
const launches=new Set([...extra,...keys.flatMap(k=>[visitForView(k)?.outside,shanghaiFlightLaunch(k)]).filter(Boolean)]);
const selected=args.filter(a=>!a.startsWith('--'));
const all=[...launches].sort();
const list=selected.length ? selected : all;
assert(list.every(k=>views[k] && !views[k].inside),'Unknown or indoor launch');
const city=scanCity(resolve(client,'public/assets/space/blender-v1/shanghai.glb'),list.map(k=>views[k]),req('three'));
console.log('Survey',city.summary,'RSS MiB',Math.round(process.memoryUsage().rss/1048576));

function point([x,y,z]) { return {x,y,z}; }
function location(key) {
  const {camera,target,subject}=views[key], scene=city.near(target);
  const start=point(camera), centre=point(target);
  const d=Math.hypot(start.x-centre.x,start.z-centre.z);
  const i=scene.offset(centre.x,centre.z), j=scene.offset(start.x,start.z);
  const site=subject ?? city.names[scene.owner[i]];
  return {key,scene,site,start,centre,d,i,j};
}
if(args.includes('--inspect')) {
  for(const key of list) {
    const {scene,site,start,d,i,j}=location(key);
    const b=city.bounds.get(site);
    const bounds=b?[...b.min.toArray(),...b.max.toArray()].map(Math.round).join(','):'-';
    const launch='above '+(start.y-scene.roof[j]/10).toFixed(1)+' free '+(start.y-scene.safe[j]/10).toFixed(1);
    console.log(key,site,bounds,'d',Math.round(d),'top',scene.roof[i]/10,launch,city.names[scene.owner[j]]);
  }
  process.exit(0);
}

const {sin,cos,PI,hypot,abs,ceil,max,min,round} = Math;
const clamp=(x,a,b)=>min(b,max(a,x));
const clearance=8;
const radialMargin=city.cell*city.margin;
const buildingGroups={
  aurora:['aurora'],wanxiang:['wanxiang'],westTunnel:['westTunnel'],portBuilding:['port'],
  mandarinHotel:['mandarin'],ifc:['ifcNorth','ifcSouth'],expoArenaRoof:['expoArena'],jinmao:['jinmao'],
  astorSky:['astor'],unionSky:['unionChurch'],shanghaiTower:['towerPodium'],swfc:['swfcPodium'],
  tomson:['tomson'],charteredSky:['charteredBuilding'],customs:['root/147/5','customsDetail'],
  oceanOne:['ocean'],twinStar:['twinstar'],skylineMansion:['mansion'],yanlordRiver:['yanlord'],
  fortuneSeaview:['fortune'],fortunePlaza:['finance'],shimaoThree:['shimao'],hsbc:['root/147/6','hsbcDetails'],
  peace:['root/147/4'],galaHall:['gala'],bundBfc:['bundBfc'],regentSky:['regent'],
};

function requirements(loc, radius, angle, orbit, spacing) {
  const {scene,centre,start,d}=loc;
  const pose=curve(start,centre,radius,start.y+1,angle);
  const steps=ceil((3*abs(radius-d) + abs(angle)*PI/180*(d*.3 + radius*1.8))/spacing);
  const p={...start};
  let level=0;
  for(let i=1;i<=steps;i++){
    pose(i/steps,0,p);
    const pad=spacing<1 ? spacing : 0;
    const a=scene.offset(p.x-pad,p.z-pad), b=scene.offset(p.x+pad,p.z+pad);
    // Include the corners at a cell transition. Grazing a high roof may
    // occupy a shorter sub-arc than the sampling step.
    const surface=(a===b ? scene.safe[a] : max(scene.safe[a],scene.safe[b],
      scene.safe[scene.offset(p.x-pad,p.z+pad)],scene.safe[scene.offset(p.x+pad,p.z-pad)]))/10;
    level=max(level,start.y+(surface+clearance-start.y)/(p.y-start.y));
    if(level>max(400,start.y+240)) return Infinity;
  }
  return ceil(max(level,orbit));
}

function horizon({scene,centre}) {
  const {cell}=city;
  const floors=new Uint16Array(261);
  // Every point of a square lies between its nearest and farthest radii.
  // Fit every integer ring simultaneously and include tangencies exactly.
  const x0=Math.floor((centre.x-262-scene.left)/cell);
  const z0=Math.floor((centre.z-262-scene.top)/cell);
  for(let z=z0;z<=z0+525/cell;z++) for(let x=x0;x<=x0+525/cell;x++) {
    const h=scene.safe[z*scene.width+x];
    if(!h) continue;
    const dx=abs(scene.left+cell*(x+.5)-centre.x), dz=abs(scene.top+cell*(z+.5)-centre.z);
    const near=ceil(hypot(max(0,dx-cell/2),max(0,dz-cell/2)));
    const far=min(260,hypot(dx+cell/2,dz+cell/2));
    for(let r=near;r<=far;r++) floors[r]=max(floors[r],h);
  }
  return r=>ceil(floors[r]/10)+clearance;
}

// Only penalise an intervening facade, not the structure being filmed.
// This statistic concerns presentation, not the collision test above.
function visibility(loc,p) {
  const {site,key,centre,scene}=loc, matches=buildingGroups[key];
  const bounds=city.bounds.get(site);
  const d=hypot(p.x-centre.x,p.z-centre.z);
  const steps=ceil(d/3);
  for(let i=1;i<steps;i++){
    const t=i/steps;
    if((1-t)*d<18) break;
    const x=p.x+(centre.x-p.x)*t, z=p.z+(centre.z-p.z)*t;
    const idx=scene.offset(x,z);
    if(scene.roof[idx]/10 < p.y+(centre.y-p.y)*t) continue;
    const blocker=city.names[scene.owner[idx]];
    if(blocker===site||matches?.some(s=>blocker.startsWith(s))) break;
    if(bounds && blocker.startsWith('root/') && x>=bounds.min.x && z>=bounds.min.z &&
      x<=bounds.max.x && z<=bounds.max.z && scene.roof[idx]/10<=bounds.max.y+2) break;
    return blocker;
  }
}

function framing(loc,radius,level,angle,orbit) {
  const pose=curve(loc.start,loc.centre,radius,level,angle);
  const out={...loc.start};
  let blocked=0, seen=0;
  for(let i=1;i<=16;i++) {
    pose(i/16,0,out);
    blocked+=Number(!!visibility(loc,out));
    seen++;
  }
  if(orbit) for(let i=0;i<48;i++){
    pose(1,i*PI*radius/24,out);
    blocked+=Number(!!visibility(loc,out));
    seen++;
  }
  return blocked/seen;
}

// Any pause along a portrait or pass may be followed by a fresh orbit.
// Reject routes where the joining spiral would cut through a nearby tower.
function canJoin(loc,first,orbit) {
  const {scene,centre,start,d}=loc;
  const lead=curve(start,centre,...first), q={}, p={};
  const steps=(r,y,[to,level,angle])=>ceil(20+(hypot(r-to,y-level)+abs(angle)*PI/180*max(r,to))/6);
  const n=steps(d,start.y,first);
  for(let i=0;i<=n;i++){
    lead(i/n,0,q);
    const join=curve(q,centre,...orbit);
    const count=steps(hypot(q.x-centre.x,q.z-centre.z),q.y,orbit);
    for(let j=0;j<=count;j++){
      join(j/count,0,p);
      if(scene.safe[scene.offset(p.x,p.z)]/10+5.5>p.y) return false;
    }
  }
  return true;
}

function choose(loc, mode, preferredSign, join) {
  const {d,centre,start,key}=loc;
  const orbit=mode==='circle';
  const ringAt=orbit?horizon(loc):()=>0;
  const b=city.bounds.get(loc.site);
  const width=b ? min(d*.7,138,.5*Math.sqrt((b.max.x-b.min.x)*(b.max.z-b.min.z))) : 0;
  const distant=!orbit && d>495;
  const ideal=clamp(d*(orbit ? .68 : .54),orbit?68:48,orbit?218:distant?430:170);
  const candidates=[];
  const arc=orbit?[42,25,63,12,90]:distant?[35,45,60,82,25]:[82,105,60,135,45];
  for(let r=32;r<=min(distant ? d*.75 : 260,max(125,ideal*1.7));r+=distant?8:4) {
    const ring=ringAt(r);
    const nominal=orbit?max(36,centre.y+r*.29,start.y*.89):max(24,centre.y+r*.06,start.y*.65);
    const base=abs(Math.log(r/ideal))*2.1+max(0, width/r-1)*(orbit?4:1);
    for(const bend of arc) for(const direction of [preferredSign,-preferredSign]) {
      const angle=bend*direction;
      let y=max(ceil(nominal),requirements(loc,r,angle,ring,2.5));
      if(!Number.isFinite(y)) continue;
      const climb=abs(y-start.y)/hypot(d-r,y-start.y,bend*PI/180*d*.066);
      const pitch=(y-centre.y)/r;
      const arcCost=abs(bend-(orbit?42:distant?38:90))*(orbit ? .008 : distant ? .028 : .013);
      const score=base + (y-nominal)/(r*.5+24) + max(0,pitch-.85)*4
        + max(0,climb-.68)*2.5 + arcCost + (direction!==preferredSign ? .15 : 0);
      candidates.push({r,y,angle,score,ring});
    }
  }
  candidates.sort((a,b)=>a.score-b.score);
  let best, cost=Infinity;
  for(const {r,y,angle,score} of candidates) {
    if(score>=cost) break;
    const ring=ringAt(r);
    const actual=max(y,requirements(loc,r,angle,ring,.5));
    if(actual>y+20) continue;
    const blocked=framing(loc,r,actual,angle,orbit);
    const result=score+blocked*32+(blocked ? .75 : 0)+(actual-y)/(r*.32+8);
    if(result<cost && canJoin(loc,[r,actual,angle],join??[r,actual,angle])) {
      cost=result; best=[r,actual,angle];
    }
  }
  assert(best,'No safe path for '+key+' '+ mode);
  return best;
}

function survey(key) {
  const loc=location(key);
  const orbit=choose(loc,'circle',1);
  const flyby=choose(loc,'flyby',-Math.sign(orbit[2]),orbit);
  return [...orbit,...flyby];
}

const entries={};
for (const k of list) {
  entries[k]=survey(k);
  console.log(k,entries[k].join(','));
}

const updated=original.replace(marker,[
  '  // BEGIN SURVEY',
  ...Object.entries(entries).map(([k,a])=>'  '+k+': ['+a.join(', ')+'],'),
  '  // END SURVEY',
].join('\n'));
const mod=compile(updated);

function check(key,mode) {
  const loc=location(key);
  const {scene,start,centre,key:launch}=loc;
  const pose={...start}, aim={...centre};
  const flight=mod.createShanghaiFlight(key,mode,pose,aim);
  assert(flight && Number.isFinite(flight.maxSpeed) && flight.maxSpeed>0);
  assert.equal(mod.shanghaiFlightLaunch(key),launch);
  flight.sample(0,pose,aim);
  assert.deepEqual(pose,start); assert.deepEqual(aim,centre);
  const [radius,height]=entries[key];
  const orbit=mode==='circle';
  let distance=0, change=0, worst=Infinity, closest, minSight=Infinity, maxSlope=0, maxTurn=0;
  let levelAt, blocked=0, frames=0;
  const step=.35;
  while(distance<4000) {
    distance+=step;
    const {x,y,z}=pose;
    const done=flight.sample(distance,pose,aim);
    assert.deepEqual(aim,centre);
    const travel=hypot(x-pose.x,y-pose.y,z-pose.z);
    assert(Number.isFinite(travel) && travel<=step*1.12, key+' uneven travel '+travel);
    if(travel>0){
      maxSlope=max(maxSlope,abs(y-pose.y)/step);
      const a=Math.atan2(x-centre.x,z-centre.z)-Math.atan2(pose.x-centre.x,pose.z-centre.z);
      maxTurn=max(maxTurn,abs(Math.atan2(sin(a),cos(a)))/step);
    }
    change+=abs(y-pose.y);
    minSight=min(minSight,hypot(pose.x-centre.x,pose.z-centre.z));
    const idx=scene.offset(pose.x,pose.z);
    const clear=pose.y-scene.safe[idx]/10;
    if(clear<worst) { worst=clear; closest=[pose.x,pose.y,pose.z].map(round); }
    if((frames++%8)===0 && visibility(loc,pose)) blocked++;
    if(done) { assert(!orbit); break; }
    if(orbit && abs(pose.y-height)<1e-5 && abs(hypot(pose.x-centre.x,pose.z-centre.z)-radius)<1e-5) {
      levelAt??=distance;
      if(distance-levelAt>=radius*2*PI+step) break;
    }
  }
  assert(distance<4000 && abs(change-abs(start.y-pose.y))<.01,'Bobbing or non-terminating '+key);
  assert(worst>=5.8,`${key} ${mode} ${worst} m at ${closest}`);
  const speed=flight.maxSpeed;
  return {key,mode,metres:round(distance),seconds:round(distance/speed),vertical:+worst.toFixed(1),gap:min(radialMargin,worst),
    horizontalRange:round(minSight),maxRise:+(maxSlope*speed).toFixed(1),maxYaw:+(maxTurn*speed*180/PI).toFixed(1),
    occluded:round(blocked*800/frames),closest,frames};
}
const checks=list.flatMap(key=>['circle','flyby'].map(mode=>check(key,mode)));
// Exercise the actual public sampler, including command changes on both
// approaches, from behind each building, and after an arbitrary manual pan.
function checkSwitches(key) {
  const {scene,start,centre}=location(key);
  const [radius,height,a,pr,py,pa]=entries[key];
  const orbit=curve(start,centre,radius,height,a), pass=curve(start,centre,pr,py,pa);
  const initial={}, eye={}, target={};
  let samples=0, starts=0, closest=Infinity;
  function switchAt(mode) {
    const next=mod.createShanghaiFlight(key,mode,initial,centre);
    assert(next);
    next.sample(0,eye,target);
    assert.deepEqual(eye,initial); assert.deepEqual(target,centre);
    starts++;
    for(let s=1.5;s<=4000;s+=1.5) {
      const done=next.sample(s,eye,target);
      const clear=eye.y-scene.safe[scene.offset(eye.x,eye.z)]/10;
      closest=min(closest,clear);
      assert(clear>=4,key+' '+mode+' switch '+JSON.stringify(initial)+' -> '+JSON.stringify(eye)+' gap='+clear);
      samples++;
      if(done || (mode==='circle' && abs(eye.y-height)<.01 && abs(hypot(eye.x-centre.x,eye.z-centre.z)-radius)<.01)) return;
    }
    assert.fail('Failed to join '+key);
  }
  for (let i=1;i<=24;i++) {
    orbit(i/24,0,initial); switchAt('flyby');
    pass(i/24,0,initial); switchAt('circle');
    orbit(1,i*2*PI*radius/24,initial); switchAt('flyby');
  }
  const away={x:initial.x+2,y:initial.y-2,z:initial.z-1};
  const manual=mod.createShanghaiFlight(key,'circle',initial,away);
  manual.sample(0,eye,target);
  assert.deepEqual(eye,initial); assert.deepEqual(target,away);
  manual.sample(.05*manual.maxSpeed,eye,target);
  assert(hypot(eye.x-initial.x,eye.y-initial.y,eye.z-initial.z)<.2);
  return {samples,starts,closest};
}
const switches=list.map(checkSwitches);
for(const ignored of ['waibaidu','waibaiduWalk','northBund','bund','westBundAI','tankMeadow','huangpu','']) {
  assert.equal(mod.shanghaiFlightLaunch(ignored),undefined,ignored+' must preserve its regional route');
}
if(args.includes('--details')) console.table(checks.map(({closest,...summary})=>summary));
const aliases=keys.filter(k=>mod.shanghaiFlightLaunch(k) && entries[mod.shanghaiFlightLaunch(k)]);
const visits=keys.filter(k=>visitForView(k)?.outside);
for (const key of visits) assert.equal(mod.shanghaiFlightLaunch(key),visitForView(key).outside);
console.log({
  launches:list.length,aliases:aliases.length,visits:visits.length,paths:checks.length,
  samples:checks.reduce((n,c)=>n+c.frames,0),
  switches:switches.reduce((n,c)=>n+c.starts,0),
  switchSamples:switches.reduce((n,c)=>n+c.samples,0),switchGap:min(...switches.map(s=>s.closest)),
  minVertical:min(...checks.map(c=>c.vertical)),minRange:min(...checks.map(c=>c.horizontalRange)),
  maxRise:max(...checks.map(c=>c.maxRise)),maxYaw:max(...checks.map(c=>c.maxYaw)),
  maxBlocked:checks.reduce((a,b)=>a.occluded>b.occluded?a:b),
  longest:checks.reduce((a,b)=>a.seconds>b.seconds?a:b),
});
if(args.includes('--write')) {
  assert(!selected.length,'Refuse to replace all paths with a subset');
  assert.equal(readFileSync(input,'utf8'),original,'Source changed during survey');
  if(updated!==original) writeFileSync(input,updated);
} else if (!selected.length && updated!==original) {
  console.warn('Paths need updating. Re-run with --write once reviewed.');
  process.exitCode=1;
}
