import { front, length, localFace, planPoint, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { broadleaf } from './space-shanghai-banks31-jiangnan-foliage';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { springAngle, springEdge, springOrigin, springPath, springRows,
  springRun, springWall } from './space-shanghai-banks31-jiangnan-spring-plan';

// The flood wall is a continuous low parapet, with light stone coping
// and street lights at roughly 27 m intervals. The runner and pedestrian
// strips bend apart at the entrance facing the children's theatre.
// https://www.shanghai.gov.cn/cmsres/82/82efd945a2144f2fbdc9905302d73acd/489fc4924a9abec6c313900ae3c00af3.jpg
function esplanade(k: Landscape) {
  const {pad,strip,granite,paving,track,steel,light,box} = k;
  pad(granite,[[-90.31,-32.624],[-78.947,-44.58],[-59.491,-48.013],[-36.748,-50.45],
    [-26.07,-51.45],[76.3,-62.69],[186.09,-73.6],[193.727,-73.831],[200.29,0],[0,0],[-90.31,-8.11]],-.061);
  strip(paving,springWall,4.12,-.035,2.155);
  strip(paving,springRun,8.061,-.05);
  strip(track,springRun,3.527,-.021,.586);
  strip(granite,springRun,.113,-.009,2.182);
  strip(paving,springPath.slice(1),5.785,-.038);
  for (let j=1; j<springWall.length; j++) {
    const a=springWall[j-1], b=springWall[j];
    const f=front(a,b), w=length(a,b);
    box(granite,0,-.436,.298,w+.014,1.891,.732,f);
    box(paving,0,.782,.265,w+.047,.729,.693,f);
    box(granite,0,1.159,.271,w+.063,.105,.761,f);
    box(steel,0,1.21,.287,w+.033,.045,.661,f);
    const n = Math.round(w/4.423);
    for (let i=0; i<n; i++) {
      const u=w*((i+.5)/n-.5);
      box(granite,u,.765,.621,.054,.663,.033,f);
      strip(granite,[planPoint(f,u,.682),planPoint(f,u,4.084)],.048,-.018);
      if (i%4===2) {
        box(steel,u,.633,.647,.383,.271,.088,f);
        box(light,u,.597,.702,.309,.05,.047,f);
      }
    }
  }
  // Offset the fittings into the promenade, away from the running lane.
  for (const x of [-74.42,-48.36,-22.11,5.24,32.03,59.53,86.67,113.81,140.95,168.09,195.23]) {
    const z = Math.min(0,x*.0898)-1.214;
    k.post(steel,x,z,-.098,.433,.218,.199,8);
    k.post(paving,x,z,.39,7.746,.118,.068,8);
    steel.strut([x,7.568,z],[x,7.982,z-1.28],.083,6);
    steel.strut([x,7.081,z],[x,7.841,z-.846],.064,5);
    box(steel,x,7.966,z-1.576,.379,.131,.738);
    box(light,x,7.892,z-1.599,.295,.071,.572);
  }
}

function bench(k: Landscape, x: number, z: number, direction: number) {
  const {box,bark,steel,granite,light} = k;
  const f = localFace(x,z,direction);
  for (const s of signs) {
    box(granite,s*1.192,.127,0,.245,.342,.583,f);
    box(steel,s*1.192,.364,-.014,.116,.184,.664,f);
    steel.strut(f(s*1.192,.329,-.211),f(s*1.192,1.086,-.369),.077);
  }
  for (let j=0; j<4; j++) {
    box(bark,0,.456,j*.143-.215,2.81,.084,.127,f);
    box(bark,0,.633+j*.116,-.234-j*.027,2.79,.102,.082,f);
  }
  const [u,,v]=f(1.838,0,-.184);
  k.post(steel,u,v,-.063,.813,.061,.061,6);
  k.post(light,u,v,.813,.864,.059,.059,6);
  k.post(steel,u,v,.863,.899,.066,.066,6);
}

function trees(k: Landscape) {
  const {alley,tree,fill,shrubs,lawn} = k;
  fill(lawn,[[-89.91,-28.811],[-71.44,-31.018],[-53.592,-34.32],[-31.98,-30.496],[-26.668,-29.331],
    [-10.332,-21.76],[14.147,-9.477],[27.426,-5.807],[-5.51,-6.026],[-89.91,-13.156]],.018);
  alley([-86.962,-19.777],[-7.29,-12.67],11,7.274,1.36);
  shrubs([-85.477,-25.74],[-19.348,-22.446],3.158);
  const bank: Plan = [[-17.453,-37.471],[-2.422,-29.812],[12.864,-20.243],[28.689,-13.617],
    [55.532,-11.489],[106.342,-11.383],[134.346,-24.225],[149.118,-35.562],[165.733,-54.76]];
  const edge: Plan = springRows.map(({x})=>[x,springEdge(x)+3.548]);
  fill(lawn,[[-17.66,-49.092],[-3.735,-48.382],...edge,[158.165,-59.453],[161.727,-65.329],
    [171.285,-67.095],[167.872,-57.887],...bank.slice().reverse()],.021);
  for (let j=1; j<bank.length; j++) {
    const a=bank[j-1], b=bank[j];
    const n=Math.max(1,Math.round(length(a,b)/6.557));
    alley([a[0],a[1]-2.451],[b[0],b[1]-2.451],n,7.174,.956);
  }
  for (const [i,{x,front}] of springRows.entries()) {
    if (i%3!==1) tree([x,front+5.56],7.768);
    else bench(k,x,front+1.487,Math.PI);
  }

  // The path from Miaojiang Road cuts through the evergreen wedge
  // between the cherry grove and the timber landing at the pier.
  fill(lawn,[[133.355,-11.256],[144.313,-16.958],[153.945,-23.525],[165.021,-33.638],
    [177.457,-49.399],[186.738,-66.156],[193.207,-67.282],[194.883,-10.986]],.024);
  for (let j=0; j<3; j++) alley([147.12+j*17.648,-14.69-j*18.615],
    [192.34,-14.614-j*18.444],7-2*j,7.813,1.34);
  alley([171.034,-33.369],[185.437,-56.012],4,7.91,1.116);
  shrubs([148.51,-14.71],[190.415,-14.743]);
  for (const x of [33.23,64.58,99.231,151.447,182.822]) bench(k,x,-11.077,0);
  for (let i=0; i<27; i++) {
    const x=-15.64+i*7.205;
    tree([x,-49.26-.107*x],6.141);
  }
}

// The last week of March is the overlap between the cherry blossom
// and tulip seasons. Use the packed canopy atlas with a rose tint,
// retaining the dark evergreen windbreak along the promenade.
function orchard(k: Landscape) {
  const blossom = k.paint('Cherry blossom',0xd282f9,.018,.887,.023);
  const bud = k.paint('Cherry buds',0xbe6fea,.028,.857,.019);
  let seed=4191259;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for (const {x,back,span} of springRows) {
    const n=Math.max(1,Math.round(span/5.871));
    for (let i=0; i<n; i++) for (const s of signs) {
      const u=x+s*(2.152+.277*(random()-.5));
      const v=back+span*((i+.5)/n)+.448*(random()-.5);
      const h=5.257+1.47*random();
      if (!k.clear([u,v],2.515)) continue;
      broadleaf(k.g,k.bark,(random()<.43 ? bud : blossom).material,
        [u,.043,v],h,1.923+.29*random(),true);
    }
  }
}

export const springGarden: ShanghaiSite = {
  key:'jiangnanSpringGarden', ways:[], requires:[441870147,793731902],
  build(lots,material,_font,roads) {
    const k=landscape('Jiangnan Piano Garden',springOrigin,springAngle,lots,material,roads,true);
    esplanade(k);
    trees(k);
    orchard(k);
    return k.build();
  },
};
