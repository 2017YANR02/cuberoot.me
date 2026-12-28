import * as THREE from 'three';
import { apartment38, both, clear, pi } from './space-shanghai-bund-palace-residence-plan';
import { type House, type Mat, oval, soft } from './space-shanghai-bund-palace-residence-kit';
import { barrel, book, drawers, loungeChair, mug, pendant, sketchbook, taskLight } from './space-shanghai-bund-palace-residence-objects';

function bed(k:House) {
  const {m,round,box,add,post}=k;
  // The bed lies across the wing, with its head at the solid party wall.
  // A continuous upper sheet folds over the mattress edge on three sides.
  const x=15.298,z=-1.904;
  box(m.teak,x,.113,z,1.991,.216,1.529);
  round(m.oak,x,.222,z,2.152,.084,1.711,.038);
  round(m.ivory,x,.361,z,2.069,.214,1.586,.074);
  round(m.leather,16.406,.635,z,.144,1.191,1.827,.064);
  const quilt=new THREE.PlaneGeometry(1,1,24,26).rotateX(-pi/2);
  const points=quilt.attributes.position;
  for(let i=0;i<points.count;i++){
    const u=points.getX(i)*2,v=points.getZ(i)*2;
    const drop=Math.max(0,Math.abs(v)-.818)/.182, end=Math.max(0,-u-.82)/.18;
    const hem=drop*drop+end*end;
    const fold=.013*Math.cos(16*u+6*v)+.007*Math.sin(36*v+4*u)+.006*Math.cos(v*8-u*9);
    const p=x-.221+.913*u+.121*end**2;
    const y=.556-.199*drop**2-.144*end**2+fold*(1-.29*hem);
    const q=z+.994*v-.13*drop**2*Math.sign(v)+.008*hem*Math.cos(29*u);
    points.setXYZ(i,p,y,q);
  }
  quilt.computeVertexNormals();
  add(m.linen,quilt);
  for(const s of both) {
    round(m.linen,16.003,.589,z+s*.376,.537,.226,.727,.108,.099*s);
    round(m.paper,16.133,.69,z+s*.382,.287,.292,.669,.111,-.076*s);
  }
  round(m.moss,15.561,.581,z,.409,.049,1.645,.022);
  box(m.oak,16.07,.242,-3.088,.626,.49,.441);
  box(m.ash,15.74,.298,-3.088,.028,.246,.414);
  post(m.brass,16.054,-3.084,.486,.513,.109,.109,12);
  post(m.iron,16.054,-3.084,.502,.859,.013,.012,8);
  post(m.lamp,16.054,-3.084,.785,1.031,.139,.112,12);
  k.pool(16.054,.776,-3.081);
  // These items leave the route alongside the bed clear.
  for(const z of [-3.126,-.718]) {
    box(m.steel,16.58,.772,z,.03,.102,.275);
    for(const side of both)box(m.ivory,16.557,.771,z+side*.068,.019,.081,.102);
    for(const u of [-.026,.026])box(m.iron,16.543,.774,z+.068+u,.011,.037,.008);
  }
  box(m.teak,16.509,1.264,-1.893,.155,.076,1.792);
  box(m.brass,16.421,1.257,-1.896,.024,.026,1.767);
  for(const z of [-2.386,-1.371]){
    box(m.iron,16.557,1.551,z,.087,.131,.073);
    k.beam(m.brass,[16.529,1.543,z],[16.256,1.493,z],.024);
    post(m.iron,16.237,z,1.412,1.521,.074,.052,10);
    post(m.lamp,16.237,z,1.408,1.418,.065,.065,10);
  }
  // The folds deliberately clear the new bedroom light and the sill.
  const curtain=new THREE.PlaneGeometry(1,1,24,3);
  const fabric=curtain.attributes.position;
  for(let i=0;i<fabric.count;++i) {
    const u=fabric.getX(i),v=fabric.getY(i)+.5;
    const x=12.014+u*(.557-v*.081);
    const y=.051+3.115*v+.018*Math.cos(8*pi*u)*(1-v);
    fabric.setXYZ(i,x,y,-.579+.043*Math.cos(10*pi*u+v*.221));
  }
  curtain.computeVertexNormals();
  add(m.linen,curtain.rotateY(pi).translate(24.028,0,-1.158));
  box(m.steel,12.264,3.181,-.579,1.339,.032,.027);
  for(const [i,mat] of [m.teak,m.moss,m.grey].entries())
    book(k,13.077,.849+i*.032,-.595,.105+i*.066,mat,.158,.17);
  box(m.oak,13.418,.819,-.578,1.962,.058,.298);
  for(const s of both)box(m.iron,13.415+s*.828,.739,-.572,.033,.108,.224);
  // Reading nook and hanging canvas samples on the end wall.
  loungeChair(k,12.181,-1.168,2.51);
  for(const [j,mat] of [m.ochre,m.indigo,m.red].entries()) {
    const d=-1.71-j*.41;
    box(m.teak,11.576,1.745,d,.041,.724,.362);
    box(m.paper,11.605,1.744,d,.02,.648,.318);
    add(mat,new THREE.CircleGeometry(.107,13).rotateY(pi/2),11.62,1.863-.119*j,d);
  }
  taskLight(k,13.553,-2.468,.073);
}

