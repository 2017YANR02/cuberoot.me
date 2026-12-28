import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { both, pi, type Hotel } from './space-shanghai-conference-lobby-kit';
import { reception as axis } from './space-shanghai-conference-lobby-plan';
import { blossom, chair, palm, table, tea } from './space-shanghai-conference-lobby-furniture';

function pastryCase(k: Hotel) {
  const { m, box, add, pane, strip, cylinder, turn, place } = k;
  // Curved, transparent ends to the pastry display, separate from the coffee counter.
  const x=18.636, z=-34.821;
  place(x,0,z,0,()=>{
    add(m.walnut,new RoundedBoxGeometry(4.79,.797,1.339,1,.125),0,.444,0);
    box(m.piano,0,.069,0,4.569,.138,1.172);
    for(const y of [.809,1.303]){
      if(y<1)box(m.gold,0,y,0,3.717,.04,1.361);
      else {
        pane(0,y,0,3.66,1.314,true);
        for(const s of both) {
          box(m.gold,0,y,s*.658,3.707,.041,.044);
          add(m.glass,new THREE.CircleGeometry(.668,10,s>0?-pi/2:pi/2,pi).rotateX(-pi/2),s*1.829,y,0);
        }
      }
      for(const s of both){
        add(m.gold,new THREE.CylinderGeometry(.68,.68,.038,12,1,true,s>0?0:pi,pi),s*1.829,y,0);
      }
    }
    for(const s of both){
      const x=s*1.829;
      cylinder(m.walnut,x,.444,0,.667,.712,.667,20,true);
      cylinder(m.silver,x,.821,0,.648,.041,.648,20);
      pane(0,1.06,s*.657,3.682,.465);
      strip(m.glass,16,(u,b)=>[x+s*.662*Math.sin(u*pi),b?1.298:.838,.662*Math.cos(u*pi)]);
      box(m.piano,x,1.062,.656,.041,.483,.04);
    }
    box(m.wenge,0,.853,0,.074,.063,1.291);
    box(m.glow,0,1.266,0,3.558,.021,.028);
    for(let i=0;i<9;i++){
      const px=-1.99+i*.219;
      cylinder([m.jade,m.aqua,m.ochre,m.garnet,m.tea][i%5],px,.997,0,.071,.271,.07,8,true);
      cylinder(m.silver,px,1.141,0,.073,.019,.072,8);
      box(m.satin,px,1.044,.064,.067,.054,.015);
    }
    for(let i=0;i<5;i++){
      const px=.151+i*.421;
      box(m.satin,px,.899,0,.304,.047,.339);
      cylinder(i%2===0?m.boucle:m.ochre,px,.982,0,.124,.134,.124,9);
      orbTop(px,1.077,0);
      box(m.wenge,px,.903,.43,.207,.084,.022);
      box(m.gold,px,.919,.449,.143,.013,.011);
    }
    function orbTop(px:number,y:number,z:number){k.orb(m.garnet,px,y,z,.048,.056,.049);}
    turn(m.wenge,2.007,0,0,[[.082,1.303],[.111,1.451],[.073,1.588]],1,10);
    blossom(k,2.007,1.458,0,.499);
  });
  for(const dx of [-1.829,0,1.829])k.mark(x+dx,z,1.102,.6);
}

