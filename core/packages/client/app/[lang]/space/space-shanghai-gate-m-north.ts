import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, sides, wordmark, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { makeMediaPort, type MediaPortKit } from './space-shanghai-media-port-kit';
import { displayBays } from './space-shanghai-media-port-retail';
import { plantMaterial } from './space-shanghai-planting';
import { factoryGrade as grade, millNorth } from './space-shanghai-gate-m-plan';
import { northGallery as gallery, northPlan, northRect, northShops, northUpper } from './space-shanghai-gate-m-north-plan';
import { publicSpace } from './space-shanghai-gate-m-north-street';
import type { Finish } from './space-xuhui-finishes';

// MVRDV's masterplan and the alignment of the old shed to the south:
// https://www.mvrdv.com/projects/847/gate-m-west-bund-dream-center
// https://www.gooood.cn/gate-m-west-bund-dream-center-by-mvrdv.htm
// Blocks 5 and 6 use Atelier Deshaus's built plans, axonometric and
// Fangfang Tian's street photos. Heights, bay depths and plant are estimates.
// https://www.gooood.cn/gate-m-dream-center-west-bund-northern-area-by-atelier-deshaus.htm
const terrace = 11.121;
function palette(k: MediaPortKit) {
  const { batch, finish } = k;
  // Keep the stone, hollow concrete and expanded metal compatible with the
  // existing blocks across the water garden, including the Blender importer.
  function sheet(name: string, shader: Finish, color: number, metal: number, rough: number, light: number) {
    const material = finish(name,color,metal,rough,light);
    material.userData.spaceShaderKey = 'xuhui-' + shader + '-v1';
    return batch(material);
  }
  return {
    jade: sheet('Green marble','gate',0x476964,.113,.355,.057),
    rose: sheet('Travertine','gate',0xb66a53,.06,.574,.074),
    screen: sheet('Hollow block','gate',0xd4d1c7,.084,.65,.058),
    plaster: sheet('Lime render','concrete',0xd1cdc7,.025,.71,.052),
    mesh: sheet('Expanded aluminium','expanded',0xb6c2ca,.43,.389,.072),
    web: batch(finish('Galvanised subframe',0x818b92,.42,.50,.065)),
    teal: batch(finish('Recessed metal',0x305152,.41,.42,.067)),
    red: batch(finish('Scarlet lacquer',0xb01522,.13,.231,.17)),
    blue: batch(finish('Blue trim',0x2576bc,.17,.292,.132)),
    yellow: batch(finish('Ochre trim',0xf0b340,.136,.36,.183)),
    oak: batch(finish('Light oak',0xc19062,.072,.562,.169)),
    grass: batch(finish('Switchgrass',0x839653,.014,.86,.037),true),
    sedge: batch(finish('Fescue',0x526738,.015,.89,.043),true),
    leaf: batch(plantMaterial(finish('Street trees',0xc9d69b,.011,.82,.053))),
  };
}
export type NorthKit = MediaPortKit & { paint: ReturnType<typeof palette>; font: Font };

type Cladding = 'rose' | 'screen' | 'jade' | 'plaster' | 'mesh' | 'hull';
type Elevation = {
  finish: Cladding;
  // Width and offset of the opening as fractions of the actual wall.
  span?: number;
  centre?: number;
};
type Tier = {
  plan: Plan;
  walls: (Cladding | Elevation)[];
  top?: number;
  clear?: boolean;
  level?: 'third' | 'both';
};

