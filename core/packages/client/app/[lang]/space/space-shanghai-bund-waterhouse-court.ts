import {
  across, at, corner, fourth, grade, north, pi, second, southRoof, southRoom, terrace, third,
  type Face, type Hotel, type Opening, type Plan,
} from './space-shanghai-bund-waterhouse-kit';
import { folded } from './space-shanghai-bund-waterhouse-facade';

const voidAtStairs:Plan=[[28.45,-20.58],[31.53,-20.58],[31.53,-15.54],[28.45,-15.54]];
const deckCut:Plan=[[22.9,-8.91],[27.26,-8.91],[27.26,-7.24],[24.28,-7.24],[24.28,-4.42],[22.9,-4.42]];
export const skylight:Plan=[[30.319,-14.832],[32.034,-14.832],[32.034,-7.159],[30.319,-7.159]];
const rearZ=(x:number)=>north[2]+(north[0]-x)*.037;
export function decks(k:Hotel) {
  const {m,slab,box}=k;
  const e:[number,number]=[north[0],north[2]];
  slab(m.paver,[[0,0],...corner(),e,[-1.26,rearZ(-1.26)],[-1.26,-14.25],[-4.56,-14.25],[-4.56,-.68],[0,-.68]],grade,.253);
  for (const y of [second,third,fourth]) {
    const west=y===fourth?4.68:-1.26;
    const plan:Plan=[[y===fourth?22.35:30.62,0],...corner(),e,[west,rearZ(west)],[west,-14.25],
      [28.45,-14.25],[28.45,-9.28],[y===fourth?22.35:30.62,-9.28]];
    // The stair is open through all guest levels. Use the same aperture for
    // the roof of the short western bay where the rear wing steps back.
    slab(m.timber,plan,y,.236,[voidAtStairs]);
  }
  slab(m.soot,[[-1.26,rearZ(-1.26)],[4.679,rearZ(4.679)],[4.679,-14.25],[-1.26,-14.25]],fourth,.23);
  // The raised guest wing faces the restaurant. A small opening above the
  // bar is visible from the guest washroom, as in the east-west section.
  const restaurant:Plan=[[0,0],[22.35,0],[22.35,-7.16],[0,-7.16]];
  slab(m.timber,restaurant,southRoom,.253,[[[14.86,-5.25],[16.21,-5.25],[16.21,-4.28],[14.86,-4.28]]]);
  box(m.clear,15.535,southRoom-.083,-4.765,1.352,.017,.972);
  slab(m.soot,restaurant,southRoof,.226);
  slab(m.deck,[[22.35,0],...corner(),e,[4.68,rearZ(4.68)],[4.68,-14.25],[28.45,-14.25],
    [28.45,-9.28],[22.35,-9.28]],terrace,.342,[deckCut,skylight]);
}

function shutters(k:Hotel,f:Face,cuts:Opening[],indices:number[]) {
  const {box,beam,m}=k;
  for(const [idx,i] of indices.entries()){
    const [l,r,b,t]=cuts[i];
    const dir=idx%3===0?1:-1, w=r-l, h=t-b;
    const a=idx%2?.95:1.41, fold=at(f,dir===1?l:r,.032,dir*a);
    const n=Math.max(4,Math.round(w/.188));
    for(let j=0;j<n;j++) {
      box((i+j)%5===0?m.timber:m.walnut,dir*(j+.5)*w/n,(b+t)/2,0,w/n-.008,h-.008,.063,fold);
    }
    for(const y of [b+.165,t-.165]) {
      box(m.seam,dir*w*.5,y,-.036,w-.014,.048,.045,fold);
      beam(m.iron,[0,y-.063,0],[0,y+.063,0],.044,6,fold);
    }
  }
}

