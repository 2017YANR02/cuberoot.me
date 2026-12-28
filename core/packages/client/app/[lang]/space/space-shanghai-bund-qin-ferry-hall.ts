import { localFace, type Face } from './space-shanghai-block';
import { front, pair, rect, street, type FerryKit } from './space-shanghai-bund-qin-ferry-kit';
import { print } from './space-shanghai-bund-qin-ferry-signs';

function ticketWindow(k:FerryKit) {
  const {box,m,pane,plate,bar}=k;
  const x=-4.262;
  box(m.white,x,.775,-7.696,3.12,1.026,.176);
  for(const s of pair)box(m.white,x+s*1.452,2.305,-7.697,.226,2.113,.198);
  box(m.white,x,3.332,-7.699,3.114,1.135,.209);
  box(m.iron,x,1.298,-7.766,2.853,.083,.568);
  box(m.dark,x,2.042,-7.584,.055,1.494,.07);
  pane(front,-x-1.355,-x+1.355,1.431,2.814,7.59);
  box(m.navy,x,3.486,-7.855,2.754,.686,.119);
  box(m.amber,x,3.151,-7.928,2.746,.062,.024);
  print(k,front,m.trim,'售票处',-x,3.597,7.935,1.476,.267);
  print(k,front,m.trim,'TICKETS',-x,3.328,7.936,1.16,.117);
  bar(m.navy,[x,3.148,-7.805],[x,2.826,-8.331],3.27,.041);
  const f=localFace(x,-8.328,Math.PI);
  plate(m.navy,f,0,2.781,0,3.28,.169,.067);
  print(k,f,m.trim,'SHANGHAI FERRY',0,2.785,.044,1.339,.094);
  for(const s of pair) {
    box(m.dark,x+s*.656,1.923,-6.579,.619,.41,.059);
    box(m.steel,x+s*.656,1.563,-6.615,.082,.322,.082);
    box(m.black,x+s*.736,1.418,-7.925,.161,.186,.058);
    box(m.trim,x+s*.736,1.429,-7.959,.122,.117,.014);
    box(m.green,x+s*.734,1.518,-7.967,.107,.012,.013);
    box(m.zinc,x+s*1.147,1.516,-7.858,.084,.414,.114);
    box(m.black,x+s*1.147,1.724,-7.87,.148,.105,.164);
    for(let i=-1;i<=1;i++)box(m.steel,x+s*1.147+i*.033,1.721,-7.956,.012,.066,.018);
  }
  box(m.wall,x,1.26,-6.67,2.963,.12,1.902);
  box(m.wall,x,2.06,-4.114,3.19,3.643,.178);
  box(m.white,-2.764,2.094,-5.912,.169,3.654,3.622);
  box(m.lamp,x,3.797,-6.399,1.572,.037,.268);
}

function reader(k:FerryKit,x:number) {
  const {box,m}=k;
  box(m.iron,x,street+.075,-5.287,.243,.151,1.488);
  box(m.steel,x,street+.527,-5.297,.22,.892,1.474);
  box(m.navy,x,street+.972,-5.305,.257,.077,1.518);
  box(m.iron,x,street+1.044,-5.819,.211,.087,.404);
  box(m.black,x,street+1.104,-5.876,.173,.043,.216);
  box(m.green,x,street+1.13,-5.923,.111,.02,.059);
  box(m.dark,x,street+.824,-6.066,.177,.232,.091);
  for(const d of pair) k.bar(m.green,[x-d*.057,street+.848,-6.116],[x,street+.899,-6.117],.024);
  box(m.iron,x,street+.471,-6.079,.137,.306,.034);
  box(m.amber,x,street+.472,-6.111,.075,.112,.033);
  for(const d of pair){
    box(m.dark,x+d*.119,street+.595,-5.212,.016,.491,.734);
    box(m.sky,x+d*.135,street+.595,-5.215,.014,.371,.647);
  }
}

function seats(k:FerryKit,f:Face,n:number) {
  const {m,plate,bar}=k;
  for(const x of [-.224*n,.224*n]){
    bar(m.steel,f(x,street,.16),f(x,street+.406,.16),.057);
    plate(m.iron,f,x,street+.023,.155,.111,.041,.571);
    bar(m.steel,f(x,street+.432,.362),f(x,street+.654,.293),.036);
    plate(m.steel,f,x,street+.66,.145,.057,.041,.374);
  }
  plate(m.iron,f,0,street+.327,.155,n*.528,.074,.135);
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*.547;
    plate(m.steel,f,x,street+.433,.16,.521,.049,.437);
    plate(m.steel,f,x,street+.684,-.037,.518,.444,.055);
    for(let j=0;j<5;j++)plate(m.iron,f,x,street+.534+j*.068,-.005,.369,.009,.014);
    plate(m.navy,f,x,street+.905,-.036,.415,.054,.061);
  }
}