// The 2024 upper volumes are detached, unlike the old continuous OSM mass.
// Read elevations from the north edge clockwise in the plan. The long south
// face of 6 turns its hollow block screen to the market and frames the river.
const tiers: Tier[] = [
  { plan: northUpper[0], walls: ['mesh','hull','mesh','plaster'], level:'both', top: 16.91 },
  { plan: northUpper[1], walls: ['hull','mesh','mesh','mesh'], level:'both', top: 18.72 },
  { plan: northUpper[2], walls: ['plaster','jade','hull','plaster'], clear: true },
  { plan: northPlan([[4.32,-23.01],[18.97,-23.01],[18.97,-9.31],[20.36,-9.31],
      [20.36,3.62],[6.08,3.62],[6.08,-4.44],[4.32,-4.44]]),
    walls: ['rose','rose','plaster','rose','plaster','hull','hull','hull'], level:'third', top: 18.53 },
  { plan: northUpper[3],
    walls: ['hull',{ finish:'hull', span:.865 },{ finish:'plaster', span:.52, centre:-.167 },'hull'],
    top: 13.17 },
  { plan: northUpper[4], walls: ['jade','jade','jade','plaster'], clear: true },
  { plan: northRect(27.27,2.62,44.63,11.39), walls: ['plaster','rose','plaster','jade'], level:'third', top: 17.67 },
  { plan: northUpper[5], walls: ['hull','screen','screen','screen'], clear: true },
  { plan: northRect(13.58,14.62,48.04,31.39), walls: ['plaster','screen',
      {finish:'screen', span:.55, centre:.151}, {finish:'screen', span:.72}], level:'third', top: 18.77 },
];

// Recesses have their own jambs and head. The flashings and subframes stay
// behind the front surface of the wall even on a very oblique view.
function windowBay(k: NorthKit, f: Face, a: number, b: number, low: number, high: number, seed: number) {
  const { m, strip, paint } = k;
  const n = Math.ceil((b-a)/1.65), du = (b-a)/n;
  const depth = -.253, h = high-low;
  strip(seed%3 ? m.arcade : m.shop,f,a,b,low,high,depth-.12,seed*1.49,10.299,n*1.49,5.136);
  strip(m.glass,f,a,b,low,high,depth);
  for (const end of [a,b]) paint.web.strut(f(end,low,-.176),f(end,high,-.176),.373);
  for (const y of [low,high]) m.base.strut(f(a,y,-.171),f(b,y,-.171),.406,4,.073);
  for (let j=0;j<=n;j++) {
    const x = a+du*j;
    m.dark.strut(f(x,low,depth+.018),f(x,high,depth+.018),.059);
    if (j === n) break;
    if ((j+seed)%5 === 1) {
      const y=low+h*.39;
      m.sill.strut(f(x,y,depth+.061),f(x+du,y,depth+.061),.096,4,.057);
      m.sill.strut(f(x+.069,y+.079,depth+.047),f(x+.069,high-.038,depth+.047),.039);
    }
    if ((j+seed)%4 === 2) {
      const t=low+h*.67;
      m.dark.strut(f(x+du/2,high,-.312),f(x+du/2,t,-.312),.019);
      m.chalk.strut(f(x+du/2,t,-.312),f(x+du/2,t-.152,-.312),.109,6);
    }
  }
}

function storey(k: NorthKit, tier: Tier, index: number) {
  const { m, paint, strip, slab } = k;
  const low = tier.level==='third' ? terrace : gallery;
  const top = tier.top ?? terrace;
  const middle = tier.level==='both' ? [low,terrace,top] : [low,top];
  // Behind the visible soffit, a recessed ceiling closes off all the
  // cantilevers. Leave the last metre open for the parapet and services.
  slab(m.base,tier.plan,low+.017,low+.123);
  sides(tier.plan,(p,q,i,w)=>{
    const f=front(p,q), r=w/2, declared=tier.walls[i];
    const face: Elevation = typeof declared==='string' ? {finish:declared} : declared;
    const material = face.finish==='hull' ? m.hull : paint[face.finish];
    const wire = material===paint.mesh;
    function wall(a: number,b: number,y0: number,y1: number) {
      if (b-a<.004 || y1-y0<.004) return;
      if (wire) strip(paint.web,f,a,b,y0,y1,-.092);
      strip(material,f,a,b,y0,y1,0,a+r,y0,b-a,y1-y0);
    }
    for (let j=0;j<middle.length-1;j++) {
      const base = middle[j], high = middle[j+1], y = base+.025;
      const seed = index*17+i*13+j;
      if (w<4.07) { wall(-r,r,y,high); continue; }
      const open = tier.clear && i!==3;
      const ratio = face.span ?? (open ? .945 : wire ? .743 : .512 + .067*(seed%4));
      const dx = w*(face.centre ?? (open ? 0 : (seed%3-1)*.081));
      const a = Math.max(-r+.299,dx-.5*w*ratio), b = Math.min(r-.299,dx+.5*w*ratio);
      const sill = base+(open ? .204 : wire ? 1.39 : .741+(seed%3)*.239);
      const lintel = Math.min(high-(open ? .39 : .741),sill+(open ? 4.55 : 2.89+(seed%4)*.206));
      wall(-r,r,y,sill);
      wall(-r,a,sill,lintel);
      wall(b,r,sill,lintel);
      wall(-r,r,lintel,high);
      windowBay(k,f,a,b,sill,lintel,seed);
      if (wire) {
        const count=Math.ceil(w/1.592), pitch=w/count;
        for (let n=0;n<count;n++) {
          const u=-r+n*pitch;
          m.sill.strut(f(u,y,.022),f(u,high,.022),.056);
          for (const h of [y+.147,sill-.044,lintel+.097]) {
            m.dark.strut(f(u,h,-.191),f(u,h,.026),.043);
          }
        }
        for(const h of [base+.056,sill,lintel]) m.sill.strut(f(-r,h,.034),f(r,h,.034),.071);
      }
      if (open) {
        m.reveal.strut(f(-r,high-.162,.047),f(r,high-.162,.047),.374,4,.317);
        m.light.strut(f(-r,high-.322,.119),f(r,high-.322,.119),.049);
      }
    }
  });
  if (tier.top) rooftop(k,tier.plan,top,index);
}

