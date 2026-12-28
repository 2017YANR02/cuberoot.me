import * as THREE from 'three';
import { localFace, wordmark } from './space-shanghai-block';
import { both, cafe, east, south, type Lounge } from './space-shanghai-bund-yangpu-sound-kit';

// The bar faces the eastern doors. The concrete end rises in a curved back
// from the timber seat to the chilled display, following the design study.
export function coffeeBar(k:Lounge) {
  const {m,g,box,bar,plate,pane,drum,pot}=k;
  const side=new THREE.Shape().moveTo(-1.879,cafe).lineTo(-1.878,1.615)
    .lineTo(-.609,1.616).bezierCurveTo(-.086,1.616,-.025,1.043,.646,1.043)
    .lineTo(1.369,1.043).lineTo(1.369,cafe).closePath();
  g.add(new THREE.ExtrudeGeometry(side,{depth:.165,bevelEnabled:false,curveSegments:11})
    .rotateY(-Math.PI/2),m.concrete,[3.719,0,0]);
  box(m.concrete,.641,.801,1.308,5.91,.467,.295);
  box(m.ash,.652,1.053,1.324,5.916,.052,.415);
  box(m.ash,2.884,1.068,.932,1.329,.077,.732);
  box(m.gun,2.996,.792,-.726,1.176,.461,2.518);
  for(const z of [-1.432,-.636,.203]) {
    box(m.dark,3.589,.817,z,.054,.391,.765);
    box(m.silver,3.623,.939,z,.023,.021,.457);
  }
  // Illuminated cold case on the river face with two tiers of small plates.
  box(m.silver,3.093,1.267,.508,.997,.44,.153);
  box(m.dark,3.092,1.611,.049,1.184,.072,1.121);
  pane(south,2.535,3.589,1.087,1.579,.611);
  pane(east,-.612,.556,1.093,1.575,3.561);
  for(const x of [2.56,3.554])box(m.gun,x,1.342,.617,.037,.552,.048);
  box(m.warm,3.061,1.567,.471,.918,.021,.053);
  for(const y of [1.092,1.331]){
    box(m.chalk,3.054,y,.269,1.009,.026,.624);
    for(let i=0;i<3;i++){
      const x=2.749+i*.301;
      drum(m.chalk,x,y+.019,.324,.119,.02,.123,10);
      drum(i===0?m.umber:m.ash,x,y+.073,.329,.081,.093,.077,8);
      drum(i===0?m.crimson:m.chalk,x,y+.124,.329,.078,.014,.078,8);
    }
  }
  const coffee=1.607;
  box(m.ash,2.781,1.537,-1.267,1.571,.153,1.785);
  box(m.silver,2.733,coffee+.045,-1.224,.738,.088,1.102);
  box(m.gun,2.714,coffee+.332,-1.434,.693,.302,.577);
  box(m.silver,2.718,coffee+.481,-1.434,.747,.054,.596);
  box(m.dark,2.713,coffee+.333,-1.128,.591,.195,.038);
  for(const x of [2.491,2.736,2.944]) {
    drum(m.silver,x,coffee+.189,-1.042,.062,.099,.064);
    bar(m.dark,[x,coffee+.194,-1.043],[x+.026,coffee+.191,-.884],.026,8);
    drum(m.chalk,x,coffee+.55,-1.361,.036,.086,.048,10);
    drum(m.umber,x,coffee+.593,-1.361,.044,.006,.043,10);
    g.add(new THREE.TorusGeometry(.027,.006,4,8),m.chalk,[x+.047,coffee+.554,-1.358]);
  }
  // Grinder, point of sale, kraft cups and the weighing counter.
  box(m.dark,2.069,1.753,-1.314,.234,.292,.303);
  drum(m.silver,2.065,1.907,-1.287,.083,.134,.143,10);
  drum(m.iron,2.065,2.017,-1.287,.143,.111,.134,12);
  drum(m.dark,2.065,2.081,-1.287,.151,.019,.149,12);
  box(m.gun,3.362,1.693,-.087,.223,.093,.185);
  bar(m.silver,[3.362,1.705,-.078],[3.318,1.917,-.078],.064);
  const screen=new THREE.BoxGeometry(.052,.276,.449).rotateZ(.176);
  g.add(screen,m.dark,[3.324,1.927,-.079]);
  const glow=new THREE.BoxGeometry(.008,.233,.406).rotateZ(.176);
  g.add(glow,m.blue,[3.357,1.932,-.079]);
  for(const z of [-1.231,-.979,-.705]) {
    drum(m.ash,3.339,1.763,z,.051,.302,.073,9);
    for(let j=0;j<4;j++)drum(m.chalk,3.34,1.824+j*.028,z,.072,.011,.073,9);
  }
  // Service benches retain a gap on the west so the barista can enter.
  box(m.gun,.546,1.006,-3.697,5.518,.898,.661);
  box(m.chalk,.537,1.476,-3.688,5.613,.072,.716);
  for(let i=0;i<8;i++){
    const x=-1.851+i*.684;
    box(i===1?m.dark:m.silver,x,1.011,-3.348,.663,.796,.041);
    box(m.gun,x,1.283,-3.313,.43,.032,.043);
    if(i===1)for(let j=0;j<5;j++)box(m.silver,x,.795+j*.082,-3.312,.556,.019,.018);
  }
  box(m.warm,.517,1.681,-3.955,5.457,.032,.062);
  for(const x of [-1.531,.962]) {
    box(m.silver,x,1.526,-3.609,.763,.027,.416);
    box(m.gun,x,1.543,-3.613,.68,.019,.347);
    bar(m.silver,[x,1.502,-3.867],[x,1.85,-3.866],.042,8);
    bar(m.silver,[x,1.846,-3.866],[x,1.846,-3.598],.045,8);
    drum(m.silver,x,1.808,-3.588,.022,.106,.022,8);
  }
  for(const x of [2.04,2.239,2.43,2.651,2.837,3.052]){
    drum(m.blue,x,1.601,-3.742,.058,.182,.056,8);
    drum(m.silver,x,1.699,-3.742,.061,.014,.061,8);
  }
  pot(-1.941,1.514,-3.787,.143);
  // Four metal rods keep a safety gap to the hot machinery.
  for(const z of [-.621,-1.872]) {
    plate(m.iron,east,-z,1.344,2.141,.042,.609,.044);
  }
}