function loungeBar(k: Hotel) {
  const {m, place, box, add, cylinder, bar, text} = k;
  const x=12.531,z=-34.926;
  place(x,0,z,0,()=>{
    add(m.bronze,new RoundedBoxGeometry(7.027,1.1,1.372,1,.078),0,.583,0);
    add(m.piano,new RoundedBoxGeometry(7.183,.119,1.526,1,.048),0,1.131,0);
    box(m.walnut,0,.094,0,6.866,.188,1.305);
    box(m.glow,0,1.044,.68,6.866,.024,.037);
    for(let j=-4;j<=4;j++)box(m.gold,j*.817,.571,.695,.017,.946,.032);
    box(m.piano,-2.051,1.473,-.084,1.204,.626,.596);
    box(m.silver,-2.051,1.409,.208,1.021,.325,.027);
    for(let j=-1;j<=1;j++){
      cylinder(m.silver,-2.051+j*.297,1.586,.237,.071,.083,.081,8);
      bar(m.piano,[-2.051+j*.297,1.601,.21],[-2.051+j*.297,1.558,.502],.034);
      cylinder(m.walnut,-2.051+j*.297,1.844,-.081,.109,.128,.099,8);
    }
    box(m.silver,-2.054,1.244,.267,1.203,.052,.49);
    for(let i=0;i<4;i++)tea(k,-1.14+.235*i,1.191,.139);
    box(m.piano,1.539,1.244,0,.331,.093,.187);
    box(m.wenge,1.539,1.416,0,.423,.3,.061);
    box(m.gold,1.539,1.435,.056,.242,.027,.017);
    box(m.piano,0,1.352,.36,.413,.321,.034);
    text(m.gold,'TEA',0,1.431,.384,.246,.063);
    for(const y of [1.342,1.301,1.263])box(m.satin,0,y,.383,.218,.009,.013);
    blossom(k,3.147,1.191,0,.763);
  });
  for(let i=-3;i<=3;i++)k.mark(x+i,z,1.107,.61);
  pastryCase(k);
}

function piano(k: Hotel) {
  const {m,place,box,bar,slab,cylinder} = k;
  const x=9.033,z=-22.046;
  k.mark(x,z,1.336,.61);
  place(x,0,z,.456,()=>{
    const body:[number,number][]=[[-.811,.577],[-.829,-1.059],[-.766,-1.282],[-.579,-1.44],[-.286,-1.474],
      [-.039,-1.385],[.159,-1.185],[.223,-.893],[.373,-.517],[.561,-.369],[.764,-.176],[.829,.039],[.829,.577]];
    slab(m.piano,body,.726,.249);
    slab(m.walnut,body,.973,.027);
    // A hinged lid, the bridge and the gold-coloured strings sit above
    // the shaped rim. The hinge is at the long straight side of the case.
    const outline=new THREE.Shape(body.map(([x,z])=>new THREE.Vector2(x,-z)));
    const lid=new THREE.ExtrudeGeometry(outline,{depth:.048,bevelEnabled:false});
    lid.rotateX(-pi/2).translate(.811,0,0).rotateZ(.384);
    k.add(m.piano,lid,-.811,1.005,0);
    bar(m.gold,[.618,1,.085],[.637,1.599,.095],.031);
    for(let i=0;i<15;i++){
      const u=(i-7)*.086, v=-1.26+.995*(i/14)**1.241;
      bar(m.gold,[u,.999,.372],[u*.827,1.021,v],.012);
    }
    bar(m.wenge,[-.706,1.035,.37],[.671,1.035,.37],.045);
    for(const [u,v] of [[-.713,.434],[.717,.434],[-.437,-1.244]]) {
      cylinder(m.piano,u,.424,v,.056,.645,.091,8,true);
      cylinder(m.gold,u,.081,v,.053,.148,.049,8);
    }
    box(m.piano,0,.766,.701,1.618,.142,.328);
    box(m.satin,0,.834,.699,1.396,.06,.289);
    for(let i=-11;i<=11;i++){
      if(i%5!==0)box(m.piano,i*.058,.881,.657,.017,.056,.193);
    }
    box(m.wenge,0,1.103,.267,.723,.235,.049);
    for(const s of both)box(m.satin,s*.147,1.107,.296,.27,.197,.014);
    bar(m.gold,[0,.747,.295],[0,.154,.295],.077);
    box(m.piano,0,.429,1.273,.904,.127,.382);
    for (const s of both)box(m.piano,s*.334,.21,1.28,.093,.421,.273);
  });
}

