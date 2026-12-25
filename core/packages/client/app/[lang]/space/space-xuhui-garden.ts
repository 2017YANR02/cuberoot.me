import type { Plan } from './space-shanghai-block';
import type { Plot } from './space-xuhui-plot';
import { facade, pathLight, slattedSeat, utilityCover } from './space-xuhui-elements';
import { plaza as y, right } from './space-xuhui-survey';
import { bollard } from './space-xuhui-land';
import signs from './space-shanghai-inscriptions.json';

// One square of planted ground occasionally takes several pollards.
// Fruitless clear strips carry the changing levels of the pool garden.
type Room=[x:number,z:number,w:number,d:number,canopy:number];
export const gardenRooms:Room[]=[
  [-17.7,29.65,8.31,7.8,2],[-8.58,32.25,8.15,13.36,2],[1.822,33.62,7.33,9.61,1],
  [9.233,29.57,5.804,7.496,1],[15.83,34.33,5.06,12.28,2],
  [-20.45,36.739,3.53,4.34,1],[-13.762,37.16,3.8,4.61,1],
  [8.288,37.535,4.045,6.101,1],
  [-18.23,60.07,8.84,6.49,1],[-8.79,63.31,6.93,12.914,2],
  [-1.292,58.467,6.336,3.85,1],[6.83,60.11,6.072,7.443,1],
  [16.34,60.124,6.488,7.798,2],[-14.71,70.193,3.128,7.834,1],
  [-8.912,75,7.23,7.02,1],[-1.342,69.983,5.898,12.661,2],
  [6.625,71.21,6.651,9.677,2],[15.26,69.771,5.284,7.726,1],
  [-.742,81.85,6.43,6.259,1],[6.692,80.56,6.23,6.393,1],
  [-17.35,81.648,6.37,6.242,1],[15.818,81.53,5.66,6.93,1],
];
export const poolZ=48.46;
function waterTerraces(p:Plot) {
  const w=6.498,d=10.86,start=-14.575;
  const front=start+5*w;
  const levels=[.321,.184,.051,-.083,-.221];
  for(let i=0;i<5;i++){
    const x=start+(i+.5)*w,h=levels[i];
    p.box('liner',x,y-.022+(h-y)/2,poolZ,w-.003,h-y+.042,d);
    // Flush reflective table, black edge, riser and a perforated copper
    // baffle along the length of the fall. The basins cascade east.
    p.quad('pools',[x-w/2,h,poolZ-d/2],[x-w/2,h,poolZ+d/2],[x+w/2,h,poolZ+d/2],[x+w/2,h,poolZ-d/2]);
    for(const s of [-1,1]){
      p.box('slate',x,y-.04+(h-y)/2,poolZ+s*(d/2+.146),w-.006,h-y+.176,.337);
      p.box('liner',x,h+.045,poolZ+s*(d/2+.143),w-.016,.054,.342);
      p.box('honey',x,h+.047,poolZ+s*(d/2-.036),w-.16,.024,.011);
      p.box('steel',x,h+.079,poolZ+s*(d/2+.293),w-.052,.012,.043);
    }
    const edge=x+w/2;
    p.box('pools',edge,h-.079,poolZ,.049,.161,d-.154);
    p.box('steel',edge+.035,h+.003,poolZ,.07,.031,d-.08);
    p.box('liner',edge+.172,h-.132,poolZ,.27,.099,d-1.754);
    p.box('honey',edge+.252,h-.071,poolZ,.049,.025,d-2.1);
    for(let j=-22;j<=22;j++){
      const z=poolZ+j*.193;
      p.box('ink',edge+.175,h-.049,z,.26,.037,.038);
      if(j%3===0)p.box('steel',edge+.039,h-.024,z,.066,.081,.059);
    }
    // Inlaid lines fan out from the ends of each sheet into the paving.
    for(const side of [-1,1]){
      const z=poolZ+side*6.207;
      p.box('seam',edge,y+.006,z,.093,.011,1.17);
      p.box('honey',edge,y+.017,z,.04,.016,1.13);
    }
  }
  p.box('liner',start-.166,.021,poolZ,.337,.794,d+.631);
  p.box('slate',front+.401,y+.028,poolZ,.313,.163,d+.65);
  for(let i=0;i<4;i++){
    const x=start-.67-.4*i,h=.381-.174*i;
    p.box('granite-pavers',x,(y-.1+h)/2,poolZ,.408,h-y+.1,d+.571);
    p.box('seam',x-.172,h+.004,poolZ,.027,.008,d+.223);
  }
  for(let i=0;i<8;i++)p.box('steel',front+.656+.04*i,y+.004,poolZ,.019,.021,d+.16);
}

