import { between, length, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import { deckOrigin, deckTop, halfDeck, position, restReach, rests, rim } from './space-shanghai-banks31-jiangnan-deck-kit';
import { expoBay, expoBays, expoPoint, expoStairs, type ExpoStair } from './space-shanghai-banks31-jiangnan-deck-plan';
import { covered } from './space-shanghai-banks31-jiangnan-deck-roof';
import { stairEdges } from './space-shanghai-banks31-jiangnan-deck-stairs';
import { signs, yard } from './space-shanghai-banks31-jiangnan-kit';

// Low seats, green litter bins and light-coloured folded rail frames.
// https://www.expo-museum.org/images/thumbnailimg/month_2312/202312070351146985.jpg
function hardware(k:ReturnType<typeof yard>) {
  const {paint}=k;
  const timber=paint('Oiled slats',0x946748,.153,.597,.075,'timber');
  const iron=paint('Cast iron',0x494948,.387,.538,.079);
  const bronze=paint('Bronze inserts',0xab8e61,.584,.458,.089);
  const zinc=paint('Zinc strips',0xa8a59b,.559,.448,.124);
  const pale=paint('Enamel tube',0xe1dfca,.331,.574,.167);
  const green=paint('Green enamel',0x488463,.306,.576,.138);
  const inset=paint('Expansion joint',0x827c71,.156,.813,.058);
  const light=paint('Footlight',0xffe3aa,.164,.438,1.339);
  return {...k,timber,iron,bronze,zinc,pale,green,inset,light};
}
type RailKit=ReturnType<typeof hardware>;

function rest(k:RailKit,i:number,s:number) {
  const {iron,timber,bronze,zinc,green,light,box}=k;
  const at=(i+.5)*expoBay;
  const f:Face=(u,h,v=0)=>position(rim(at+s*u,s*(halfDeck+restReach-.493+v)),deckTop+h);
  function bench(x:number) {
    for(let j=0;j<5;j++)box(timber,x,.438,(j-2)*.092,1.849,.079,.081,f);
    for(const sign of signs) {
      const u=x+sign*.681;
      box(iron,u,.061,0,.169,.122,.457,f);
      box(iron,u,.363,0,.131,.084,.482,f);
      for(const d of signs) {
        box(zinc,u,.211,d*.142,.113,.364,.062,f);
        box(bronze,u,.479,d*.184,.044,.012,.044,f);
      }
      const a=x+sign*.832;
      iron.chain([f(a,.369,.157),f(a,.654,.157),f(a,.695,.116),
        f(a,.695,-.122),f(a,.651,-.162),f(a,.409,-.162)],.053,6);
    }
    box(iron,x,.191,0,1.437,.069,.123,f);
    box(light,x,.378,-.078,1.082,.042,.043,f);
  }
  bench(-1.271);
  if(i%3===0)bench(1.271);
  else {
    box(iron,1.147,.097,0,1.14,.194,.424,f);
    for(const t of signs) {
      const u=1.147+t*.263;
      box(t<0?green:zinc,u,.521,0,.497,.821,.391,f);
      box(iron,u,.887,-.213,.362,.103,.061,f);
      box(k.pale,u,.989,-.256,.455,.06,.162,f);
      box(zinc,u+.16,.673,-.199,.059,.059,.051,f);
    }
    box(iron,1.147,1.058,0,1.146,.084,.471,f);
  }
}

// Transverse expansion strips follow the chord of each bay. Segments
// touching a stair inherit its exact gate, keeping an unobstructed lip.
function surface(k:RailKit,i:number) {
  const at=i*expoBay;
  const p=(u:number,d:number,h:number)=>position(rim(at+u,d),deckTop+h);
  function line(m:Members,u:number,w:number,l:number,r:number,h=.007) {
    m.quad(p(u,l,h),p(u,r,h),p(u+w,r,h),p(u+w,l,h),0,0,r-l,w);
  }
  if(i>0) {
    line(k.iron,0,.043,-5.722,5.722,.011);
    line(k.zinc,.043,.033,-11.604,11.604,.013);
  }
  for(let n=1;n<4;n++)line(k.inset,n*expoBay/4,.017,-5.464,5.464);
  for(const s of signs) {
    const low=s>0?5.459:-5.594;
    const drain=s>0?11.101:-11.329;
    k.bronze.quad(p(0,low,.008),p(0,low+.066,.008),p(expoBay,low+.066,.008),p(expoBay,low,.008));
    if(expoStairs.some(stair=>stair.side===s&&Math.abs(at+expoBay/2-stair.at)<=7))continue;
    k.inset.quad(p(0,drain,.008),p(0,drain+.228,.008),p(expoBay,drain+.228,.008),p(expoBay,drain,.008));
    if(i%2===0) {
      line(k.iron,.957,.689,drain,drain+.228,.017);
      for(let n=0;n<9;n++)line(k.zinc,.983+n*.073,.029,drain+.02,drain+.208,.025);
    }
    const mast=(u:number,y:number,d:number)=>position(expoPoint(at+u,s*d),deckTop+y);
    if(!covered(i,s))continue;
    const centre=expoBay/2;
    k.iron.strut(mast(centre,.027,11.765),mast(centre,.334,11.765),.319,6);
    k.zinc.strut(mast(centre,.322,11.765),mast(centre,.384,11.765),.387,6);
    // Bottom tie and tension rod across the outside face of each cone.
    const top=mast(centre,4.546,11.765),heel=mast(centre,3.01,12.938);
    k.pale.strut(mast(centre,2.921,11.762),mast(centre,3.186,11.762),.262,6);
    k.zinc.strut(mast(centre,4.476,11.765),mast(centre,4.661,11.765),.281,6);
    for(const t of signs) {
      const foot=mast(centre+t*2.93,-.072,11.933);
      k.pale.strut(foot,heel,.082);
      k.pale.strut(top,mast(centre+t*2.906,3.691,11.497),.049);
    }
  }
}

function landing(k:RailKit,stair:ExpoStair) {
  const edge=stairEdges(stair),w=stair.width/2;
  const {points,elevations}=stair;
  for(let i=1;i<=5;i++) {
    const run=length(points[i-1],points[i]),lo=elevations[i-1]+.65,rise=elevations[i]-elevations[i-1];
    const p=(u:number,d:number,y:number)=>position(between(edge(i-1,d),edge(i,d),u/run),y);
    if(rise>0) {
      const n=Math.ceil(stair.width/2.041);
      for(let j=0;j<12;j++) {
        const u=run*j/12,t=run*(j+1)/12;
        const top=lo+rise*(j+1)/12,base=lo+rise*j/12;
        for(let l=1;l<n;l++) {
          const d=stair.width*(l/n-.5),a=d-.007,b=d+.007;
          k.inset.quad(p(u+.117,a,top+.006),p(u+.117,b,top+.006),p(t,b,top+.006),p(t,a,top+.006));
          k.iron.quad(p(u-.004,a,base+.022),p(u-.004,b,base+.022),
            p(u-.004,b,top-.071),p(u-.004,a,top-.071));
        }
      }
    } else {
      // Slotted drainage covers, flush with the landing. Keep the
      // intermediate space clear of free-standing poles or furniture.
      for(const t of signs) {
        const u=run/2+t*(run/2-.214);
        k.bronze.quad(p(u-.068,-w+.182,lo+.01),p(u-.068,w-.182,lo+.01),
          p(u+.068,w-.182,lo+.01),p(u+.068,-w+.182,lo+.01));
        const n=Math.floor(stair.width/.108);
        for(let j=2;j<n-1;j++) {
          const d=stair.width*(j/n-.5);
          k.iron.quad(p(u-.049,d-.019,lo+.017),p(u-.049,d+.019,lo+.017),
            p(u+.049,d+.019,lo+.017),p(u+.049,d-.019,lo+.017));
        }
      }
    }
    for(const s of signs) {
      const d=s*(w-.084),n=Math.ceil(run/1.59);
      for(let j=0;j<n;j++) {
        const u=run*j/n,y=lo+rise*j/n;
        k.zinc.strut(p(u,d,y+.231),p(u,d,y+.298),.14,6);
        if(j>0)k.iron.strut(p(u,d,y+.875),p(u,d-.179*s,y+.949),.049);
        k.iron.strut(p(u,d,y-.231),p(u,d+.138*s,y-.231),.117,6);
        if (rise>0 && j>0) {
          // Recess the small footlights below the inner handrail. The
          // short metal hood screens the lens from an eye looking down
          // the steps. All projections stay inside the handrail line.
          const face:Face=(a,h,b=0)=>p(u-s*a,d-s*b,y+h);
          k.box(k.iron,0,.391,.049,.243,.186,.111,face);
          k.box(k.light,0,.371,.103,.173,.069,.023,face);
          k.box(k.pale,0,.477,.084,.258,.041,.148,face);
          k.box(k.zinc,0,.427,.124,.223,.037,.099,face);
        }
      }
    }
  }
}

export const expoFittings:ShanghaiSite={
  key:'jiangnanExpoFittings',ways:[],requires:[441878350,441878356,1459898017],
  build(lots,material) {
    const k=hardware(yard('Jiangnan Expo Walk Fittings',deckOrigin,lots,material));
    const {build}=k.axes([0,0],[1,0]);
    for(const [i,s] of rests)rest(k,i,s);
    for(let i=0;i<expoBays;i++)surface(k,i);
    for(const stair of expoStairs)landing(k,stair);
    return build();
  },
};