function bath(k:House) {
  const {m,box,fill,post,round,slab,turn,loft,beam}=k;
  const a=13.104,b=16.572;
  fill(m.ivory,a,b,.001,.039,-5.932,-3.363);
  fill(m.ash,a,b,.037,clear,-5.978,-5.854);
  fill(m.ash,a,b,.037,clear,-3.497,-3.373);
  fill(m.oak,a,a+.106,.031,clear,-5.875,-5.101);
  fill(m.oak,a,a+.106,.032,clear,-4.027,-3.441);
  fill(m.ash,a,a+.106,2.396,clear,-5.143,-3.985);
  box(m.iron,13.083,2.38,-4.563,.044,.041,1.24);
  // Vanity on the south wall. The drain sits at the bottom of a hollow
  // basin. The dark silver plate is static and adds no reflection pass.
  box(m.oak,13.985,.466,-5.575,1.157,.641,.536);
  box(m.ivory,13.982,.812,-5.557,1.223,.064,.608);
  for(const h of [.351,.636]){
    box(m.ash,13.985,h,-5.288,1.123,.263,.049);
    box(m.steel,13.983,h+.083,-5.247,.267,.018,.037);
  }
  const wash=oval(13.94,-5.515,.245,.173,19);
  loft(m.ivory,wash,13.94,-5.515,[[.761,.845],[1,.926],[.96,.938],[.888,.925],[.567,.863]]);
  post(m.steel,13.941,-5.552,.862,.867,.028,.026,10);
  post(m.steel,14.13,-5.726,.842,1.073,.021,.019,8);
  beam(m.steel,[14.131,1.061,-5.727],[14.044,1.061,-5.546],.023);
  box(m.iron,13.991,1.632,-5.818,1.079,.97,.061);
  box(m.steel,13.991,1.634,-5.781,1.034,.93,.017);
  box(m.lamp,13.983,2.157,-5.748,1.09,.037,.076);
  for(const [i,mat] of [m.moss,m.ivory,m.indigo].entries()) {
    const x=13.547+i*.083;
    post(mat,x,-5.697,.845,1.004-.023*i,.033,.032,9);
    post(m.dark,x,-5.697,1.004-.023*i,1.031-.023*i,.019,.017,8);
  }
  // Compact shower with an actual opening, handrail, pull and floor drain.
  slab(m.concrete,soft(15.972,-5.232,1.202,1.14,.039,2),.038,.057);
  box(m.glass,15.391,1.179,-5.255,.017,2.243,1.17);
  box(m.glass,16.367,1.179,-4.673,.386,2.243,.017);
  box(m.steel,15.392,1.179,-4.683,.024,2.249,.026);
  box(m.steel,16.176,1.179,-4.673,.026,2.249,.022);
  box(m.steel,16.197,1.18,-4.64,.061,.232,.028);
  box(m.steel,16.024,.062,-5.606,.372,.011,.067);
  for(const x of [15.939,16.086]) box(m.iron,x,.07,-5.604,.128,.006,.019);
  post(m.steel,16.474,-5.237,.893,2.198,.014,.014,9);
  box(m.steel,16.234,2.191,-5.237,.508,.022,.028);
  post(m.steel,16.038,-5.239,2.143,2.184,.138,.142,15);
  box(m.steel,16.469,.979,-5.241,.159,.064,.272);
  box(m.iron,16.41,1.145,-5.285,.183,.014,.034);
  box(m.steel,16.403,1.221,-5.637,.324,.031,.213);
  for(const [i,mat] of [m.ochre,m.moss,m.ivory].entries()) {
    const x=16.293+.096*i;
    post(mat,x,-5.629,1.239,1.419-.018*i,.036,.031,9);
    post(m.iron,x,-5.629,1.418-.018*i,1.451-.018*i,.014,.017,8);
  }
  for(let i=0;i<5;i++) {
    const z=-5.689+i*.202;
    box(m.grey,16.589,1.168,z,.007,2.252,.005);
  }
  for(let i=0;i<9;i++)box(m.grey,16.588,.223+i*.24,-5.233,.007,.005,1.173);
  // Compact back-to-wall WC and two folded towels.
  round(m.ivory,15.032,.617,-3.614,.476,.607,.222,.062);
  turn(m.ivory,15.032,-3.94,[[.133,.039],[.145,.198],[.23,.321],[.231,.421]],16);
  round(m.ivory,15.032,.427,-3.943,.459,.075,.559,.036);
  box(m.steel,15.039,.933,-3.636,.115,.023,.052);
  box(m.steel,14.118,1.256,-3.631,.874,.024,.024);
  for(const s of both){
    box(m.steel,14.118+s*.429,1.25,-3.56,.023,.026,.164);
    round(m.linen,14.118+s*.183,.991,-3.634,.313,.568,.05,.021);
  }
  for(const x of [14.146,15.697])taskLight(k,x,-4.627);
}

