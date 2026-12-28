import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, type Face, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bundFlag } from './space-bund-flag';
import { bankKit, both, offset, steps } from './space-bund-russo-kit';
import { bankReliefs } from './space-bund-russo-relief';
import { bankWindows } from './space-bund-russo-windows';
import { bankDoors } from './space-bund-russo-gate';
import { bankRoof } from './space-bund-russo-roof';
import signs from './space-shanghai-inscriptions.json';

// No. 15, Zhongshan East 1st Road. Five bays on the Bund, seven on
// Jiujiang Road. The gate, enclosed loggia and reliefs follow the post-2014
// restoration, not the 1902 elevation. The separate No. 15A is not part
// of this parcel. All heights are estimated from the 2017 and 2025 views.
export function russoBank(lots: Lot, material: MaterialFactory, font: Font) {
  const {g,outline,finish,group}=block('Russo-Chinese Bank',[-1299.6,1534.4],lots,material);
  g.group.position.y=-.44;
  const [nw,sw,se,ne]=outline(178405875);
  const plan: Plan=[ne,se,sw,nw];
  const street=front(ne,se);
  const k=bankKit(g,finish);
  const { m, box, flat, rib, turned, cornice }=k;
  const sculpture=bankReliefs(k);
  const windows=bankWindows(k,sculpture);
  const doors=bankDoors(k,sculpture,font);

  function downspout(f:Face, x:number) {
    // Record each elbow's stand-off along with its height. The pipe
    // stays against the rustication until just below the string course.
    const route=[[0,-.093,.087],[0,3.586,.087],[.135,3.694,.504],[.135,4.392,.504],
      [.328,4.521,.251],[.328,10.073,.251],[.408,10.295,.274],[.408,10.768,.274],
      [.328,10.904,.251],[.328,14.955,.251],[.219,15.127,.539],[.219,16.933,.539],[.104,17.441,.539]];
    const path=route.map(([u,y,z])=>f(x+u,y,z));
    k.pipe(path,.104,m.frame);
    for(const y of [1.444,5.742,9.061,12.184,14.51])
      box(f,x+(y<3.5 ? 0 : .328),y,y<3.5 ? .083 : .217,.167,.053,y<3.5 ? .151 : .252,m.graphite);
  }

  for (const [i,wall] of (['east','south','west','north'] as const).entries()) {
    const a=plan[i], b=plan[(i+1)%4], f=front(a,b), w=length(a,b);
    windows.basement(f,w,wall);
    windows.wallWindows(f,w,wall);
    if(wall==='east') continue;
    for(const s of both){
      box(f,s*(w/2-.478),9.687,.037,.961,10.946,.246,m.stone);
      if (wall==='west')continue;
      box(f,s*2.337,9.672,.124,.669,11.003,.363,m.stone);
      box(f,s*2.337,4.612,.147,.844,.691,.39,m.stone);
      box(f,s*2.337,10.386,.18,.775,.172,.429,m.stone);
      box(f,s*2.337,10.517,.19,.836,.094,.483,m.trim);
      cornice(f,s*2.337,14.839,-.016,.941,.274,.453,m.trim);
      downspout(f,s*w*.333-.31);
      for(const u of [2.33,w/2-.712]){
        box(f,s*u,4.419,.318,.162,.257,.143,m.block);
        box(f,s*u,4.549,.328,.132,.03,.131,m.glow);
      }
    }
    if(wall==='north'){
      doors.north(f);
      turned(f,3.952,.279,[[.144,-.06],[.144,.105],[.094,.128],[.094,.891],[.143,.942],
        [.138,1.028],[.078,1.073],[.021,1.083]],m.graphite,10);
      for(const s of both)g.beam(f(3.952,.921,.279),f(3.952+s*.273,.991,.304),.117,m.bronze,.117,true);
    }
    if(wall==='west')downspout(f,1.09-w/2);
  }

  function pilaster(x: number) {
    const f=offset(street,x);
    box(f,0,9.837,.054,1.146,9.687,.473,m.stone);
    // Close-fitting joints rather than brickwork on the large monoliths.
    for(let n=0;n<9;n++)flat(f,0,5.421+n*1.056,.292,1.143,.012,m.inset);
    box(f,0,4.638,.083,1.354,.733,.591,m.stone);
    box(f,0,5.014,.117,1.291,.143,.528,m.trim);
    box(f,0,5.139,.104,1.212,.091,.475,m.trim);
    box(f,0,14.811,.151,1.312,.333,.473,m.stone);
    cornice(f,0,14.961,.01,1.56,.243,.552,m.trim);
    sculpture.pendant(offset(f,0,14.682,.289));
    sculpture.mask(offset(f,0,16.223,.263));
  }
  function ionic(x: number) {
    const profile:Plan=[[.627,4.726],[.631,4.804],[.583,4.876],[.545,4.91],
      [.528,4.964],[.494,4.995],[.497,5.086]];
    for(const y of [6.99,8.904,10.818,12.732]){
      const r=.503-(y-5)*.0048;
      profile.push([r,y-.027],[r-.008,y-.004],[r,y+.013]);
    }
    profile.push([.441,14.531],[.472,14.56],[.475,14.633],[.443,14.665],
      [.462,14.726],[.508,14.753],[.537,14.87],[.62,14.957]);
    turned(street,x,.244,profile,m.shaft,24);
    sculpture.capital(offset(street,x,14.917,.244),.445);
    box(street,x,15.018,.271,1.543,.131,1.276,m.trim);
  }
  function railings(s:number) {
    const f=offset(street,5.897*s,0,.79);
    for(const y of [.489,.711,1.091])box(f,0,y,0,4.518,.041,.058,m.iron);
    for(const i of steps(25)) {
      const x=(i-12)*.1837;
      const y=1.21+.097*Math.cos(x*4.189);
      box(f,x,y/2,0,.021,y,.026,m.iron);
      if(i%2===0)box(f,x,.719,.003,.049,.093,.059,m.graphite);
    }
    for(const x of [-1.49,0,1.49]) {
      const path:Plan=steps(11).map(i=>[x+(i-5)*.148,1.21+.096*Math.cos((i-5)*.62)]);
      rib(f,path,.008,.033,m.iron,.023);
      for(const a of both)sculpture.scroll(f,x+a*.573,1.22,.019,.103,a,m.iron);
      sculpture.leaf(f,[x,.921],[x+.142,1.074],.074,.023,m.graphite);
      sculpture.leaf(f,[x,.921],[x-.142,1.074],.074,.023,m.graphite);
    }
  }

  for(const s of both) {
    pilaster(s*8.854);
    pilaster(s*(length(ne,se)/2-.606));
    ionic(s*2.816);
    railings(s);
    for (const x of [4.117,8.464,16.665]) {
      box(street,x*s,4.439,.261,.219,.184,.216,m.block);
      box(street,x*s,4.55,.286,.184,.036,.126,m.glow);
    }
    for (const x of [2.479,8.412,16.753]) {
      box(street,x*s,18.276,.446,.211,.173,.21,m.frame);
      box(street,x*s,18.36,.446,.161,.024,.161,m.glow);
    }
  }
  // Projecting central entablature, soffit and gilded lettering.
  box(street,0,15.201,.221,17.598,.233,1.224,m.trim);
  box(street,0,15.387,.256,17.491,.154,1.232,m.stone);
  box(street,0,15.541,.246,17.273,.169,1.162,m.trim);
  box(street,0,16.184,.233,16.671,1.181,.341,m.trim);
  for(const i of steps(9))flat(street,(i-4)*1.958,16.168,.405,.017,1.145,m.inset);
  doors.dedication(street);
  // The historic-building tablet is left of the main entrance, between
  // the two segmental windows. Its small explanatory lines are unresolved.
  const plaque=offset(street,-10.003);
  box(plaque,0,1.956,.047,.532,.468,.064,m.stone);
  flat(plaque,0,1.956,.083,.493,.419,m.relief);
  doors.cast(plaque,signs.bundHistoricBuilding.slice(3),2.091,.088,.317,.039,.007,m.frame);
  for(const j of steps(5))flat(plaque,0,2.032-.035*j,.088,j===0 ? .274 : .432,.011,m.inset);
  doors.main(street);
  const mast=bankRoof(k,plan,street);
  bundFlag(g,finish,mast,7.508,2.88);
  return group();
}
