import { localFace, type Face } from './space-shanghai-block';
import { both, cafe, east, gallery, north, rect, south, terrace, west, type Lounge, type Mat } from './space-shanghai-bund-yangpu-sound-kit';

const grid=[-9.04,-4.51,.02,4.58,9.08];
const head=3.30;

/** The three small south bays sit beside a much wider projecting corner.
 * The windows stop behind separate metal reveals. The lower street frontage
 * is recessed from the boxes above and the west end is open underneath. */
export function envelope(k:Lounge) {
  const {m,box,slab,plate,pane}=k;
  slab(m.tile,rect(-9.33,9.3,-4.38,3.13),cafe,.305);
  slab(m.chalk,rect(-13.63,9.61,-4.46,4.65),gallery-.084,.36,[rect(-8.94,-7.34,-2.83,2.22)]);
  slab(m.tile,rect(-13.61,9.59,-4.44,4.63),gallery,.088,[rect(-8.94,-7.34,-2.83,2.22)]);
  slab(m.dark,rect(-13.6,9.62,-4.43,4.64),terrace-.11,.286,[rect(-6.65,-.22,-3.76,-2.2)]);
  slab(m.deck,rect(-13.51,9.51,-4.33,4.54),terrace,.116,[rect(-6.65,-.22,-3.76,-2.2)]);
  // Lightly textured white steel posts and strip beams remain visible under
  // the old plates. The second-storey room keeps its inner concrete grid.
  for(const x of grid) {
    for(const z of [2.918,-4.115]) {
      box(m.chalk,x,(cafe+head)/2,z,.437,head-cafe+.052,.425);
      box(m.silver,x,cafe+.047,z,.452,.092,.442);
      if(z>0) {
        box(m.silver,x,2.746,3.157,.146,.128,.054);
        box(m.opal,x,2.758,3.187,.126,.087,.018);
      }
      // Keep the landing clear at the head of the west stair.
      if(x===grid[0]&&z<0)continue;
      box(m.concrete,x,5.696,z,.4,3.84,.394);
      box(m.gun,x,7.413,z,.433,.099,.423);
      box(m.silver,x,gallery+.066,z,.41,.129,.409);
    }
    box(m.chalk,x,3.282,-.56,.374,.253,7.41);
    if(x!==grid[0]){
      const rear=x===grid[1]?-2.126:-4.301;
      box(m.dark,x,7.412,(rear+4.514)/2,.18,.306,4.514-rear);
    }
  }
  function windows(f:Face,a:number,b:number,v:number,lo:number,hi:number,n:number,mullion:Mat,depth=.08,t=.043) {
    const length=b-a;
    pane(f,a,b,lo,hi,v);
    for(let i=0;i<=n;i++)plate(mullion,f,a+i*length/n,(lo+hi)/2,v,t,hi-lo+.017,depth);
    for(const y of [lo,hi])plate(mullion,f,(a+b)/2,y,v,length+.026,.058,depth+.008);
  }
  // The west stair is visible below the cantilever. On the south side there
  // is an open passage from the doorway beside the display to that stair.
  box(m.concrete,-9.184,1.952,-3.006,.225,2.781,2.582);
  windows(west,-1.722,2.725,9.165,cafe+.074,3.259,3,m.chalk);
  box(m.concrete,-6.009,1.944,2.9,2.793,2.789,.236);
  box(m.concrete,-7.303,1.933,-1.452,.126,2.769,5.305);
  box(m.concrete,-7.303,3.139,2.014,.126,.378,1.653);
  box(m.concrete,-4.534,1.942,-1.344,.147,2.762,5.808);
  box(m.chalk,-4.534,3.134,2.136,.19,.368,1.379);
  box(m.chalk,-4.535,1.8,1.487,.189,2.453,.071);
  box(m.chalk,-4.533,1.8,2.717,.192,2.456,.068);
  // The glass leaf is held flat against the inside jamb.
  windows(north,3.371,4.512,-1.533,cafe+.024,2.902,1,m.chalk,.057,.031);
  plate(m.silver,north,3.51,1.619,-1.5,.038,.321,.061);
  for(let i=1;i<=3;i++) {
    const a=grid[i]+.19,b=grid[i+1]-.19;
    windows(south,a,b,2.979,cafe+.039,3.264,i===2?2:5,i===2?m.gun:m.chalk,.083,i===2?.019:.056);
    if(i!==2){
      for(let n=1;n<5;n++){
        const x=a+(b-a)*n/5;
        box(m.silver,x,1.607,3.039,.022,.194,.05);
        for(const y of [.74,2.854])box(m.silver,x,y,3.033,.064,.063,.03);
      }
    }
  }
  box(m.concrete,6.824,.768,3.106,4.06,.386,.549);
  box(m.chalk,6.826,.979,3.138,4.154,.055,.612);
  // East doorway seen from the riverside. Two opened leaves flank the
  // threshold. No transparent geometry spans the 1.92 m clear opening.
  const entrance=.544;
  const lo=entrance-1.009,hi=entrance+1.009;
  windows(east,-2.834,lo,9.109,cafe+.047,3.251,2,m.chalk);
  windows(east,hi,3.984,9.109,cafe+.047,3.251,2,m.chalk);
  // The sidelights already supply the jambs of the transom. Additional
  // posts here would leave coincident end caps in the white metal batch.
  pane(east,lo,hi,2.919,3.251,9.109);
  for(const y of [2.919,3.251])plate(m.chalk,east,entrance,y,9.109,2.018,.058,.088);
  plate(m.chalk,east,entrance,3.085,9.109,.043,.334,.084);
  for(const s of both){
    const f=localFace(9.123,-(entrance+s*.991),s*.078);
    windows(f,0,.984,0,cafe+.025,2.867,1,m.chalk,.052,.044);
    for(const v of [-.06,.064])plate(m.silver,f,.847,1.636,v,.027,.414,.032);
    for(const y of [1.459,1.808])plate(m.silver,f,.847,y,0,.025,.033,.129);
  }
  // Rear wall: unbroken behind the stair, deep concrete returns on the
  // service side, alternating tall windows on the café side.
  box(m.concrete,-6.876,1.939,-4.208,4.609,2.758,.213);
  box(m.concrete,2.29,.777,-4.208,13.671,.432,.214);
  box(m.concrete,2.29,3.169,-4.208,13.672,.339,.214);
  for(let i=1;i<=3;i++){
    const x=(grid[i]+grid[i+1])/2;
    for(const s of both)box(m.concrete,x+s*1.571,1.997,-4.208,1.022,2.017,.214);
    windows(north,-x-1.067,-x+1.067,4.204,.975,3.018,2,m.silver,.105);
    box(m.silver,x,.987,-4.213,2.188,.053,.295);
  }

  // Recessed blue-grey mullions sit in front of steel fascias. The east
  // and west corners wrap, without a fake opaque image behind the glass.
  function frame(f:Face,a:number,b:number,v:number,n:number,edge=false) {
    const w=b-a,u=(a+b)/2;
    const sill=4.236,lintel=6.916;
    const start=edge?a+.014:a+.535;
    const end=b-.535;
    windows(f,start,end,v-.172,sill,lintel,n,m.dark,.139,.054);
    for(const y of [3.85,7.296])plate(m.gun,f,u,y,v-.16,w,.772,.284);
    for(const y of [sill-.03,lintel+.027])plate(m.dark,f,u,y,v-.03,w-.024,.117,.356);
    for(const y of [sill-.066,lintel+.066])plate(m.silver,f,u,y,v+.147,w-.037,.037,.045);
    for(const s of both) {
      if(s===-1&&edge)continue;
      const q=s===1?b:a;
      plate(m.gun,f,q-s*.259,5.572,v-.153,.518,2.682,.311);
      plate(m.dark,f,q-s*.51,5.576,v-.044,.074,2.74,.292);
      plate(m.chalk,f,q-s*.139,5.657,v+.119,.279,4.553,.359);
    }
    for(const y of [3.472,7.834])plate(m.chalk,f,u,y,v+.114,w,.271,.378);
    for(let i=1;i<n;i++){
      const q=start+(end-start)*i/n;
      for(const y of [3.871,7.31])plate(m.dark,f,q,y,v-.009,.014,.527,.02);
      for(const y of [3.472,7.834])plate(m.silver,f,q,y,v+.305,.011,.261,.009);
    }
  }
  // Four individual rectangular volumes. The seams are shadow gaps,
  // backed by steel, rather than glass painted onto a box.
  const sections=[[-13.58,-4.918,7],[-4.746,-.392,3],[-.224,4.539,3],[4.709,9.612,3]];
  sections.forEach(([a,b,n],j)=>{
    frame(south,a,b,4.617,n,!j);
    if(j)box(m.dark,a-.082,5.654,4.419,.182,4.521,.309);
  });
  windows(west,-4.127,4.463,13.535,4.21,6.944,7,m.dark,.136);
  for(const y of [3.85,7.296])box(m.gun,-13.47,y,.103,.295,.776,8.912);
  for(const y of [3.472,7.834])box(m.chalk,-13.632,y,.093,.35,.27,9.007);
  for(const y of [4.203,6.966])box(m.dark,-13.573,y,.128,.31,.102,8.764);
  windows(east,-2.728,4.08,9.427,4.212,6.948,6,m.dark,.128);
  for(const y of [3.85,7.296])box(m.gun,9.424,y,-.629,.311,.774,7.312);
  for(const y of [4.202,6.971])box(m.dark,9.53,y,-.696,.282,.113,6.984);
  box(m.gun,9.417,5.697,-4.224,.39,4.399,.332);
  box(m.chalk,9.44,5.66,3.577,.377,4.568,1.758);
  box(m.chalk,9.442,5.65,-4.375,.38,4.54,.111);
  box(m.gun,-2.093,3.99,-4.285,22.94,.475,.265);
  box(m.gun,-2.092,7.328,-4.286,22.941,.813,.265);
  box(m.chalk,-2.068,7.837,-4.41,23.107,.27,.227);
  for(const [a,b] of [[-13.493,-9.15],[-6.849,-2.758],[-.294,3.802],[5.404,9.232]]) {
    windows(north,-b,-a,4.276,4.191,6.958,3,m.gun,.158);
  }
  for(const [a,b] of [[-9.187,-6.81],[-2.798,-.251],[3.758,5.45]]) {
    box(m.gun,(a+b)/2,5.583,-4.287,b-a,2.783,.269);
    box(m.concrete,(a+b)/2,5.583,-4.127,b-a-.027,2.731,.07);
  }
}

