import { between, length, localFace, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { signs, yard, type Yard } from './space-shanghai-banks31-jiangnan-kit';

// Shanghai Museum, p.92, 2007 and 2010. The deep two-storey veranda
// faces the former yard, with a solid gable at each end. Keep the
// photographed outline, not the neighbouring white site offices.
// https://www.shanghaimuseum.net/mu/asset1/20150521/1e031b1d-8f28-4191-8b77-472692ebaf2d.pdf#page=92
// https://xz.ghzyj.sh.gov.cn/xg/wu_1hv3ncvtv5v5knicf819j2ep67.pdf#page=3
const eaves=8.779, ridge=12.287, gallery=4.532, sill=.276;
function fittings(k: Yard, w:number, d:number) {
  const {box,paint,foundation}=k;
  const plaster=paint('Lime plaster',0xe1d9c4,.039,.815,.156);
  const panels=paint('Whitewashed panels',0xccc2a8,.031,.801,.137);
  const plinth=paint('Flagstone steps',0x78766a,.045,.78,.091,'promenade');
  const timber=paint('Teak veranda',0x513c30,.112,.653,.083,'timber');
  const ebon=paint('Dark lintels',0x332925,.132,.677,.051);
  const glass=paint('Sash glass',0x314043,.211,.272,.076,'glass');
  const bronze=paint('Downpipes',0x5d5851,.47,.49,.063);
  const tile=paint('Red clay pantiles',0x914534,.064,.77,.129,'tile');
  const lip=paint('Clay caps',0x6c382e,.067,.75,.088);
  const porcelain=paint('Porcelain lamps',0xeccfa4,.074,.58,1.824);
  const x=w/2, z=d/2, front=z-2.264;
  foundation(plinth,0,sill-.091,0,w+.046,d+.094);
  box(plinth,0,sill-.068,0,w+.192,.136,d+.235);
  box(plaster,0,(eaves+sill)/2,-1.132,w,eaves-sill,d-2.264);
  box(plinth,0,sill+.223,-1.132,w+.106,.412,d-2.169);
  box(panels,0,gallery-.102,-1.132,w+.077,.207,d-2.126);
  box(ebon,0,gallery-.234,-1.132,w+.084,.091,d-2.118);
  // Timber floor of the upper walkway and the shadow beneath the fascia.
  box(timber,0,gallery-.129,z-1.071,w-.36,.268,2.381);
  box(ebon,0,gallery-.253,z+.114,w-.37,.173,.094);
  box(panels,0,gallery-.191,z-1.049,w-.41,.158,1.844);
  box(timber,0,eaves-.141,0,w+.087,.266,d+.617);

  for(const side of signs) {
    const v=z+.37;
    const slope=(ridge-eaves)/v;
    const pitch:Face=(u,y,t=0)=>[u,y-slope*Math.abs(t),t];
    box(tile,0,ridge,side*v/2,w+.171,.214,v,pitch);
    box(lip,0,eaves-.073,side*v,w+.205,.193,.115);
    box(bronze,0,eaves-.174,side*(v+.085),w+.161,.129,.142);
    for(let j=1;j<16;j++) box(lip,0,ridge+.108,side*v*j/16,w-.242,.046,.098,pitch);
    // The gable continues above the tile edges. Its front part spans
    // the two ends of the walkway, leaving daylight at both levels.
    const u=side*(x-.194);
    box(plaster,u,eaves/2,z-.113,.383,eaves,.314);
    for(const base of [gallery,eaves])
      box(plaster,u,base-.534,z-1.142,.386,1.071,2.36);
    for(const t of signs) {
      box(plaster,u,ridge+.032,t*(z+.209)/2,.386,.483,z+.209,pitch);
      box(panels,u,ridge+.292,t*(z+.214)/2,.434,.075,z+.214,pitch);
    }
    const g=localFace(u,0,side<0 ? -Math.PI/2 : Math.PI/2);
    for(const s of signs) {
      const a=z+.006,b=.197*s;
      const p=g(-s*a,eaves-.134,b), q=g(s*a,eaves-.134,b), r=g(0,ridge-.014,b);
      plaster.triangle(p,q,r);
    }
    box(panels,u,gallery-.111,0,.481,.247,d+.07);
    box(ebon,u,gallery-.243,0,.498,.092,d+.081);
    box(bronze,side*(x-.695),eaves/2,z+.384,.121,eaves-.145,.129);
    for(const y of [sill+.15,gallery-.15,eaves-.362])
      box(bronze,side*(x-.695),y,z+.213,.183,.096,.537);
  }
  box(lip,0,ridge+.079,0,w+.259,.203,.277);
  box(tile,0,ridge+.157,0,w+.323,.148,.173);

  // Tall sashes sit above a low timber panel. A narrow fanlight is
  // separated from the lower panes by a continuous horizontal transom.
  function sash(f:Face,u:number,y:number,b:number,door:boolean) {
    const h=door ? 3.257 : 2.432;
    const lo=3.257-h;
    box(ebon,u,y+lo+h/2,.026,b+.213,h+.145,.183,f);
    box(glass,u,y+lo+h/2,.121,b,h,.037,f);
    box(timber,u,y+2.649,.153,b+.089,.105,.089,f);
    const n=door ? 2 : 4;
    for(let i=1;i<n;i++) box(timber,u+b*(i/n-.5),y+lo+h/2,.147,.066,h,.074,f);
    for(const side of signs) {
      box(panels,u+side*(b/2+.133),y+lo+h/2,.032,.124,h+.265,.147,f);
      box(timber,u+side*(b/2+.019),y+lo+h/2,.152,.078,h+.027,.104,f);
    }
    box(panels,u,y+3.411,.054,b+.429,.141,.175,f);
    if(door) {
      for(const side of signs) {
        const m=u+side*b/4;
        box(timber,m,y+.527,.166,b/2-.033,1.038,.098,f);
        box(ebon,m,y+.523,.219,b/2-.183,.784,.039,f);
        box(bronze,u+side*.127,y+1.206,.226,.051,.312,.083,f);
      }
    } else {
      box(panels,u,y+.369,.027,b+.087,.813,.118,f);
      box(plaster,u,y+.723,.101,b+.319,.157,.157,f);
      box(timber,u,y+1.78,.141,b,.052,.068,f);
    }
  }
  return {box,plaster,timber,porcelain,ebon,panels,plinth,sash,front,z};
}

function veranda(k: ReturnType<typeof fittings>,w:number) {
  const {box,plaster,timber,porcelain,ebon,panels,plinth,sash,front,z}=k;
  const wall=localFace(0,front,0);
  const road=localFace(0,-z,Math.PI);
  const n=12, span=(w-1.976)/n;
  const inner=z-.273, bay=(i:number)=>span*(i-n/2);
  for(let i=0;i<=n;i++) {
    const u=bay(i);
    box(timber,u,(eaves+sill)/2,inner,.152,eaves-sill,.164);
    box(ebon,u,sill+.151,inner,.245,.338,.248);
    for(const h of [gallery,eaves]) {
      box(ebon,u,h-.351,inner,.26,.24,.235);
      box(timber,u,h-.417,z-1.228,.152,.147,2.447);
      for(const side of signs) {
        if((i===0&&side<0)||(i===n&&side>0)) continue;
        timber.strut([u,h-.816,inner],[u+.533*side,h-.387,inner],.073,5);
      }
    }
  }
  for(let j=0;j<n;j++) {
    const u=bay(j+.5);
    const entry=j===2||j===5||j===9;
    for(const y of [sill,gallery]) {
      sash(wall,u,y,entry ? 1.718 : 2.25,entry);
      sash(road,u,y,2.068,false);
      if(!entry||y===gallery) {
        for(const h of [.145,1.014]) box(timber,u,y+h,inner,span-.064,.093,.112);
        for(let t=1;t<16;t++) box(timber,u+(span-.18)*(t/16-.5),y+.578,inner,.037,.841,.045);
      }
      if(j%3===1) {
        box(ebon,u,y+3.947,z-1.173,.338,.088,.31);
        box(porcelain,u,y+3.878,z-1.173,.262,.097,.263);
      }
    }
    // Small rectangular fret beneath the gutter, on the public side.
    box(timber,u,eaves-.504,inner,span-.137,.063,.106);
    for(let j=1;j<10;j++) box(timber,u+(j/10-.5)*span,eaves-.36,inner,.052,.27,.065);
    if(entry) {
      box(plinth,u,.029,z+.363,2.913,.209,.611);
      box(plaster,u,.172,z+.219,2.733,.148,.419);
    }
    box(panels,u,eaves-.392,-z-.066,span-.21,.222,.135);
  }
  for(const s of signs) {
    const u=s*(w/2-.198);
    for(const h of [.145,1.014]) box(timber,u,gallery+h,z-1.126,.102,.091,1.954);
    for(let t=0;t<=9;t++) box(timber,u,gallery+.567,z-1.964+.178*t,.047,.854,.047);
  }
}

export const translationHall: ShanghaiSite={
  key:'jiangnanTranslationHall',ways:[307448821],requires:[307448822],
  build(lots,material) {
    const k=yard('Jiangnan Translation Bureau',[-1151.375,6136],lots,material);
    const [a,b,c,d]=k.outline(307448821);
    const start=between(b,c,.5),end=between(a,d,.5);
    const centre:Point=between(start,end,.5);
    const {build}=k.axes(centre,end);
    const width=length(start,end);
    veranda(fittings(k,width,(length(a,d)+length(b,c))/2),width);
    return build();
  },
};