export function border(p:Plot,plan:Plan,grade:number,width:number,h:number,bed='turf',edge='lip') {
  p.slab(bed,plan,grade-.13,grade+h);
  for(let i=0;i<plan.length;i++){
    const a=plan[i],b=plan[(i+1)%plan.length];
    p.stick(edge,a,b,grade+h/2,width+h+.02,width);
  }
}
function beds(p:Plot) {
  const approach:Plan=[[-39.985,23.989],[20.1,24],[20.1,82.615],[25.406,82.62],[25.39,92.61],
    [-19.75,92.61],[-25.94,75.47],[-32.14,54.89]];
  p.slab('sand-pavers',approach,y-.53,y-.009);
  for(const [x,z,w,d] of gardenRooms){
    const edges:Plan=[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
    border(p,edges,y,.112,.12);
    for(const side of [-1,1])for(let j=1;j<Math.floor(d/1.2);j++){
      p.box('seam',x+side*w/2,y+.19,z-d/2+j*1.2,.11,.012,.012);
    }
  }
  for(const [x,z,a] of [[-16.658,33.94,0],[2.34,38.99,0],[-9.19,56.149,Math.PI],
    [15.77,55.55,Math.PI],[7.27,65.612,Math.PI],[-14.86,65.01,0],[18.859,70.176,-right],
    [-17.85,71.083,right],[-10.04,80,0]])slattedSeat(p,x,y,z,2.93,a,false);
  const edge:Plan=[[-39,24.38],[-30.91,55.14],[-23.31,78.15],[-18.41,92.56]];
  for(const part of [[edge[0],[-33.87,43.18] as [number,number]], [[-31.79,51.89] as [number,number],edge[1],[-29.12,60.43] as [number,number]],
    [[-26.87,67.64] as [number,number],edge[2],edge[3]]]){
    const rear:Plan=part.map(([x,z])=>[x+4.83,z]);
    border(p,[...part,...rear.reverse()],y,.142,.177);
  }
  // Main entrance from Longteng Avenue, flanked by low tilted lamps.
  for(const [x,z] of [[-17.2,41.04],[-17.1,55.627],[19.293,41.725],[19.311,55.66],[21.417,27.775],[22.333,83.48]])
    bollard(p,x,y,z,0,.705);
  for(const [x,z] of [[-18.194,35.663],[-15.221,61.42],[12.293,31.132],[10.999,69.555],[16.888,78.38],[-7.632,86.48]])
    pathLight(p,x,y,z,4.26,-right);
  for(const [x,z] of [[-22,41.21],[21.62,68.39],[2.38,61.277]])utilityCover(p,x,y,z,.26);
}
function signsAtEntries(p:Plot){
  // Freestanding site letters at the west approach, also readable across
  // the two carriageways. Small orientation panels have a raised plan
  // with the five pressure vessels, without imitating temporary artwork.
  const f=facade(p,-26.594,36.11,1.351);
  f.box('seam',0,y+.187,0,10.472,.372,.868);
  f.box('liner',0,y+.345,0,10.632,.134,.918);
  f.label('chalk','TANK',-2.489,y+1.208,0,5.371,1.66,.289);
  f.label('chalk',signs.tankShanghai,2.787,y+1.51,.085,4.499,.448,.118);
  f.label('chalk','SHANGHAI',2.812,y+.742,.081,4.504,.539,.127);
  f.box('liner',2.792,y+1.125,-.017,4.691,1.402,.189);
  f.box('light',0,y+.384,.471,10.291,.027,.032);
  for(const [x,z,a] of [[-22.724,55.724,right],[19.683,56.034,-1.32],[61.2,83.635,Math.PI]]){
    const g=facade(p,x,z,a);
    g.box('ink',0,y+1.095,0,1.116,2.19,.134);
    g.box('zinc',0,y+.038,0,1.237,.089,.492);
    g.label('chalk','TANK',0,y+1.916,.082,.834,.243,.015);
    g.box('lip',0,y+1.626,.071,.85,.012,.018);
    for(const [u,h] of [[-.301,1.416],[-.301,1.16],[-.054,1.16],[.254,1.133],[.26,.842]]){
      g.beam('chalk',[u,y+h,.068],[u,y+h,.084],.154,12);
      const radius=h>1.145?.078:.094;
      for(let j=0;j<14;j++){
        const t=j*Math.PI/7,b=(j+1)*Math.PI/7;
        g.beam('chalk',[u+radius*Math.cos(t),y+h+radius*Math.sin(t),.094],[u+radius*Math.cos(b),y+h+radius*Math.sin(b),.094],.011);
      }
    }
    g.box('signal',.073,y+.925,.081,.067,.071,.02);
    for(let j=0;j<3;j++)g.box('lip',-.406+j*.123,y+.423+j*.052,.071,.812-j*.202,.012,.018);
    g.box('honey',0,y+.267,.089,.84,.031,.022);
  }
}
export function arrivalGarden(p:Plot) {
  beds(p);
  waterTerraces(p);
  signsAtEntries(p);
}