export function merchandise(k:Lounge) {
  const {m,font,g,batch,box,bar,plate,pot}=k;
  // Plywood pegboard, removable rails and light perforations. Each aperture
  // is a recessed-looking dark hexagon, not a high-poly drilled cylinder.
  const surface=-4.322;
  box(m.ash,surface-.045,1.797,-.941,.081,2.157,4.592);
  const holes=batch(m.umber);
  for(let i=0;i<29;i++)for(let j=0;j<14;j++) {
    const z=-3.11+.153*i,y=.839+.147*j;
    const pt=(a:number)=>east(-z+.014*Math.cos(a),y+.014*Math.sin(a),surface+.002);
    for(let s=0;s<4;s++)holes.triangle(pt(0),pt((s+1)*Math.PI/3),pt((s+2)*Math.PI/3));
  }
  for(let j=0;j<=4;j++){
    const z=-3.237+j*1.142;
    bar(m.silver,[-3.848,.61,z],[-3.848,3.341,z],.023,6);
    bar(m.silver,[-4.416,2.894,z],[-3.836,2.894,z],.031,6);
    if(!j||j===4)continue;
    box(m.chalk,-4.106,1.083,z,.409,.033,1.102);
  }
  box(m.ash,-4.062,.779,-.951,.591,.097,4.61);
  // Soft bags hang by slim loops and have a second visible, shallower seam.
  for(let j=0;j<5;j++){
    const z=-2.925+j*.916;
    const y=j===2?2.135:2.453;
    const paint=j===2?m.ash:j%2?m.chalk:m.tile;
    bar(m.umber,[-4.321,y+.226,z],[-4.029,y+.226,z],.025,8);
    box(paint,-4.115,y,z,.169,.326,.392);
    box(m.umber,-4.022,y-.119,z,.012,.014,.371);
    for(const s of both)bar(m.iron,[-4.026,y+.087,z+s*.087],[-4.026,y+.228,z+s*.044],.019,6);
    bar(m.iron,[-4.026,y+.226,z-.05],[-4.026,y+.226,z+.05],.021,6);
    if(j===1||j===3) {
      plate(j===1?m.blue:m.crimson,east,-z,y-.005,-4.023,.106,.09,.018);
    }
  }
  for(const z of [-2.753,-2.436,-.906,-.603,.22,.497,.796]) {
    bar(m.ash,[-4.332,1.856,z],[-4.103,1.856,z],.042,6);
    bar(m.dark,[-4.117,1.859,z],[-4.117,1.588,z],.012);
    box(z<-.9?m.blue:m.gun,-4.111,1.683,z,.043,.132,.124);
    g.add(new THREE.TorusGeometry(.038,.007,4,9).rotateY(Math.PI/2),m.silver,[-4.113,1.563,z]);
  }
  // Stacked aluminium cases beside the glass vestibule.
  const x=-3.801,z=1.005;
  for(let i=0;i<3;i++){
    const y=.95+i*.221;
    box(m.silver,x,y,z,.361,.207,.526);
    for(const t of both){
      box(m.chalk,x,y+t*.087,z,.369,.018,.535);
      box(m.gun,x+.187,y+.023,z+t*.126,.024,.046,.037);
      box(m.dark,x+.202,y+.024,z+t*.126,.009,.024,.021);
    }
    bar(m.dark,[x-.085,y+.017,z+.283],[x+.084,y+.017,z+.283],.024);
  }
  pot(-3.76,1.501,1.044,.158);
  // Shallow clear vinyl notices suspended from the case uprights.
  const letters=['Sport','Gallery','Lifestyle','Music'];
  letters.forEach((text,i)=>wordmark(g,east,font,text,[1.544,2.493-i*.174,-3.898],text.length*.089,.132,m.chalk,
    {weight:0,depth:.006,curveSegments:2}));
  // A freestanding shelf at the end of the cabinet.
  box(m.umber,-3.947,.929,-2.312,.338,.184,.767);
  for(let j=0;j<7;j++)box([m.sky,m.chalk,m.red][j%3],-3.941,1.272,-2.646+j*.082,.18,.347+.06*Math.cos(j),.06);
  pot(-3.873,.836,-3.001,.109);
}