function rooftop(k: NorthKit, plan: Plan, top: number, index: number) {
  const { m, slab, paint, drum }=k;
  const y=top-.918;
  slab(m.base,plan,y-.151,y);
  sides(plan,(a,b,_,w)=>{
    const f=front(a,b);
    k.strip(paint.web,(u,h,t=0)=>f(-u,h,t),-w/2,w/2,y,top,-.173);
    m.sill.strut(f(-w/2,top,-.082),f(w/2,top,-.082),.271,4,.076);
  });
  // Orient plant relative to a long roof edge. Condenser fans face up,
  // with a common low plinth and zinc supply duct on the other side.
  let edge=0;
  const span=(i: number)=>length(plan[i],plan[(i+1)%plan.length]);
  for(let i=1;i<plan.length;i++) if(span(i)>span(edge))edge=i;
  const f=front(plan[edge],plan[(edge+1)%plan.length]);
  const count=Math.min(6,Math.floor(span(edge)/4.1)), w=count*1.1;
  const at=(x: number,z: number): Point=>{
    const [u,,v]=f(x,0,-z);
    return [u,v];
  };
  m.reveal.strut(f(-w,y+.131,-2.62),f(w,y+.131,-2.62),1.84,4,.267);
  m.sill.strut(f(-w,y+.437,-4.17),f(w,y+.437,-4.17),.67,4,.49);
  for(let j=0;j<count;j++){
    const x=(j+.5)*2.2-w;
    slab(m.vent,[at(x-.921,1.94),at(x+.921,1.94),at(x+.921,3.29),at(x-.921,3.29)],y+.254,y+1.021);
    m.sill.strut(f(x,y+.541,-3.289),f(x,y+.541,-4.07),.406,4,.346);
    for(const dx of [-.442,.442]){
      const p=at(x+dx,2.619);
      drum(m.reveal,p,y+1.009,y+1.091,.382,10);
      drum(m.sill,p,y+1.092,y+1.145,.089,6);
      for (let b=0;b<3;b++) {
        const a=b*Math.PI/3;
        const u=Math.cos(a)*.327,v=Math.sin(a)*.327;
        paint.web.strut([p[0]-u,y+1.107,p[1]-v],[p[0]+u,y+1.107,p[1]+v],.053,4,.019);
      }
    }
  }
  // The service headhouses sit back behind the parapet. Keep the narrow
  // return on the middle riverside volume clear of a second plant bank.
  if (index===6) return;
  const x=index%2 ? -span(edge)*.258 : span(edge)*.204;
  const d=index===1 || index===8 ? 11.416 : 7.004;
  const outline=(a: number,b: number)=>[at(x-a,d-b),at(x+a,d-b),at(x+a,d+b),at(x-a,d+b)];
  const h=index===4 ? 1.064 : 1.574;
  slab(m.vent,outline(2.468,1.39),y,y+h);
  slab(m.sill,outline(2.567,1.485),y+h,y+h+.113);
  m.base.strut(f(x,y+.287,-4.31),f(x,y+.287,-d),.789,4,.481);
  for (let j=0;j<7;j++) {
    const u=x-2.077+j*.692;
    paint.web.strut(f(u,y+h+.142,-d-1.381),f(u,y+h+.142,-d+1.381),.139,4,.073);
  }
  for(const sign of [-1,1]){
    const u=sign*(span(edge)*.5-1.228);
    const r=index===0 ? 7.434 : 6.02;
    paint.web.strut(f(u,y+.151,-1.158),f(u,y+.151,-r),.168,6);
    m.sill.strut(f(u,y+.151,-r),f(u,y+.884,-r),.223,6);
    m.base.strut(f(u,y+.884,-r),f(u,y+.956,-r),.367,7);
  }
}

