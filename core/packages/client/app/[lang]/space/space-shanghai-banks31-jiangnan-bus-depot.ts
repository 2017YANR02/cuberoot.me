import { localFace, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { backRow, carRows, coaches, crossCars, depotCars, depotKey, depotLights, islands,
  parkPitch, stallPitch, stallStart, stallX } from './space-shanghai-banks31-jiangnan-bus-plan';
import { dockAngle, dockOrigin } from './space-shanghai-banks31-jiangnan-dock-plan';
import { axis, signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { parkedCars } from './space-shanghai-banks31-jiangnan-vehicles';

// Storage, distinct from the four active lanes. The support vehicles
// and turning areas are visible in both overhead views.
// https://mt1.google.com/vt/lyrs=s&x=439068&y=214281&z=19
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214281/439067
const grade=-.029;

function buses(k:Landscape,paint:Members,tyre:Members,pane:Members) {
  const {box,steel,granite,track,light}=k;
  // White paintwork with an inset turquoise waist, shaped headlight
  // clusters and offset wipers. No route assignment on parked stock.
  // https://wenhui.whb.cn/u/cms/www/202007/27171926cquu.jpg
  const blue=k.paint('Turquoise trim',0x227d94,.283,.522,.127);
  for(const {x,z,w,d,h} of coaches) {
    const front=x+w/2,rear=x-w/2,centre=(rear+front)/2;
    // Rounded roof shoulders, black window ribbon and inset silver
    // lower panels. The parked coaches have no assigned destination.
    box(tyre,x,.441,z,w-.907,.394,d-.41);
    box(steel,x,.911,z,w-.204,1.016,d-.089);
    box(pane,x,2.007,z,w-.239,2.031,d-.083);
    box(paint,x,2.984,z,w-.211,.184,d-.135);
    box(granite,x,3.085,z,w-.526,.173,d-.476);
    box(steel,centre-.591,h-.053,z,3.587,.324,1.776);
    for(let i=0;i<7;i++)box(tyre,centre-1.966+i*.452,h+.122,z,.198,.059,1.431);
    box(paint,x+3.643,3.197,z,1.167,.079,1.025);
    box(steel,x+3.649,3.237,z,.914,.061,.72);
    for(const s of signs) {
      const f=localFace(x,z+s*d/2,s>0?0:Math.PI);
      box(paint,0,.925,-.033,w-.391,.736,.106,f);
      box(blue,0,.553,-.058,w-.474,.269,.151,f);
      box(tyre,0,1.997,-.037,w-.367,1.593,.087,f);
      for(let i=0;i<=8;i++) {
        const u=(i-4)*1.277;
        const door=s>0&&(i===8||i===4);
        if(door) {
          box(tyre,u,1.568,.039,1.117,2.326,.094,f);
          for(const t of signs) {
            sheet(pane,f,.602,2.569,u+t*.268-.229,u+t*.268+.229,.089);
            box(granite,u+t*.307,1.123,.092,.431,.049,.034,f);
          }
        } else {
          sheet(pane,f,1.326,2.669,u-.592,u+.592,.037);
          box(granite,u,2.278,.056,1.177,.039,.041,f);
        }
        box(steel,u,2.721,.031,1.181,.076,.044,f);
      }
      box(blue,0,2.894,-.112,w-.427,.227,.238,f);
      for(const t of signs) {
        paint.strut(f(t*(w/2-.218),2.81),f(t*(w/2-.401),3.066,-.093),.117);
        box(paint,0,3.012,-.082+t*.073,w-.761,.071,.081,f);
      }
      for(const a of [-3.336,3.296]) {
        for(let j=0;j<8;j++) {
          const point=(i:number)=>f(a*s+.618*Math.cos(i*Math.PI/8),grade+.5+.619*Math.sin(i*Math.PI/8),.091);
          tyre.strut(point(j),point(j+1),.114,4,.072);
        }
      }
      for(const u of [-4.217,-2.023,1.641,4.275])box(light,u,.672,.035,.141,.069,.046,f);
      const end=localFace(x+s*(w/2-.11),z,-s*Math.PI/2);
      box(steel,0,.639,.019,d-.348,.457,.172,end);
      box(tyre,0,1.938,.021,d-.361,2.114,.132,end);
      sheet(pane,end,s>0?1.288:1.654,2.644,-1.047,1.047,.095);
      box(paint,0,2.963,.079,1.971,.139,.059,end);
      box(blue,0,.501,.059,2.189,.323,.123,end);
      box(paint,0,s>0? .926 :1.121,.114,2.164,s>0? .681 :1.012,.046,end);
      box(steel,0,s>0? .72 :1.326,.159,1.191,.042,.037,end);
      box(tyre,0,.473,.121,.512,.178,.051,end);
      for(const t of signs) {
        box(paint,1.076*t,1.801,.043,.114,2.087,.109,end);
        paint.strut(end(1.083*t,2.811,.073),end(.931*t,2.965,.082),.103);
        if(s>0) {
          const bulb=(j:number)=>end(t*(.691+.111*j),.726+j*.106,.184);
          tyre.strut(bulb(0),bulb(3),.174,4,.086);
          for(let j=0;j<3;j++) {
            const a=t*(.733+.108*j),y=.763+j*.109;
            box(light,a,y,.241,.076,.079,.048,end);
          }
          tyre.strut(end(-t*.863,1.311,.138),end(.17*t,1.427,.147),.038);
          steel.strut(end(-t*.912,1.216,.127),end(-t*.547,1.365,.153),.049);
          steel.strut(end(.968*t,2.827,.077),end(1.459*t,2.757,.237),.061);
          box(tyre,1.455*t,2.584,.234,.106,.421,.206,end);
        } else box(track,.937*t,1.206,.152,.123,.784,.081,end);
      }
      for(const a of [-3.336,3.296]) {
        const u=a*s;
        const point=(i:number,r:number,out:number)=>{
          const angle=2*Math.PI*i/12;
          return f(u+r*Math.cos(angle),grade+.5+r*Math.sin(angle),out);
        };
        for(let i=0;i<12;i++) {
          tyre.quad(point(i,.5,-.295),point(i+1,.5,-.295),point(i+1,.5,.108),point(i,.5,.108));
          tyre.triangle(f(u,grade+.5,.108),point(i,.5,.108),point(i+1,.5,.108));
          granite.triangle(f(u,grade+.5,.128),point(i,.301,.122),point(i+1,.301,.122));
          steel.triangle(f(u,grade+.5,.167),point(i,.163,.141),point(i+1,.163,.141));
        }
      }
    }
  }
}

function marking(k:Landscape,white:Members,asphalt:Members) {
  const {box,pad,fill,granite,lawn,strip,tree,shrubs}=k;
  // Surface below the mapped service roads. Extend the narrow south
  // edge to the existing planted strip along the elevated walkway.
  pad(asphalt,[[-101.87,-142.891],[-72.673,-137.718],[28,-118.477],[46.887,-114.767],
    [46.812,-43.11],[18.743,-42.747],[-45.145,-35.819],[-102.127,-23.3]],grade);
  const north:Plan=[[-101.92,-142.575],[-73.331,-137.24],[-43.23,-131.871]];
  strip(granite,north,4.865,-.016);
  strip(white,north,.32,.004,-2.152);
  const side:Plan=[[-100.663,-134.743],[-100.952,-31.072]];
  strip(granite,side,3.85,-.012);
  strip(white,side,.271,.012,1.754);
  for(const q of [
    [[-34.511,-127.11],[-7.471,-122.337],[-7.498,-109.617],[-32.037,-109.633],[-34.492,-113.65]],
    [[-2.538,-121.422],[20.781,-117.072],[20.774,-112.38],[17.736,-109.564],[-2.522,-109.57]],
    [[-97.51,-134.612],[-83.322,-131.568],[-81.346,-124.728],[-96.61,-124.718]],
    [[33.962,-68.878],[43.692,-68.543],[43.523,-63.344],[34.227,-63.141]],
  ] as Plan[]) {
    fill(lawn,q,.017);
    const border=[...q,q[0]];
    for(let i=0;i<q.length;i++)strip(granite,[border[i],border[i+1]],.356,.041);
  }
  shrubs([-31.735,-111.835],[-10.115,-111.756],1.552);
  shrubs([-.47,-111.58],[17.886,-111.673],1.531);
  shrubs([35.822,-66.277],[41.471,-65.732],1.571);
  for(const [x,z] of [[-93.277,-129.174],[-86.657,-128.623],[-29.381,-119.992],
    [-20.66,-118.19],[-12.076,-116.077],[2.881,-116.251],[13.761,-114.593],[39.738,-66.44]])
    tree([x,z],6.623,.015);

  for(const {x,z,count} of carRows) {
    for(let i=0;i<=count;i++)box(white,x,grade+.014,z+i*parkPitch,5.284,.019,.085);
    box(white,x-2.614,grade+.011,z+count*parkPitch/2,.083,.018,count*parkPitch);
  }
  for(let i=0;i<=backRow.n;i++)box(white,backRow.x+i*parkPitch,grade+.014,backRow.z,.086,.019,5.196);
  box(white,backRow.x+backRow.n*parkPitch/2,grade+.011,backRow.z-2.55,backRow.n*parkPitch,.018,.082);
  for(let j=0;j<=8;j++) {
    const z=stallStart+stallPitch*j;
    box(white,stallX,grade+.014,z,14.287,.021,.106);
    box(white,stallX+7.116,grade+.011,z,.119,.017,1.729);
  }
  box(white,stallX-7.114,grade+.011,stallStart+4*stallPitch,.095,.017,8*stallPitch);
  // Pedestrian crossings use the centre break between paired waiting
  // roofs. Preserve both the mapped lane and the unpainted turning arc.
  for(const [i,{x,z}] of islands.entries()) {
    const d=z-(i?islands[i-1].z:-112.834)-4.468,n=Math.floor(d/.746);
    for(let j=0;j<n;j++)box(white,x,.027,z-2.496-j*.746,3.147,.016,.281);
  }
  for(const [x,z,angle] of [[-50.347,-108.93,0],[-50.703,-82.71,0],[-50.131,-70.699,0],[-21.401,-54.368,Math.PI/2]]) {
    const f=localFace(x,z,angle);
    box(white,0,grade+.014,0,3.78,.016,.196,f);
    white.triangle(f(1.866,grade+.027,-.643),f(1.866,grade+.027,.643),f(3.387,grade+.027));
  }
}

function lights(k:Landscape) {
  const {box,steel,light,granite}=k;
  for(const {x,z,w,d,h} of depotLights) {
    box(granite,x,.176,z,w,.498,d);
    box(steel,x,h/2,z,.158,h,.162);
    box(steel,x,h-.382,z,2.142,.089,.512);
    for(let j=-2;j<=2;j++) {
      box(steel,x+j*.445,h-.187,z,.387,.477,.369);
      box(light,x+j*.445,h-.323,z+.164,.337,.287,.116);
    }
  }
}

export const longhuaDepot:ShanghaiSite={
  key:depotKey,ways:[],requires:[441878350,441878356],
  build(lots,material,_font,roads) {
    const k=landscape('Longhua East Bus Depot',dockOrigin,dockAngle,lots,material,roads,true);
    const white=k.paint('Chrome white',0xd2d2c6,.188,.579,.151);
    const asphalt=k.paint('Bus apron',0x47494c,.101,.861,.074,'tarmac');
    const pane=k.paint('Coach glazing',0x253844,.439,.293,.042,'glass');
    marking(k,white,asphalt);
    buses(k,white,asphalt,pane);
    parkedCars(k,white,asphalt,depotCars,axis);
    parkedCars(k,white,asphalt,crossCars,localFace(0,0,Math.PI/2));
    lights(k);
    return k.build();
  },
};