export function stairsAndDeck(k:Lounge) {
  const {m,bar,box,rail,plate,pane}=k;
  // A concrete stair behind the west glass turns onto a passage along the
  // back of the gallery. The second stair runs in the other axis to the deck.
  const x=-8.14,step=.28,rise=(gallery-cafe)/18;
  for(let j=0;j<18;j++){
    const z=2.211-(j+.5)*step,y=cafe+(j+1)*rise;
    box(m.umber,x,y-.121,z,1.448,.208,.2798);
    box(m.ash,x,y-.021,z+.006,1.458,.041,.295);
    box(m.silver,x,y-.014,z+.152,1.462,.017,.008);
  }
  for(const s of both){
    const xx=x+s*.71;
    bar(m.umber,[xx,cafe+.024,2.254],[xx,gallery-.116,-2.827],.12,4,.258);
    bar(m.ash,[xx,cafe+1.024,2.262],[xx,gallery+.975,-2.822],.056,8);
    if(s===1)continue;
    for(let i=0;i<=6;i++){
      const z=2.19-i*.829,y=cafe+(i*3+1)*rise;
      bar(m.umber,[xx,y-.132,z],[xx,y+.912,z],.052);
    }
    for(let i=1;i<7;i++)bar(m.umber,[xx,cafe+.036+i*.134,2.232],[xx,gallery-.065+i*.134,-2.813],.027);
  }
  for(const side of [-8.984,-7.302])rail(west,-2.803,2.24,-side,gallery,1.104,true);
  rail(south,-8.948,-7.341,2.261,gallery,1.104,true);
  const start=-.211,end=-6.651,H=terrace-gallery,tread=(start-end)/23;
  for(let j=0;j<23;j++){
    const X=start-tread*(j+.5),y=gallery+H*(j+1)/23;
    box(m.gun,X,y-.041,-2.98,tread+.004,.082,1.368);
    box(m.silver,X+tread/2-.012,y-.012,-2.98,.023,.038,1.369);
    for(const dz of [-.05,.018,.085])box(m.dark,X+dz,y+.001,-2.98,.014,.006,1.339);
  }
  for(const s of both) {
    const z=-2.98+s*.675;
    bar(m.dark,[start,gallery+.063,z],[end,terrace-.092,z],.118,4,.193);
    bar(m.dark,[start,gallery+1.126,z],[end,terrace+.976,z],.063,8);
    for(const y of [.286,.543,.796])bar(m.gun,[start,gallery+y,z],[end,terrace+y-.145,z],.026,6);
    for(let i=0;i<=8;i++) {
      const p=i/8,X=start+(end-start)*p,y=gallery+(H-.145)*p;
      bar(m.dark,[X,y+.033,z],[X,y+1.125,z],.049);
    }
    // Narrow infills between stringers and guard. Keep the exit at the
    // west end entirely open so that the terrace is reachable on foot.
    rail(south,-6.657,-.201,z+s*.114,terrace,1.104,true);
  }
  rail(east,2.222,3.752,-.16,terrace,1.104,true);
  const left=-13.292,right=9.299,front=4.261,back=-4.079;
  for(const z of [front,back]) {
    const v=z>0?4.427:-4.214;
    box(m.chalk,-1.986,terrace+.089,v,23.019,.18,.294);
    rail(south,left,right,z,terrace,1.097,z<0);
  }
  for(const X of [left,right]){
    box(m.chalk,X+(X>0?.12:-.12),terrace+.087,.114,.269,.177,8.377);
    rail(west,back+.05,front-.05,-X,terrace,1.097,true);
  }
  // The top photo shows a black fine secondary rail on the waterfront side
  // and a clear pane to the west. Add kick plates at the timber expansion joint.
  for(const x of [-11.646,-6.897,4.74]) {
    const a=x===-6.897?-2.089:-4.016;
    box(m.silver,x,terrace+.006,(a+4.172)/2,.046,.012,4.172-a);
  }
  for(const z of [-3.922,4.064])for(const x of [-12.881,-8.753,-4.491,-.133,4.627,8.806]){
    plate(m.dark,south,x,terrace+.106,z,.11,.221,.087);
    pane(south,x-.041,x+.041,terrace+.116,terrace+.187,z+.045,m.warm);
  }
}
