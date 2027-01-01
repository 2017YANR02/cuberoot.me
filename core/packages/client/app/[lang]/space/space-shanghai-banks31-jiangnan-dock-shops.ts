import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { front, length, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import { display, entry, identity } from './space-shanghai-banks31-jiangnan-dock-retail';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { footing, signs, yard, type Yard } from './space-shanghai-banks31-jiangnan-kit';

// The quay shop and public convenience have distinct street entrances.
// Only the first carries a shop name in the survey. Their back rooms
// and equipment are estimates; no room is opened through a solid lot.
function service(k:Yard, way:number, eave:number, recessed:(points:Plan)=>Plan) {
  const {box,g,paint}=k;
  const raw=k.outline(way);
  const survey=k.axes(raw[0],raw[raw.length-1]);
  const points=survey.plan(way);
  const tile=paint('Light tile',0xb0ac9e,.103,.688,.076,'cladding');
  const lower=paint('Basalt base',0x686663,.146,.635,.058,'promenade');
  const cap=paint('Roof membrane',0x51545a,.096,.742,.071,'terrace');
  const white=paint('Porcelain',0xe4e2d8,.112,.476,.334);
  const silver=paint('Satin aluminium',0xafafaa,.543,.416,.129);
  const charcoal=paint('Graphite trim',0x393c42,.357,.495,.049);
  const glass=paint('Storefront',0x465c67,.496,.298,.043,'glass');
  const warm=paint('Warm strips',0xffe5b1,.172,.414,1.812);
  const shutter=paint('Ventilation louvres',0x767875,.481,.537,.103,'louvre');
  const walls=recessed(points);
  g.extrude({points:walls},footing,.272-footing,lower.material);
  g.extrude({points:walls},.269,eave-.269,tile.material);
  g.extrude({points},eave-.051,.136,cap.material);
  for(let i=0;i<points.length;i++) {
    const a=points[i],b=points[(i+1)%points.length];
    const side=front(b,a),width=length(a,b);
    box(charcoal,0,eave-.224,.151,width+.313,.194,.533,side);
    box(silver,0,eave+.163,-.084,width+.027,.457,.216,side);
    box(white,0,eave+.403,-.077,width+.065,.056,.247,side);
  }
  function panels(a:Point,b:Point,n:number) {
    const f=front(a,b),pitch=length(a,b)/n;
    for(let j=0;j<n;j++) {
      const u=(j-(n-1)/2)*pitch;
      box(lower,u,.201,.031,pitch-.046,.379,.092,f);
      box(silver,u-pitch/2,eave/2,.052,.055,eave-.536,.078,f);
      sheet(shutter,f,eave-1.487,eave-.476,u-pitch*.412,u+pitch*.412,.053);
      for(const y of [eave-1.488,eave-.465])box(charcoal,u,y,.063,pitch*.849,.067,.17,f);
      for(let m=0;m<5;m++)box(silver,u,eave-1.326+m*.169,.101,pitch*.832,.031,.066,f);
    }
  }
  // A narrow ventilation spine and paired low units behind a parapet.
  function plant(x:number,z:number,n:number) {
    box(lower,x,eave+.162,z,2.719,.286,2.129*n+.616);
    for(let j=0;j<n;j++) {
      const v=z+(j-(n-1)/2)*2.129;
      box(silver,x,eave+.863,v,1.696,1.213,1.787);
      k.post(charcoal,x,v,eave+1.467,eave+1.547,.598,.598,10);
      for(let u=-3;u<=3;u++) {
        const a=u*.158;
        box(lower,x+a,eave+1.557,v,.048,.027,2*Math.sqrt(.589**2-a**2));
      }
      for(const s of signs)box(shutter,x+.861*s,eave+.839,v,.051,.779,1.261);
    }
    for(const s of signs) {
      const u=x+s*1.182;
      box(silver,u,eave+.381,z,.084,.074,n*2.129+.4);
      box(silver,u,eave+.231,z+n*1.062,.089,.345,.091);
    }
  }
  return {...k,build:survey.build,tile,lower,cap,white,silver,charcoal,glass,warm,shutter,panels,plant,points};
}
type Service=ReturnType<typeof service>;

function shopfront(k:Service,f:Face,n:number,width:number,font:Font,
  green:Service['tile'],red:Service['tile'],outer:Service['tile']) {
  const {box,silver,glass,charcoal,white,warm}=k;
  const enamel={green,red,silver,charcoal,white,warm};
  // Deep fascia, warm fluorescent under-light and striped window film.
  const span=width-.881;
  box(charcoal,0,3.791,.299,span+.262,1.112,.827,f);
  box(white,0,3.798,.722,span,1.029,.054,f);
  for(const s of signs) {
    const w=(span-3.437)/2;
    box(green,s*(1.719+w/2),3.974,.763,w,.532,.036,f);
    box(red,s*(1.719+w/2),3.468,.762,w,.192,.034,f);
    box(warm,s*span*.25,3.197,.519,span/2-.194,.054,.103,f);
  }
  const pitch=span/n;
  identity(k,enamel,f,font,pitch);
  for(let i=0;i<n;i++) {
    const u=pitch*(i-(n-1)/2),door=i===Math.floor(n/2);
    const x=u-pitch/2,b=u+pitch/2;
    box(charcoal,u,1.739,-.022,pitch+.01,2.992,.073,f);
    sheet(glass,f,.312,2.573,x+.064,b-.064,.027);
    sheet(outer,f,.312,2.573,x+.064,b-.064,.151);
    sheet(glass,f,2.634,3.181,x+.067,b-.067,.151);
    for(const y of [.292,2.604,3.171])box(silver,u,y,.168,pitch+.021,.073,.123,f);
    box(silver,x,1.719,.189,.083,3.137,.123,f);
    if(i===n-1)box(silver,b,1.719,.181,.087,3.136,.144,f);
    if(door) {
      entry(k,enamel,f,font,pitch);
    } else {
      display(k,enamel,i,f,u,pitch);
      sheet(green,f,.631,.994,x+.061,b-.063,.18);
      sheet(red,f,.469,.549,x+.061,b-.063,.18);
      sheet(white,f,1.057,1.124,x+.061,b-.063,.18);
    }
    if(i>0&&i%2===0)box(silver,x,3.781,.793,.042,.971,.047,f);
  }
}

export const dockShop:ShanghaiSite={
  key:'jiangnanDockShop',ways:[1518592750],
  build(lots,material,font) {
    const inset=.854;
    const k=service(yard('Jiangnan Quay Shop',[-1354.7,6270.4],lots,material),1518592750,4.717,points=>{
      const [a,,c,d]=points;
      if(!d||points.length!==4||c[0]<18)throw new Error('Recheck quay shop survey orientation');
      const f=front(a,d),w=length(a,d)/2-.474;
      return [...points,planPoint(f,-w,0),planPoint(f,-w,-inset),planPoint(f,w,-inset),planPoint(f,w,0)];
    });
    const [a,b,c,d]=k.points;
    const {box,charcoal,glass,silver,warm}=k;
    const green=k.paint('Green enamel',0x117860,.183,.446,.228);
    const red=k.paint('Vermilion enamel',0xbd3232,.127,.437,.257);
    const outer=k.paint('Clear display panes',0x94acb4,.298,.238,.052);
    architecturalGlass(outer.material);
    // Two entries serve the courts and the stairs. Keep the north glass
    // inside the original wall line, behind the landing of 441873564.
    shopfront(k,front(c,b),9,length(c,b),font,green,red,outer);
    const north=front(a,d);
    shopfront(k,(u,y,z=0)=>north(u,y,z-inset),9,length(a,d)-1.136,font,green,red,outer);
    const west=front(b,a);
    for(let i=0;i<8;i++) {
      const u=-7.875+2.257*i;
      sheet(glass,west,.682,3.261,u-1.112,u+1.112,.126);
      for(const y of [.644,2.699,3.288])box(charcoal,u,y,.142,2.263,.081,.165,west);
      box(silver,u-1.096,1.947,.169,.071,2.684,.126,west);
      if(i%2===0)box(warm,u,3.339,.222,1.633,.047,.147,west);
    }
    box(charcoal,0,3.549,.616,18.831,.328,1.483,west);
    box(k.white,0,3.51,1.371,18.865,.135,.087,west);
    k.panels(d,c,10);
    const east=front(d,c);
    for(const x of [-7.033,-1.744,5.352]) {
      box(charcoal,x,1.453,.101,2.354,2.778,.273,east);
      for(const s of signs) {
        box(silver,x+s*.534,1.425,.235,1.037,2.635,.076,east);
        box(charcoal,x+s*.128,1.399,.292,.061,.419,.088,east);
      }
      box(warm,x,2.979,.207,1.626,.079,.127,east);
    }
    k.plant(13.5,6.51,3);
    k.plant(17.176,16.854,2);
    return k.build();
  },
};

const doorDepth=1.597;
// The survey places the accessible doorway exactly at the east-return
// path's endpoint. Keep its centre free of posts and risers.
function amenityEntrance(k:Service,p:Plan,font:Font) {
  const f=front(p[4],p[2]),width=length(p[2],p[4]);
  const door=width/2-length(p[3],p[4]);
  const {box,glass,charcoal,silver,warm,tile,white}=k;
  const panel:Face=(u,y,z=0)=>f(u,y,z-doorDepth);
  box(charcoal,door,1.853,.093,5.77,3.763,.129,panel);
  sheet(glass,panel,.047,2.922,door-2.764,door+2.764,.177);
  for(const s of signs) {
    for(const u of [1.627,2.739])box(silver,door+u*s,1.538,.186,.081,3.073,.115,panel);
    box(tile,door+s*3.465,2.197,.154,1.174,4.274,.337,f);
    for(let i=0;i<6;i++)box(silver,door+s*(3.024+i*.174),2.326,.316,.051,3.937,.138,f);
    box(warm,door+1.412*s,2.996,.874,2.58,.053,.079,f);
    box(white,door+1.632*s,1.176,.295,.063,.664,.053,panel);
    box(white,door+2.213*s,1.105,.195,.928,.147,.071,panel);
  }
  box(charcoal,door,3.443,(1.403-doorDepth)/2,6.802,.853,1.403+doorDepth,f);
  box(silver,door,3.845,1.408,6.817,.093,.042,f);
  printSign(k.g,f,font,'公共厕所',[door,3.415,1.431],2.791,.517,white.material);
  box(charcoal,door-3.482,2.042,.379,1.104,.837,.076,f);
  printSign(k.g,f,font,'WC',[door-3.482,2.042,.426],.973,.489,white.material);
  for(const s of signs) {
    const a=s<0?-width/2+.193:door+4.236,b=s<0?door-4.268:width/2-.224;
    if(b<=a)continue;
    sheet(glass,f,2.889,3.936,a,b,.048);
    const bays=Math.ceil((b-a)/1.409);
    for(let j=0;j<=bays;j++)box(charcoal,a+j*(b-a)/bays,3.412,.091,.076,1.111,.112,f);
    for(const y of [2.884,3.938])box(silver,(a+b)/2,y,.088,b-a+.112,.059,.145,f);
  }
}

export const dockWashroom:ShanghaiSite={
  key:'jiangnanDockWashroom',ways:[1467986577],
  build(lots,material,font) {
    const k=service(yard('Jiangnan Dock Convenience',[-1269.4,6248.8],lots,material),1467986577,5.017,p=>{
      if(p.length!==5||p[3][0]<17)throw new Error('Recheck eastern dock entrance and footway 1467986573');
      const f=front(p[4],p[2]),u=length(p[4],p[2])/2-length(p[3],p[4]);
      // Retain the roof over the exact path endpoint. The closed glass
      // door is set behind that line, with no riser across the footway.
      return [p[0],p[1],p[2],planPoint(f,u-2.884,0),planPoint(f,u-2.884,-doorDepth),
        planPoint(f,u+2.884,-doorDepth),planPoint(f,u+2.884,0),p[4]];
    });
    const p=k.points;
    amenityEntrance(k,p,font);
    const {box,silver,charcoal,shutter,lower}=k;
    k.panels(p[0],p[4],8);
    k.panels(p[1],p[0],8);
    k.panels(p[2],p[1],7);
    for(const [a,b] of [[p[1],p[0]],[p[2],p[1]]]) {
      const f=front(a,b),width=length(a,b);
      for(let i=0;i<7;i++) {
        const u=width*(i-3)/7;
        box(lower,u,.432,.077,width/7-.094,.611,.14,f);
        if(i===2||i===5) {
          box(charcoal,u,1.571,.083,1.795,1.636,.131,f);
          sheet(shutter,f,.83,2.304,u-.797,u+.797,.177);
        }
      }
      box(silver,0,3.175,.109,width-.236,.117,.241,f);
    }
    // A lower, dark roof is surrounded by a lighter maintenance walk.
    box(silver,9.73,5.163,10.524,14.997,.142,16.622);
    box(k.cap,9.73,5.248,10.524,14.346,.112,15.956);
    for(let i=0;i<6;i++)box(lower,3.491+2.471*i,5.326,10.522,.046,.057,15.913);
    k.plant(5.474,7.324,3);
    k.plant(13.336,14.781,2);
    return k.build();
  },
};