function workingWall(k:House) {
  const {m,box,fill,post,beam,add,place}=k;
  fill(m.oak,11.532,12.439,.734,.813,-10.761,-6.399);
  for(const x of [11.693,12.287]) for(const z of [-10.516,-6.636])box(m.iron,x,.369,z,.048,.729,.059);
  place(11.949,-10.079,-pi/2,()=>drawers(k,0,.004,.894,.042,.65));
  for(const z of [-10.237,-8.593,-6.906]){
    pendant(k,12.142,z,2.116,.331);
    for(const x of [11.612,11.981]){
      post(m.ivory,x,z,.814,.969,.052,.046,11);
      for(const s of both) {
        beam(s<0?m.ochre:m.indigo,[x,.939,z],[x+.073*s,1.157,z+s*.038],.013);
        beam(m.teak,[x+.073*s,1.156,z+s*.038],[x+.083*s,1.187,z+s*.044],.017);
      }
    }
  }
  for(const y of [1.543,2.105])box(m.oak,11.688,y,-8.539,.317,.058,4.318);
  for(const z of [-10.414,-8.347,-6.513])box(m.teak,11.596,1.911,z,.11,2.093,.045);
  for(const [j,mat] of [m.iron,m.red,m.ochre,m.moss,m.grey,m.indigo,m.teak,m.leather].entries()) {
    const z=-9.97+j*.342;
    post(mat,11.711,z,1.572,1.749,.083,.085,10);
    post(m.steel,11.711,z,1.749,1.776,.087,.087,10);
    box(mat,11.747,2.218,z,.179,.168,.249);
  }
  box(m.moss,11.971,.818,-7.782,.692,.009,1.226);
  sketchbook(k,12.027,-7.812,.824,-1.239);
  for(let j=0;j<4;j++){
    const z=-8.117+.042*j;
    box([m.ochre,m.red,m.indigo,m.teak][j],12.209,.834,z,.176,.014,.012);
  }
  mug(k,12.103,-9.591,.814,m.ivory);
  for(const z of [-7.729,-9.58])barrel(k,12.748,z,-pi/2);
  // The relief and cut paper on the easel are newly composed. They do not
  // reproduce the individual artworks shown in the residency photographs.
  place(15.761,-8.382,pi/2,()=>{
    for(const s of both)beam(m.teak,[s*.393,.016,.054],[s*.183,2.002,-.112],.045);
    beam(m.oak,[0,.006,-.548],[0,1.783,-.105],.057);
    box(m.oak,0,.62,.056,1.138,.076,.149);
    add(m.paper,new THREE.BoxGeometry(1.013,1.236,.046).rotateX(-.092),0,1.277,-.011);
    const disc=(mat:Mat,u:number,y:number,r:number,d:number)=>{
      add(mat,new THREE.CircleGeometry(r,18).rotateX(-.092),u,y,.02-(y-1.277)*.092+d);
    };
    disc(m.indigo,.101,1.296,.373,.002);
    disc(m.red,-.139,1.129,.216,.005);
    disc(m.ochre,-.214,1.429,.107,.008);
    for(let i=0;i<9;i++){
      const h=.899+.059*i;
      add(m.ivory,new THREE.BoxGeometry(.51-.031*i,.013,.006).rotateX(-.092),.139,h,.036-(h-1.277)*.092);
    }
  });
  for(const z of [-9.882,-10.223,-10.546]) {
    post(m.ash,16.179,z,.017,1.124,.093,.094,11);
    post(m.teak,16.179,z,1.126,1.131,.061,.061,11);
  }
  loungeChair(k,15.687,-11.766,-.641);
  for(const x of [13.76,15.977])taskLight(k,x,-8.016);
}

export function apartment(k:House) {
  const {m,box}=k;
  const [a,b]=apartment38;
  for(const [x,z] of [a,b]) {
    const span=-z-.309;
    box(m.ash,x,clear/2,z+span/2,.164,clear+.013,span);
    box(m.teak,x,.069,z+span/2,.204,.14,span);
  }
  bed(k);
  bath(k);
  workingWall(k);
}