function shops(k: NorthKit) {
  const {m,paint,strip,font}=k;
  const roof=gallery-1.106;
  northShops.forEach((plan,j)=>{
    sides(plan,(a,b,i,w)=>{
      const f=front(a,b), r=w/2;
      const featured=(j===1 && i===1) || (j===3 && i===1) || (j===5 && i===3);
      if (featured) {
        const title=j===1 ? 'uodycoco' : j===3 ? 'nice rice' : 'Tapa Tapa';
        const frame: Face=(x,y,d=0)=>f(x,y,d-.517);
        displayBays(k,frame,w-.167,grade,roof-grade,j+7,[font,title]);
      } else {
        const n=Math.ceil(w/1.658),du=w/n,seed=i+j*17;
        const finish=j<2 ? paint.oak : j===5 ? paint.teal : m.base;
        strip(m.shop,f,-r,r,grade,roof,-.308,seed,0,n,1);
        strip(finish,f,-r,r,roof-.573,roof,.016);
        strip(m.glass,f,-r,r,grade+.083,roof-.574);
        m.dark.strut(f(-r,grade+.072),f(r,grade+.072),.136);
        m.light.strut(f(-r,roof-.595,-.103),f(r,roof-.595,-.103),.037);
        for(let b=0;b<n;b++){
          const x=-r+b*du;
          finish.strut(f(x,grade,.016),f(x,roof,.016),.083);
          if(b%6===2) {
            m.dark.strut(f(x,grade+3.018),f(x+du,grade+3.018),.065);
            for(const q of [-1,1]){
              const u=x+du/2+.103*q;
              m.copper.strut(f(u,grade+.948,.123),f(u,grade+1.812,.123),.046);
              for(const h of [1.028,1.736]) m.copper.strut(f(u,grade+h),f(u,grade+h,.124),.037);
            }
          } else {
            m.timber.strut(f(x,grade+.344,-.163),f(x+du,grade+.344,-.163),.276,4,.617);
            if ((seed+b)%3===1) for (let row=0;row<3;row++) {
              const y=grade+.91+.377*row;
              m.copper.strut(f(x+.063,y,-.177),f(x+du-.063,y,-.177),.215,4,.036);
              for (let h=0;h<3;h++) {
                const u=x+du*(h+.63)/3;
                const color=[m.chalk,paint.yellow,paint.red,m.sill,paint.teal][(h+seed+row)%5];
                strip(color,f,u-.129,u+.129,y+.022,y+.118+.066*((row+h)%3),-.126);
              }
            }
          }
        }
      }
      // The closed shop perimeter already visits each corner once.
      m.base.strut(f(-r,grade),f(-r,roof),.203);
      if (j===1 && i===2) tagi(k,f,r);
      if (j===4 && i===5) {
        wordmark(k.g,f,font,'One Seventh',[0,roof-.261,.091],3.986,.385,m.chalk.material,{weight:0,depth:.046,curveSegments:2});
        paint.yellow.strut(f(-2.719,3.626,.06),f(2.719,3.626,.06),1.174,4,.118);
        for (const sign of [-1,1]) paint.yellow.strut(f(sign*2.683,grade,.483),f(sign*2.683,3.66,.483),.117);
      }
    });
  });
}