export function waitingHall(k:FerryKit) {
  const {m,box,slab,guard,disk}=k;
  slab(m.tile,rect(-5.802,5.78,-7.79,7.745),street,.442);
  slab(m.stone,rect(-11.974,11.279,-16.312,-7.79),street,.381);
  slab(m.tile,rect(5.78,10.001,-7.79,7.745),street,.401);
  slab(m.stone,rect(-11.974,-5.802,-7.79,7.745),street,.431);
  for(const s of pair){
    const x=s*5.716;
    box(m.white,x,2.138,-.01,.24,3.702,15.574);
    box(m.wall,x-s*.132,.888,.035,.086,1.293,15.409);
    box(m.iron,x-s*.149,.358,.033,.101,.17,15.466);
    box(m.amber,x-s*.173,1.474,.033,.036,.073,15.474);
    const side=localFace(s*5.176,.977,s*Math.PI*.5);
    seats(k,side,7);
    for(const z of [-4.068,4.313,7.368]){
      box(m.white,x+s*.308,2.117,z,.549,3.773,.527);
      box(m.iron,x+s*.308,.345,z,.577,.172,.555);
    }
    box(m.iron,6.98+s*.836,2.12,-4.239,.171,3.689,.184);
    box(m.white,6.98+s*.836,3.608,-4.238,.217,.72,.213);
    guard([[6.98+s*.882,street,-5.193],[6.98+s*.882,street,-2.12]],m.zinc,.942);
  }
  ticketWindow(k);
  box(m.white,4.712,2.094,-6.67,1.916,3.616,2.097);
  for(const x of [-2.371,-1.186,0,1.539,3.272])reader(k,x);
  for(const x of [-1.824,-.596,.771,2.406]){
    box(m.amber,x,street+.004,-6.586,.694,.008,.057);
    box(m.steel,x,street+.009,-4.193,.713,.014,.089);
    for(let j=0;j<5;j++)box(m.dark,x-.223+j*.109,street+.019,-4.19,.025,.009,.071);
  }
  const signY=3.44;
  box(m.navy,.513,signY,-4.876,5.942,.423,.088);
  for(const x of [-2.126,3.14])box(m.iron,x,3.784,-4.876,.029,.341,.037);
  print(k,front,m.trim,'ENTRANCE',1.171,signY,4.931,1.607,.138);
  print(k,front,m.trim,'BIKES',-2.039,signY,4.932,.883,.138);
  for(const z of [-3.653,.166,3.296,6.838]){
    box(m.wall,.031,3.866,z,11.33,.264,.354);
    for(const x of [-3.683,-.1,3.597]){
      box(m.zinc,x,3.705,z,1.495,.062,.301);
      box(m.lamp,x,3.669,z,1.416,.024,.247);
    }
  }
  for(const s of pair){
    for(const z of [4.684,6.936]){
      box(m.white,s*2.698,2.064,z,.288,3.663,.287);
      box(m.zinc,s*2.698,.721,z,.32,.934,.324);
    }
    guard([[s*2.693,street,3.776],[s*2.693,street,7.665]],m.steel,.999,1.27);
    for(const z of [-1.79,2.231,5.966]){
      const x=s*2.733;
      disk(m.iron,x,street+.074,z,.092,.146);
      disk(m.steel,x,street+.494,z,.032,.881);
      disk(m.red,x,street+.96,z,.052,.126);
    }
    box(m.navy,s*4.184,2.99,5.227,1.968,.408,.122);
    print(k,front,m.trim,'其秦线',-s*4.184,2.994,-5.155,1.087,.241);
    for(const u of [3.352,4.986])box(m.dark,s*u,3.421,5.222,.028,.532,.033);
    box(m.red,s*5.214,.746,4.978,.347,.936,.907);
    box(m.trim,s*5.027,.771,4.978,.032,.127,.505);
    const notice=localFace(s*5.582,2.416,s*Math.PI/2);
    k.plate(m.steel,notice,0,2.414,.051,3.89,1.466,.097);
    k.plate(m.navy,notice,0,2.426,.108,3.807,1.348,.03);
    print(k,notice,m.trim,'SHANGHAI FERRY',0,2.923,.134,1.835,.112);
    for(let j=-2;j<=2;j++){
      const u=j*.714;
      k.plate(m.wall,notice,u,2.327,.136,.661,.915,.017);
      k.plate(j===0?m.red:m.sky,notice,u,2.661,.155,.527,.121,.024);
      for(let line=0;line<5;line++)k.plate(m.iron,notice,u,2.174+line*.079,.151,.483,.015,.011);
    }
    for(let j=0;j<6;j++)box(m.amber,s*2.478,street+.004,-3.318+j*1.751,.044,.007,.904);
    for(const z of [-2.689,2.823,6.297]){
      const x=s*1.396;
      box(m.trim,x,street+.004,z,.091,.008,.516);
      for(const d of pair)k.bar(m.trim,[x+d*.201,street+.006,z+.163],[x,street+.006,z+.389],.091,.008);
    }
  }
  guard([[8.668,street,-7.576],[8.668,street,-.47]],m.iron,1.002);
  box(m.navy,6.99,3.372,-4.267,1.635,.448,.154);
  print(k,front,m.trim,'EXIT',-6.992,3.374,4.353,1.093,.214);
  // The accent bands sit above the old road and mark the queue at the doors.
  for(const x of [-2.589,3.597,6.109,7.897]) {
    box(m.zinc,x,.473,-10.618,.048,.049,3.636);
    for(let i=0;i<15;i++)box(m.zinc,x,.832,-12.336+i*.245,.024,.73,.023);
    for(const z of [-12.336,-8.921])box(m.steel,x,.755,z,.059,.909,.063);
    box(m.steel,x,1.196,-10.617,.061,.079,3.674);
    for(const z of [-12.326,-8.986])box(m.iron,x,.331,z,.413,.128,.237);
  }
  for(const x of [-8.635,10.473]) k.plant(x,street,-8.719,.57);
  for(let j=0;j<8;j++)box(m.zinc,-7.417+j*.35,.275,-13.545,.024,.008,.838);
}
