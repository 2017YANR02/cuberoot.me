import { block, front, length, offsetPoint, panel, type Face, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Low green roof west of the Qichangzhan ferry. The existing bridge,
// terminal, and the rainwater pump station beyond the basin are separate.
// https://www.openstreetmap.org/way/959064121
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214198/439111
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214198/439112
// https://ghzyj.sh.gov.cn/nw2268/20230818/16c13de863c94d5f987eb5f6f6209301.html
// WV03, 18 April 2025. Two deep green fields divided by a grey bar,
// a narrow darker strip beside the trail, a west roof recess and pale
// perimeter flashings. Estimate a single tall storey beside the ramp.
// Façade openings, entrance equipment and occupancy are inferred.
const building=959064121;
const sill=.041, soffit=4.378, slab=4.672;

function survey(lots:Lot,material:MaterialFactory) {
  const {g,finish,outline,group}=block('Qichangzhan west green roof',[1451,768],lots,material);
  const p=outline(building);
  if(p.length!==12 || Math.abs(length(p[0],p[11])-37.62)>.08 || p[1][1]<p[0][1])
    throw new Error('Check the two inset corners facing the Qichangzhan bridge');
  const closed=[p[11],...p,p[0]];
  const contour=(inset:number)=>p.map((_,i)=>offsetPoint(closed,i+1,-inset));
  const wall=(i:number)=>{
    const a=p[i],b=p[(i+1)%12];
    return {f:front(b,a),w:length(a,b)};
  };
  // Measured from the NW corner, the eastern wing starts at station
  // 37.64 m and steps 4.4 m away from the cycle bridge.
  const w=length(p[0],p[11]),c=(p[11][0]-p[0][0])/w,s=(p[11][1]-p[0][1])/w;
  const roof:Face=(x,y,z=0)=>[p[0][0]+x*c-z*s,y,p[0][1]+x*s+z*c];
  const box=(f:Face,m:Members,x:number,y:number,d:number,width:number,h:number,depth:number)=>
    panel(g,f,[width,h,depth],[x,y,d],m.material);
  const m={
    cement:new Members(g,finish('limestone panels',0xc3bfb3,.06,.84,.072)),
    plinth:new Members(g,finish('grey stone',0x747878,.07,.81,.049)),
    zinc:new Members(g,finish('weathered zinc',0x99adaf,.51,.45,.079)),
    dark:new Members(g,finish('graphite frames',0x273238,.43,.49,.046)),
    roof:new Members(g,finish('dark green beds',0x275342,.04,.93,.051)),
    moss:new Members(g,finish('green roof patches',0x385f4a,.035,.87,.056)),
    glass:new Members(g,finish('recessed river glazing',0x36545d,.34,.26,.076)),
    warm:new Members(g,finish('porch lights',0xffd19a,.072,.45,.796)),
    pearl:new Members(g,finish('interior light',0xd6e1d7,.143,.48,.524)),
  };
  return {g,m,group,contour,wall,roof,box};
}
type Site=ReturnType<typeof survey>;

function screen(f:Face,m:Members,l:number,r:number,b:number,t:number,d=0) {
  m.quad(f(l,b,d),f(r,b,d),f(r,t,d),f(l,t,d));
}

function inset(f:Face,m:Members,l:number,r:number,b:number,t:number,d:number) {
  m.quad(f(l,b),f(l,b,d),f(l,t,d),f(l,t));
  m.quad(f(r,b,d),f(r,b),f(r,t),f(r,t,d));
  m.quad(f(l,b),f(r,b),f(r,b,d),f(l,b,d));
  m.quad(f(l,t,d),f(r,t,d),f(r,t),f(l,t));
}

function lights(e:Site,f:Face,l:number,r:number,b:number,t:number,n:number,seed:number) {
  const {m,box}=e;
  const step=(r-l)/n;
  inset(f,m.plinth,l,r,b,t,-.814);
  for(let j=0;j<n;j++) {
    const u=l+step*j,v=u+step,code=(seed+7*j)%17;
    const fill=code<3 ? m.warm : code<6 ? m.pearl : m.glass;
    const d=fill===m.glass ? -.28 : -.814;
    screen(f,fill,u,v,b,t,d);
    if(j>0) {
      box(f,m.plinth,u,(b+t)/2,-.516,.069,t-b+.041,.636);
      box(f,m.dark,u,(b+t)/2,-.152,.082,t-b+.058,.182);
    }
    if(fill!==m.glass) {
      const hem=t-.54-(code%3)*.195;
      screen(f,m.zinc,u,v,hem,t,-.363);
      m.plinth.quad(f(u,hem,-.363),f(u,hem,-.486),f(v,hem,-.486),f(v,hem,-.363));
      screen(f,m.dark,u,v,b,b+.211,-.513);
      m.zinc.quad(f(u,b+.211,-.513),f(v,b+.211,-.513),f(v,b+.211,-.814),f(u,b+.211,-.814));
    }
    const split=u+step*.69;
    m.zinc.strut(f(split,b-.018,-.098),f(split,t+.018,-.098),.039);
  }
  box(f,m.zinc,(l+r)/2,t-.461,-.112,r-l+.07,.057,.115);
  box(f,m.dark,(l+r)/2,b+.019,-.021,r-l+.054,.095,.268);
  box(f,m.zinc,(l+r)/2,b-.067,.061,r-l+.137,.055,.296);
}

// A folded louvre has a sloping face and a lip. Sink both ends in
// the reveals so that no detached blades hang in front of the opening.
function louvres(e:Site,f:Face,l:number,r:number,b:number,t:number) {
  const {m,box}=e;
  inset(f,m.plinth,l,r,b,t,-.417);
  screen(f,m.dark,l,r,b,t,-.417);
  const n=Math.ceil((t-b)/.159),pitch=(t-b)/n;
  for(let j=0;j<n;j++) {
    const y=b+j*pitch+.014;
    m.zinc.quad(f(l-.018,y,-.048),f(r+.018,y,-.048),f(r+.018,y+.106,-.171),f(l-.018,y+.106,-.171));
    screen(f,m.plinth,l-.018,r+.018,y-.023,y,-.048);
  }
  const bays=Math.ceil((r-l)/1.65);
  for(let j=1;j<bays;j++)box(f,m.dark,l+j*(r-l)/bays,(b+t)/2,-.051,.074,t-b+.058,.179);
}

function entrance(e:Site,f:Face,x:number,canopy:number) {
  const {m,box}=e;
  const l=x-1.634,r=x+1.634,t=3.528;
  inset(f,m.plinth,l,r,sill,t,-.836);
  screen(f,m.pearl,l,r,2.726,t,-.836);
  screen(f,m.glass,x-1.02,x+1.02,sill,2.726,-.836);
  screen(f,m.warm,l,x-1.02,sill,2.726,-.836);
  screen(f,m.warm,x+1.02,r,sill,2.726,-.836);
  for(const sign of [-1,1])
    box(f,m.zinc,x+sign*1.317,1.037,-.68,.616,.049,.161);
  for(const dx of [-1.588,-1.02,0,1.02,1.588])
    box(f,m.dark,x+dx,(sill+t)/2,-.696,.087,t-sill+.072,.344);
  box(f,m.zinc,x,2.701,-.627,3.341,.098,.229);
  box(f,m.dark,x,sill+.17,-.688,3.309,.357,.297);
  for(const sign of [-1,1]) {
    const u=x+.196*sign;
    box(f,m.zinc,u,1.214,-.453,.036,.868,.05);
    for(const y of [.855,1.558])box(f,m.zinc,u,y,-.646,.034,.033,.422);
    box(f,m.cement,x+sign*1.814,1.899,.14,.334,3.781,.346);
    m.zinc.strut(f(x+sign*1.827,3.751,canopy-.189),f(x+sign*1.827,4.242,-.042),.054,6);
    const pier=x+sign*1.814;
    box(f,m.dark,pier,2.159,.327,.203,.61,.108);
    box(f,m.warm,pier,2.159,.406,.147,.493,.087);
    for(const h of [1.886,2.431])
      box(f,m.zinc,pier,h,.392,.214,.072,.165);
  }
  box(f,m.plinth,x,sill-.226,.629,4.372,.457,1.487);
  box(f,m.cement,x,sill-.317,1.647,4.597,.302,.627);
  box(f,m.dark,x,3.681,canopy/2-.058,4.601,.205,canopy+.153);
  box(f,m.zinc,x,3.686,canopy+.007,4.645,.151,.083);
  box(f,m.warm,x,3.576,canopy-.17,3.776,.039,.059);
}

// Keep the walls on all twelve surveyed runs. The doorway is in the
// projecting central bay on Binjiang Avenue, opposite the high greenway.
function elevations(e:Site) {
  const {m,wall,box}=e;
  for(let i=0;i<12;i++) {
    const {f,w}=wall(i),a=-w/2,b=w/2;
    if(i===3||i===8) {
      entrance(e,f,0,i===3 ? 2.261 : 1.579);
      screen(f,m.cement,-1.634,1.634,3.528,soffit);
      for(const sign of [-1,1]) {
        const l=sign<0 ? a : 1.634, r=sign<0 ? -1.634 : b;
        screen(f,m.cement,l,l+.574,sill,soffit);
        screen(f,m.cement,r-.574,r,sill,soffit);
        screen(f,m.cement,l+.574,r-.574,sill,.816);
        screen(f,m.cement,l+.574,r-.574,3.346,soffit);
        lights(e,f,l+.574,r-.574,.816,3.346,i===3 ? 2 : 3,i+sign*3);
      }
    } else {
      const n=i===11 ? 7 : i===1 ? 4 : i===0 ? 3 : i===9 ? 2 : 1;
      const pitch=w/n;
      for(let j=0;j<n;j++) {
        const x=a+pitch*j, l=x+.442, r=x+pitch-.442;
        const blade=i===2||i===4||i===6||i===10||(i===11&&(j===2||j===3))||(i===0&&j===0);
        const h=blade ? 1.128 : i===11 ? 1.855 : .874;
        const t=i===11 ? 3.929 : 3.586;
        screen(f,m.cement,x,l,sill,soffit);
        screen(f,m.cement,r,x+pitch,sill,soffit);
        screen(f,m.cement,l,r,sill,h);
        screen(f,m.cement,l,r,t,soffit);
        if(blade)louvres(e,f,l,r,h,t);
        else lights(e,f,l,r,h,t,Math.ceil((r-l)/1.385),i+j*2);
        if(j)box(f,m.plinth,x,(sill+soffit)/2,.046,.211,soffit-sill+.048,.154);
        if(i===11) {
          // Short fins under a continuous drip. Keep their leading edge
          // well behind the inner rail of the elevated public path.
          for(let k=0;k<5;k++) {
            const u=l+(k+.5)*(r-l)/5;
            box(f,m.zinc,u,2.839,.111,.056,2.506,.317);
          }
          box(f,m.dark,x+pitch/2,1.584,.152,pitch-.067,.098,.421);
          box(f,m.plinth,x+pitch/2,4.131,.195,pitch-.064,.137,.456);
        }
      }
    }
    if(i!==3&&i!==8)box(f,m.plinth,0,.189,.02,w,.357,.082);
    box(f,m.dark,0,soffit-.042,.047,w,.124,.163);
  }
}

function deck(e:Site) {
  const {g,m,box,roof:f,contour}=e;
  g.extrude({points:contour(-.242)},soffit,slab-soffit,m.cement.material);
  g.extrude({points:contour(-.104),holes:[contour(.136)]},slab-.07,.412,m.plinth.material);
  g.extrude({points:contour(-.149),holes:[contour(.173)]},slab+.325,.077,m.zinc.material);
  // Main dark divider in line with the deep court projection and the
  // second service strip set back from the river parapet.
  box(f,m.plinth,26.034,slab+.308,10.051,8.631,.659,19.382);
  box(f,m.dark,26.034,slab+.631,10.051,8.713,.118,19.496);
  box(f,m.plinth,33.904,slab+.134,2.246,6.781,.327,3.938);
  box(f,m.zinc,33.904,slab+.287,4.217,6.812,.109,.118);
  // Dark green roof fields are laid in offset trays. The rim and shallow
  // channel at each side leave the original footprint readable from above.
  const field=(l:number,r:number,n:number,s:number)=>{
    const nx=Math.ceil((r-l)/2.264),nz=Math.ceil((s-n)/2.43);
    const w=(r-l)/nx,d=(s-n)/nz;
    box(f,m.dark,(l+r)/2,slab+.051,(n+s)/2,r-l+.062,.145,s-n+.062);
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++) {
      const v=(i*9+j*7+3*i*j)%11;
      box(f,v<3 ? m.moss : m.roof,l+(i+.5)*w,slab+.155,n+(j+.5)*d,w-.015,.143+.006*v,d-.018);
    }
  };
  field(.611,11.82,.608,13.487);
  field(12.35,21.02,6.357,13.487);
  field(30.927,37.392,4.811,13.621);
  field(38.225,45.603,4.869,17.257);
  // An inset in the west field has a screened plant box, two low grilles
  // and clear space between the equipment and the surrounding zinc rim.
  box(f,m.plinth,16.743,slab+.089,3.318,8.785,.257,5.298);
  box(f,m.dark,16.738,slab+.413,2.754,6.874,.473,2.586);
  for(const x of [14.697,18.761]) {
    box(f,m.zinc,x,slab+.78,2.75,2.792,.414,1.998);
    box(f,m.dark,x,slab+.992,2.75,2.377,.077,1.64);
    for(let i=0;i<9;i++)
      box(f,m.zinc,x,slab+1.038,2.013+i*.182,2.423,.052,.078);
  }
  for(const z of [4.646,5.26])
    box(f,m.zinc,16.749,slab+.386,z,7.796,.385,.247);
  for(const x of [22.142,29.93])
    box(f,m.zinc,x,slab+.693,10.051,.083,.119,19.245);
  for(let k=0;k<9;k++)box(f,m.plinth,26.036,slab+.682,1.063+k*2.221,7.739,.063,.095);
}

export const bankAE10:ShanghaiSite={
  key:'bankAE10',
  ways:[building],
  build(lots,material) {
    const e=survey(lots,material);
    const {m,g,group,contour}=e;
    g.extrude({points:contour(-.082)},-.435,sill+.435,m.plinth.material);
    g.extrude({points:contour(1.014)},sill-.056,soffit-sill+.149,m.dark.material);
    elevations(e);
    deck(e);
    for(const item of Object.values(m))item.flush();
    return group();
  },
};