// The corner of No. 5, under the expanded metal veil. The scarlet roll
// canopy, blue posts and round apple are identifiable in the opening photos.
// https://www.sidd.com.cn/yanjie/1595.html
function tagi(k: NorthKit, f: Face, r: number) {
  const {paint,m,strip,font,g}=k;
  const x=r-3.374;
  strip(m.arcade,f,x-1.65,x+1.65,grade,3.717,.09,0,10.299,2.98,5.136);
  for(const sign of [-1,1]){
    const u=x+1.659*sign;
    paint.blue.strut(f(u,grade,.241),f(u,3.637,.241),.317,10);
    paint.red.strut(f(x+.104*sign,grade+.058,.174),f(x+.104*sign,3.144,.174),.053);
    m.copper.strut(f(x+.161*sign,1.069,.232),f(x+.161*sign,1.98,.232),.043);
  }
  paint.red.strut(f(x-1.886,3.685,.39),f(x+1.886,3.685,.39),1.155,20);
  wordmark(g,f,font,'Tagi.',[x,3.68,.96],1.722,.504,m.sign.material,{weight:0,depth:.049});
  wordmark(g,f,font,'5',[r-.128,6.601,.974],.792,1.133,m.reveal.material,{depth:.121,weight:0});
  const cx=x+1.693, cy=grade+.774, d=2.646;
  const skin=(i:number,j:number)=>{
    const a=i*Math.PI/9,b=(j/12-.5)*Math.PI;
    const radius=.831*Math.cos(b)*(1+.034*Math.cos(5*a)+.127*Math.sin(b));
    const y=cy+.861*Math.sin(b)-.172*Math.max(0,Math.sin(b))**11+.098*Math.max(0,-Math.sin(b))**9;
    return f(cx+radius*Math.cos(a),y,d+radius*Math.sin(a));
  };
  for(let i=0;i<18;i++) for(let j=0;j<12;j++) {
    const a=skin(i,j),b=skin(i,j+1),c=skin(i+1,j+1),d=skin(i+1,j);
    if(j<11)paint.red.triangle(a,b,c);
    if(j>0)paint.red.triangle(a,c,d);
  }
  paint.red.strut(f(cx,cy+.673,d),f(cx+.139,cy+.914,d-.025),.073,7);
  // Rounded opal corner, oak glazing beads and the low planters outside
  // the entrance. Use the same radius on both shopfronts at the reveal.
  const curve=(i:number,y:number)=>f(r-.42+.902*Math.sin(i*Math.PI/18),y,-.42+.902*Math.cos(i*Math.PI/18));
  for(let i=0;i<9;i++) {
    m.chalk.quad(curve(i,grade),curve(i+1,grade),curve(i+1,4.523),curve(i,4.523));
    for(const h of [.285,1.182,3.167,4.486]) paint.oak.strut(curve(i,h),curve(i+1,h),.084);
  }
  for(const centre of [x-4.209,x-8.184]) {
    const y=grade+.446;
    const corners: Plan = [[-1.277,1.993],[1.277,1.993],[1.277,2.669],[-1.277,2.669]].map(([u,v])=>{
      const [px,,pz]=f(centre+u,grade,v);
      return [px,pz];
    });
    k.slab(paint.oak,corners,grade,y);
    for(let i=0;i<47;i++) {
      const u=centre+Math.sin(i*1.613)*1.007;
      const v=2.319+.184*Math.cos(i*.685);
      const h=y+.646+.218*Math.sin(i*.883);
      const mat=i%3===0?paint.grass:paint.sedge;
      mat.triangle(f(u-.053,y,v),f(u+.053,y,v),f(u+.321*Math.cos(i),h,v+.145*Math.sin(i)));
    }
  }
}

export const gateNorth: ShanghaiSite = {
  key: 'westBundFactoryNorth',
  ways: millNorth,
  build(lots,material,font){
    const kit=makeMediaPort('Gate M northern galleries 5 and 6',lots,material);
    const k: NorthKit={...kit,font,paint:palette(kit)};
    shops(k);
    tiers.forEach((tier,i)=>storey(k,tier,i));
    publicSpace(k);
    for (const batch of Object.values(k.paint)) batch.flush();
    return k.complete();
  },
};