function backWing(k:Hotel) {
  const {m,wall,box}=k;
  const face=across(0,-14.25);
  const west:Opening[]=[
    [-.94,.39,grade,2.44,m.walnut],[1.42,2.8,grade,2.44,m.shadow],
    [3.88,4.58,grade,2.66],[-.25,.64,4.73,6.01,m.shadow],[2.71,3.59,4.7,6.22,m.room],
    [-.49,.56,7.826,9.4,m.shadow],[2.62,3.52,7.926,9.42,m.shadow],
  ];
  wall(face,-1.26,4.68,grade,fourth,.235,m.plaster,west,m.lime);
  const main:Opening[]=[
    [4.68,6.46,grade,2.67],[7.15,8.8,.86,2.51,m.shadow],[9.27,11.47,.97,2.48,m.shadow],
    [12.51,13.86,grade,2.48,m.walnut],[17.93,19.64,.91,2.4,m.shadow],[21.28,22.51,grade,2.68,m.shadow],
    [23.86,25.11,grade,2.44,m.walnut],[26.05,27.53,grade,2.49,m.shadow],
    [5.09,6.28,4.34,5.92,m.shadow],[7.19,9.31,3.97,6.21,m.room],
    [10.22,11.4,4.48,5.89,m.shadow],[12.86,14.02,4.14,5.49,m.shadow],
    [15.46,16.77,4.87,6.18,m.room],[18.47,19.67,4.52,6.2,m.shadow],
    [21.21,23.81,3.92,6.26,m.room],[25.31,27.06,4.67,6.22,m.shadow],
    [5.31,7.12,7.8,9.36,m.room],[10.21,11.17,8.09,9.13,m.shadow],[13.29,14.44,7.56,8.86,m.shadow],
    [15.49,17.01,8.17,9.46,m.shadow],[18.81,19.93,8.19,9.58,m.room],[22.02,24.58,7.49,9.81,m.shadow],
    [25.43,27.24,8.33,9.86,m.shadow],
    [5.53,8.15,10.98,13.32,m.shadow],[8.91,9.74,11.86,13.26,m.shadow],
    [10.95,11.86,11.54,12.92,m.room],[12.96,14.17,11.14,12.59,m.shadow],
    [15.12,17.61,10.99,13.36,m.room],[18.63,20.07,11.87,13.35,m.shadow],
    [21.47,22.99,12.01,13.37,m.room],[24.66,26.19,11.93,13.26,m.shadow],
  ];
  wall(face,4.68,28.45,grade,terrace,.244,m.plaster,main,m.lime);
  shutters(k,face,west,[4,5]);
  shutters(k,face,main,[2,8,10,12,14,17,20,22,24,25,27,28,30]);
  for(const [x,y,w] of [[1.71,fourth,5.96],[16.565,terrace,23.79]]) {
    box(m.iron,x,y-.044,-14.24,w,.065,.127);
    box(m.plaster,x,y+.168,-14.33,w,.312,.194);
  }
  // Kitchens, a service stair door and upper room returns are visible
  // from across the open patio, without turning its windows into entrances.
  box(m.lime,2.12,1.916,-17.28,6.26,3.371,5.246);
  box(m.lime,11.75,1.917,-17.38,12.54,3.359,5.344);
  box(m.walnut,5.21,1.432,-16.72,2.369,2.577,.136);
  box(m.soot,4.779,1.746,-15.63,.188,3.056,2.012);
  box(m.iron,5.829,1.387,-16.63,.029,.389,.041);
  const w=across(-1.26,0,pi/2);
  wall(w,rearZ(-1.26),-14.25,grade,fourth,.224,m.lime,[
    [-18.66,-17.24,4.5,6.283,m.shadow],[-16.7,-15.19,4.78,6.28,m.room],
    [-18.65,-17.22,7.92,9.75,m.shadow],[-16.74,-15.2,7.922,9.48,m.shadow],
  ]);
  box(m.plaster,4.78,(fourth+terrace)/2,-17.207,.2,terrace-fourth,5.93);
  const n=across(north[0],north[2],pi-Math.atan(.037));
  const split=(north[0]-4.68)*Math.hypot(1,.037);
  const northHoles:Opening[]=[];
  for(let j=0;j<8;j++) {
    const x=2.18+3.88*j;
    for(let i=1;i<=3;i++) if(i===3||j>=6)
      northHoles.push([x-.76,x+.76,grade+3.4*i+.88,grade+3.4*i+2.42,(j+i)%4?m.shadow:m.room,2]);
  }
  wall(n,0,split,grade,terrace,.22,m.render,northHoles,m.lime);
  wall(n,split,split+5.95,grade,fourth,.22,m.lime,[[split+2.58,split+3.96,8.13,9.5,m.shadow]]);
  box(m.soot,split*.5,terrace+.375,-.13,split,.82,.238,n);
  box(m.rust,split*.5,terrace+.833,-.131,split+.151,.086,.384,n);
  for (const x of [2.886,10.19,17.174,28.351]) box(m.soot,x,12.046,.059,.08,4.918,.113,n);
  box(m.iron,4.817,terrace+.336,-17.194,.14,.678,5.965);
  // The inner edge of the river wing is partly open on the ground floor.
  const e=across(28.45,-14.25,pi/2);
  wall(e,0,4.97,grade,terrace,.193,m.plaster,[
    [.03,1.422,grade,3.286,m.clear],[1.497,3.603,grade,3.286],[3.683,4.933,grade,3.286,m.clear],
    [.536,1.821,4.121,6.17,m.clear],[2.428,4.481,4.345,6.123,m.clear],
    [1.306,3.675,7.49,9.476,m.clear],[.649,1.662,11.813,13.426,m.clear],
  ]);
  // Secondary doors close behind the circulation zone on the upper floors.
  for (const y of [second,third,fourth]) {
    const left=y===fourth?4.85:-1.045;
    box(m.lime,(left+28.32)/2,y+1.571,-16.279,28.32-left,3.142,.19);
    for(const x of [6.24,12.79,19.51,25.24]) {
      box(m.seam,x,y+1.123,-16.125,1.07,2.245,.16);
      box(m.walnut,x,y+1.104,-16.019,.947,2.208,.076);
      box(m.bronze,x+.358,y+1.041,-15.957,.129,.036,.051);
      box(m.lamp,x-.671,y+1.844,-16.111,.078,.117,.147);
    }
    box(m.lime,left+.113,y+1.613,-15.31,.226,3.226,1.682);
  }
}

