import { block, front, length, localFace, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { condenser, surfaces, yard } from './space-shanghai-huabin-longchuan-rows';
import { longchuanYards } from './space-shanghai-huabin-longchuan-shells-plan';
import { bankHouses, westBank, westLane, type BankHouse } from './space-shanghai-huabin-longchuan-west-lane-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Plot } from './space-xuhui-plot';

type Trim=ReturnType<typeof surfaces>;
type Relative=(point:Point)=>Point;
type Hip=[left:number,right:number,near:number,far:number];
// Dimensions in each building's local axes. The roof tiles stop short
// of the light-coloured flat platform at the east end of each row.
const roofs:Record<string,Hip[]>={
  'way/1395635479':[[-13.07,7.593,-4.512,6.543]],
  'way/1395635478':[
    [-31.82,-12.54,-17.296,-1.229],[-12.54,-1.753,-12.94,3.172],
    [-1.753,9.506,-8.439,7.942],[9.506,20.534,-3.861,12.847],[20.534,26.962,.452,17.315],
  ],
  'way/1395635471':[[-24.827,7.816,-7.758,4.936],[7.816,19.478,-5.641,7.743]],
  'way/1395635470':[[-24.833,7.896,-7.762,4.948],[7.896,19.322,-5.672,7.748]],
  'way/1395635472':[[-9.06,4.81,-6.544,6.563]],
};
function ridge(m:Trim,f:Face,[l,r,a,b]:Hip,h:number,rise:number){
  const d=(a+b)*.5,w=r-l;
  const cut=Math.min(3.224,w*.29);
  const p=f(l,h,a),q=f(r,h,a),s=f(r,h,b),t=f(l,h,b);
  const u=f(l+cut,h+rise,d),v=f(r-cut,h+rise,d);
  m.red.quad(p,u,v,q,0,0,w,6);
  m.red.quad(s,v,u,t,0,0,w,6);
  m.red.triangle(p,t,u);
  m.red.triangle(q,v,s);
  for(const [a,b]of [[p,u],[q,v],[s,v],[t,u],[u,v]])m.ridge.strut(a,b,.156,6);
  for(const z of [a,b])box(f,m.chalk,(l+r)/2,h-.079,z,w,.197,.109);
  const n=Math.max(1,Math.round(w/13.77));
  for(let i=0;i<n;i++){
    const x=l+w*(i+.5)/n;
    box(f,m.dark,x,h+rise-.26,d,1.741,1.201,1.923);
    box(f,m.grey,x,h+rise+.389,d,1.997,.103,2.134);
    box(f,m.chalk,x-1.153,h+rise*.545,d+2.71,.446,1.155,.389);
  }
}

function roof(m:Trim,relative:Relative,row:BankHouse){
  const {points,eave,yaw,rise,id}=row;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const l=points.map(relative),u=l.map(([x,z])=>x*c+z*s),v=l.map(([x,z])=>z*c-x*s);
  const x=(Math.min(...u)+Math.max(...u))/2,z=(Math.min(...v)+Math.max(...v))/2;
  const f=localFace(x*c-z*s,z*c+x*s,yaw),hips=roofs[id];
  for(const piece of hips)ridge(m,f,piece,eave+.032,rise);
  const [,r,a,b]=hips[hips.length-1],end=Math.max(...u)-x-.239;
  const w=end-r;
  box(f,m.enamel,end-w/2,eave+.073,(a+b)/2,w,.097,b-a-.689);
  box(f,m.chalk,end,eave+.147,(a+b)/2,.184,.36,b-a-.674);
  for(const z of [a+.47,b-.47])box(f,m.chalk,end-w/2,eave+.148,z,w+.084,.33,.186);
  for(let i=0;i<3;i++)box(f,m.grey,r+w*.369,eave+.251,(a+b)/2+i*.631,1.884,.281,.553);
}

function entrance(m:Trim,f:Face,x:number){
  box(f,m.dark,x,1.173,.117,2.223,2.368,.317);
  sheet(m.coal,f,.064,2.216,x-.863,x+.863,.289);
  for(const d of [-1,1]){
    const u=x+d*.389;
    sheet(m.windows[2],f,.433,2.133,u-.352,u+.352,.312);
    box(f,m.chalk,x+.073*d,1.083,.359,.041,.57,.061);
  }
  box(f,m.chalk,x,2.454,.741,2.603,.189,1.555);
  box(f,m.grey,x,2.561,.776,2.716,.071,1.591);
}

function facade(m:Trim,f:Face,w:number,row:BankHouse,index:number,dir:number){
  const {levels,pitch,eave}=row;
  box(f,m.dark,0,.247,.021,w+.051,.56,.141);
  box(f,m.chalk,0,eave-.074,.081,w+.057,.244,.195);
  if(w<1.693)return;
  const south=dir<-.698,north=dir>.69;
  const n=Math.max(1,Math.round((w-.531)/(south?3.733:3.205))),stride=(w-.447)/n;
  for(let i=0;i<n;i++){
    const u=(i+.5-n*.5)*stride;
    const stair=north&&stride>2.718&&((i+2)%5===0||(n<4&&i===0));
    const project=south&&stride>2.797&&(i+index)%3!==2;
    const r=Math.min(stride*(stair?.211:project?.444:.317),project?1.791:1.323);
    const d=project?.537:.044;
    if(project){
      const wall=i%3?m.peach:m.enamel;
      box(f,wall,u,eave*.5,d*.457,r*2+.214,eave,d+.058);
      box(f,m.chalk,u,eave-.046,d*.5,r*2+.39,.263,d+.26);
    }
    for(let j=0;j<levels;j++){
      if(!j&&stair){entrance(m,f,u);continue;}
      const seed=index*7+i*13+j*31;
      const y=j*pitch+(stair?.571:.954),hi=y+(project?1.791:1.545);
      const trim=seed%7===1?m.coal:m.chalk;
      sheet(trim,f,y-.082,hi+.072,u-r-.062,u+r+.062,d+.027);
      sheet(m.windows[Math.floor(23+16*Math.cos(seed*2.59))%3],f,y,hi,u-r,u+r,d+.046,0,j,2,j+1);
      sheet(trim,f,y,hi,u-.037,u+.037,d+.064);
      sheet(trim,f,hi-.433,hi-.374,u-r,u+r,d+.067);
      if(project){
        for(const side of [-1,1]){
          const x=u+r*.564*side;
          sheet(trim,f,y,hi,x-.026,x+.026,d+.074);
        }
        box(f,m.chalk,u,y-.099,d+.041,r*2+.319,.092,.212);
        if(seed%5===2)box(f,m.grey,u,hi+.138,d+.117,r*2+.278,.107,.728);
      }
      if(!stair&&j>0&&r>.81&&seed%7===0)condenser(m,f,u+.229,y-.431,d);
    }
    if(i%4===1){
      const x=u+stride*.498;
      m.grey.strut(f(x,.071,.118),f(x,eave,.118),.101,5);
    }
  }
}

function building(m:Trim,relative:Relative,row:BankHouse){
  const {points,eave}=row;
  const outline=points.map(relative);
  botanySlab(m.g,outline,eave-.16,m.enamel.material);
  m.g.extrude({points:outline},eave-.162,.181,m.dark.material);
  for(const [i,a]of outline.entries()){
    const b=outline[(i+1)%outline.length],w=length(a,b);
    facade(m,front(a,b),w,row,i,(b[0]-a[0])/w);
  }
  roof(m,relative,row);
}

export const longchuanWestLaneSites:ShanghaiSite[]=[westBank,westLane].map((key,i)=>({
  key,ways:[],requires:[163798693],
  build(lots,material,font){
    const origin:Point=i?[-6425,11643]:[-6433,11572];
    const relative:Relative=([x,z])=>[x-origin[0],z-origin[1]];
    const site=block('Longchuan '+(i?'west lane':'west bank'),origin,lots,material),m=surfaces(site);
    for(const row of bankHouses)if(key===row.key)building(m,relative,row);
    const at=longchuanYards.findIndex(y=>y.key===key);
    yard(m,new Plot(material,font,0,0,key+' planting'),at,relative);
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
}));