function chamber(k: Hotel) {
  const {m, box, cylinder, place, trim}=k;
  for(const side of both){
    const z=axis+side*4.59;
    box(m.boucle,31.285,.005,z,6.444,.014,5.166);
    trim(m.grey,31.285,.011,z,6.278,5.052,.056,.009);
    chair(k,31.241,z+side*1.289,side>0?pi:0,m.grey,'love',side>0?m.ochre:m.boucle,.013);
    chair(k,32.842,z-side*.185,pi/2+side*.334,m.olive,'wing',undefined,.013);
    chair(k,29.595,z-side*.127,-pi/2-side*.392,m.olive,'wing',undefined,.013);
    table(k,31.246,z-.152,0,1.609,.82,.514);
    tea(k,31.841,.514,z-.161);
    tea(k,30.806,.514,z+.054);
    cylinder(m.jade,31.368,.667,z-.237,.149,.31,.107,10);
    k.orb(m.garnet,31.368,.837,z-.237,.139,.088,.129);
    for(const s of both){
      const x=31.242+2.589*s;
      box(m.wenge,x,.384,z+.894*side,.754,.748,.794);
      box(m.walnut,x,.764,z+.894*side,.829,.035,.872);
      box(m.gold,x,.989,z+.894*side,.07,.464,.066);
      box(m.glow,x,1.25,z+.894*side,.311,.424,.312);
      for(const sign of both)box(m.walnut,x+sign*.156,1.249,z+.894*side,.018,.433,.32);
    }
  }
  for(const [j,x] of [11.106,16.687,22.357].entries()){
    const z=axis+4.53;
    const dir=j%2?-1:1;
    chair(k,x-.113,z+dir*.947,dir>0?pi:0,m.grey,'love',j===1?m.ochre:m.boucle);
    for(const s of both)chair(k,x+s*.672,z-dir*.912,dir>0?0:pi,m.olive,'wing');
    table(k,x,z,0,1.409,.856,.628);
    if(j===0)tea(k,x-.231,.628,z);
  }
  for(let j=0;j<3;j++){
    const x=13.278+3.637*j;
    const z=-20.622;
    for(const s of both) {
      chair(k,x+s*.737,z,s*pi/2,j===0?m.ochre:j===1?m.olive:m.grey,'dining');
    }
    table(k,x,z,pi/2,.895,.758,.721);
  }
  // Lift waiting ledges with square brass feet sit clear of both lift doors.
  for(const side of both)place(26.093,0,axis+side*7.49,0,()=>{
    for(const s of both)box(m.piano,s*.951,.157,0,.104,.314,.409);
    box(m.grey,0,.361,0,2.244,.149,.552);
  });
}

export function lobbyLounge(k: Hotel) {
  const { m, place, box, text }=k;
  loungeBar(k);
  chamber(k);
  piano(k);
  for(const [x,z,r] of [[34.581,-35.179,1.04],[34.492,-23.813,1.06],[7.922,-32.177,1.09],
    [7.887,-24.175,.911],[22.471,-36.973,.867]])palm(k,x,z,r);
  // The restaurant host podium stands to the right of its curved portal.
  place(8.122,0,-36.332,-pi/2,()=>{
    box(m.shell,0,1.997,-1.946,5.893,4.016,.24);
    text(m.gold,'滨江 2727',0,2.247,-1.797,2.316,.368);
    text(m.wenge,'RIVERSIDE',0,1.859,-1.794,1.912,.19);
    box(m.aqua,0,.576,0,2.879,1.059,.893);
    box(m.wenge,0,1.113,0,2.939,.071,.965);
    box(m.wenge,0,.089,0,2.903,.15,.913);
    box(m.piano,.31,1.289,-.062,.549,.29,.046);
    box(m.gold,.31,1.292,-.019,.228,.051,.047);
    blossom(k,-1.073,1.159,0,.671);
  });
}