function diningReturn(k:Hotel) {
  const {m,wall,box}=k, f=across(22.35,-7.16,pi);
  const cuts:Opening[]=[
    [.49,3.48,.78,3.105,m.clear,2],[4.06,6.79,grade,3.12],
    [7.064,16.434,grade,3.193],[17.31,18.41,grade,2.726],[19.22,21.254,grade+.413,3.086,m.clear,2],
    [.817,2.298,5.28,6.49,m.shadow],[3.111,5.341,4.75,7.095,m.room],
    [6.239,7.451,5.371,6.751,m.shadow],[8.279,10.677,4.61,7.182,m.shadow],
    [11.868,13.216,4.581,7.088,m.room],[14.761,16.064,5.4,6.798,m.shadow],
    [17.147,18.387,5.327,6.546,m.shadow],[19.814,20.932,5.118,6.982,m.shadow],
  ];
  wall(f,0,22.35,grade,southRoof,.24,m.plaster,cuts,m.plaster);
  shutters(k,f,cuts,[7,9,11]);
  for(const x of [7.17,10.233,13.297,16.36]) {
    box(m.iron,x,1.749,.008,.156,3.012,.291,f);
    for(let j=0;j<5;j++) {
      const leaf=at(f,x+.041*j,.136,j%2?1.295:1.61);
      box(m.iron,.398,1.738,0,.811,2.983,.053,leaf);
      for(let i=0;i<4;i++) box(m.soot,.4,.67+i*.71,.036,.676,.623,.023,leaf);
    }
  }
  box(m.walnut,11.739,3.243,-.023,9.764,.134,.431,f);
  box(m.plaster,11.12,southRoof+.295,-.117,22.242,.593,.209,f);
  box(m.iron,11.132,southRoof+.612,-.111,22.29,.058,.267,f);
  const r=across(28.45,-9.28,pi);
  wall(r,0,6.1,grade,fourth,.34,m.plaster,[
    [1.41,3.386,grade,3.22],[1.443,3.37,8.416,9.49,m.clear,3],
  ],m.lime);
  wall(across(30.62,-9.28,pi),0,2.17,grade,fourth,.34,m.plaster,[[.04,2.079,grade,3.28],[.04,2.079,second,6.81],[.04,2.079,third,10.19]],m.lime);
  folded(k,across(28.45,-9.28,pi),0,6.1,fourth,terrace,m.plaster);
  for(const s of [-1,1]){
    const leaf=at(r,2.397+s*.944,-.17,s*1.463);
    // Hinged metal doors drawn into the courtyard.
    for(const x of [0,s*.936]) box(m.soot,x,1.72,0,.055,2.936,.078,leaf);
    for(const y of [.309,2.351,3.115]) box(m.soot,s*.467,y,0,.934,.061,.082,leaf);
    k.pane(m.clear,leaf,0,s*.936,.314,3.123,-.007);
    k.beam(m.soot,[0,.326,0],[s*.934,2.336,0],.028,4,leaf);
    k.beam(m.soot,[s*.935,.327,.002],[0,2.339,.002],.031,4,leaf);
  }
  box(m.lime,-4.405,1.763,-7.471,.301,3.21,13.672);
  box(m.iron,-4.411,3.392,-7.482,.427,.12,13.715);
  box(m.soot,-2.278,1.81,-.787,4.535,3.195,.251);
  box(m.seam,-2.27,1.57,-.64,3.516,2.704,.058);
  for(let j=0;j<9;j++) box(m.walnut,-3.936+.417*j,1.566,-.581,.398,2.65,.073);
  box(m.lime,-2.858,1.79,-14.247,3.464,3.117,.144);
}