export function loungeChairs(k:Lounge) {
  const {m,box,bar,batch,drum,plate,pot}=k;
  // A tubular folding frame with the alternating blue stripes and wooden
  // arm rests visible from the riverside. Cloth follows the rake of the back.
  function chair(x:number,z:number,rotation:number){
    const f=localFace(x,z,rotation);
    for(const s of both) {
      const u=.247*s;
      const metal=batch(m.silver);
      metal.chain([f(u,cafe+.027,.344),f(u,cafe+.308,-.181),f(u,cafe+.788,-.341),
        f(u,cafe+.844,-.344),f(.213*s,cafe+.867,-.344)],.026,6);
      metal.chain([f(u,cafe+.036,-.329),f(u,cafe+.353,.212),f(u,cafe+.533,.211)],.021,6);
      bar(m.silver,f(u,cafe+.353,.21),f(u,cafe+.379,-.197),.024,6);
      plate(m.umber,f,u,cafe+.548,-.016,.047,.033,.469);
      for(const v of [-.331,.336])plate(m.dark,f,u,cafe+.023,v,.046,.044,.058);
    }
    bar(m.silver,f(-.214,cafe+.867,-.344),f(.214,cafe+.867,-.344),.027,6);
    for(let i=0;i<15;i++){
      const mat=batch([m.blue,m.blue,m.sky,m.chalk,m.blue][i%5]);
      const a=-.231+i*.0308,b=a+.03081;
      const c=cafe+.37;
      mat.quad(f(a,c,-.218),f(a,cafe+.849,-.339),f(b,cafe+.849,-.339),f(b,c,-.218));
      mat.quad(f(b,c,-.225),f(b,cafe+.849,-.346),f(a,cafe+.849,-.346),f(a,c,-.225));
      mat.quad(f(b,c,.241),f(b,c,-.216),f(a,c,-.216),f(a,c,.241));
    }
  }
  // Maintain a generous path from the entrance to the bar, south and west
  // of the display, returning to the stair beside the cases.
  for(let i=0;i<3;i++)chair(5.462+i*1.276,1.733+.071*Math.cos(i),.093*i-.115);
  for(const x of [6.12,7.397]){
    drum(m.silver,x,cafe+.029,1.923,.162,.044,.149);
    bar(m.silver,[x,cafe+.028,1.923],[x,cafe+.584,1.923],.043,8);
    drum(m.ash,x,cafe+.583,1.923,.237,.031,.228,16);
    drum(m.chalk,x,cafe+.615,1.913,.071,.023,.075,10);
    drum(m.chalk,x,cafe+.68,1.909,.038,.109,.05,10);
    drum(m.umber,x,cafe+.736,1.909,.046,.007,.043,10);
  }
  for(const x of [-3.962,-3.678,-2.564])pot(x,cafe,2.686,.117+(x+4)*.047);
  // The common work table is on the northern side of the east entrance.
  box(m.ash,6.727,cafe+.729,-2.684,2.688,.084,.758);
  for(const s of both){
    box(m.umber,6.727+s*.956,cafe+.35,-2.684,.11,.698,.654);
    for(const x of [5.943,6.797,7.609]){
      const z=-2.684+s*.718;
      drum(m.ash,x,cafe+.441,z,.186,.044,.203,10);
      bar(m.gun,[x,cafe+.034,z],[x,cafe+.435,z],.046,6);
      drum(m.silver,x,cafe+.026,z,.133,.042,.137,9);
    }
  }
  pot(7.646,cafe+.771,-2.732,.128);
  for(let i=0;i<3;i++)box(i===0?m.sky:i===1?m.chalk:m.blue,5.719,cafe+.784+i*.024,-2.665,.241,.026,.329);
}