export function openCourt(k:Hotel) {
  backWing(k); diningReturn(k);
  const {m,box,beam}=k;
  for(const x of [3.92,5.48]) box(m.lime,x,.258,-10.683,.137,.039,7.057);
  box(m.curb,4.7,.255,-10.688,1.39,.036,7.065);
  // The architect's plan plants the service side, leaving diners a diagonal
  // view to the shutters and an unobstructed east-west path through the yard.
  for(const [x,z] of [[.21,-13.17],[8.16,-13.26],[12.985,-13.21],[17.29,-13.177],[21.2,-13.028],[24.307,-13.131]]){
    box(m.soot,x,.433,z,.721,.404,.717);
    box(m.seam,x,.652,z,.669,.067,.664);
    const top=2.51+.26*Math.cos(x);
    beam(m.walnut,[x,.653,z],[x+.065,top,z-.069],.061,6);
    for(let i=0;i<7;i++) {
      const a=2.4*i+x, X=x+.489*Math.cos(a), Z=z+.477*Math.sin(a), Y=top-.128*(i%4);
      beam(m.walnut,[x+.036,1.575,z-.041],[X,Y,Z],.023,4);
      for(let j=0;j<8;j++) {
        const u=a+j*2.47,dx=.212*Math.cos(u),dz=.193*Math.sin(u);
        m.green.triangle([X,Y,Z],[X+dx-dz*.4,Y+.117,Z+dz+dx*.4],[X+dx*1.56,Y+.284+.118*(j%3),Z+dz*1.41]);
      }
    }
  }
  for(let j=0;j<5;j++){
    const x=7.28+3.086*j;
    box(m.iron,x,.253,-8.65,.222,.018,.219);
    box(m.lamp,x,.268,-8.65,.105,.014,.103);
  }
}
