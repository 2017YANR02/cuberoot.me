import type { Face, Point } from './space-shanghai-block';
import { both, frame, seq, TAU, type Hotel } from './space-shanghai-expo-intercontinental-kit';

export function expoBath(h:Hotel) {
  const {m,R,box,pane,bar}=h;
  // A 1.1 m clear passage crosses the wet-room partition into the vanity
  // area. Horizontal timber blinds separate the tub and the bedroom.
  box(R,.36,1.345,-5.834,.116,2.711,1.62,m.chalk);
  box(R,.36,1.345,-8.789,.116,2.712,1.532,m.chalk);
  box(R,.36,2.532,-7.312,.115,.322,1.51,m.chalk);
  for(const z of [-6.637,-8.041]){
    box(R,.361,1.194,z,.151,2.398,.071,m.wood);
    box(R,.451,1.221,z,.016,2.421,.025,m.brass);
  }
  box(R,.364,2.393,-7.339,.173,.067,1.468,m.wood);
  box(R,.456,1.123,-6.419,.022,.16,.13,m.brass);
  box(R,.471,1.124,-6.418,.013,.105,.088,m.chalk);
  box(R,-.969,.298,-5.054,2.681,.572,.123,m.marble);
  box(R,-.969,2.567,-5.054,2.684,.238,.129,m.wood);
  pane(R,-2.261,.286,.588,2.494,-5.047,m.clear);
  for(const x of [-2.244,.282]){
    box(R,x,1.502,-5.059,.056,1.921,.166,m.wood);
  }
  for(let i=0;i<23;i++){
    const y=.674+i*.077;
    box(R,-.972,y,-5.101,2.524,.037,.079,m.wood,'x');
  }
  for(const x of [-1.997,-.947,.031]){
    bar(R(x,.648,-5.141),R(x,2.455,-5.141),.009,m.zinc);
  }
  tub(h);
  vanity(h);
  shower(h);
}

function spout(h:Hotel,f:Face,x:number,y:number,z:number,size:number) {
  const {bar,drum,m}=h;
  const pipe=(u:number,v:number)=>f(x,y+size*v,z+size*u);
  const bend=(t:number)=>pipe(.142-.142*Math.cos(t),.234+.142*Math.sin(t));
  drum(f,x,y+.017,z,.054*size,.032,m.chrome,12);
  bar(pipe(0,.008),pipe(0,.236),.037*size,m.chrome,8);
  for(const i of seq(12))bar(bend(i*Math.PI/12),bend((i+1)*Math.PI/12),.036*size,m.chrome,7);
  bar(pipe(.284,.234),pipe(.284,.168),.038*size,m.chrome,8);
  drum(f,x,y+.166*size,z+.284*size,.023*size,.029*size,m.night,10);
  drum(f,x+.111*size,y+.052*size,z,.031*size,.104*size,m.chrome,10);
  bar(pipe(.012,.086),f(x+.113*size,y+.093*size,z),.018*size,m.chrome,6);
}

function tub(h:Hotel) {
  const {R,m,turn,drum,soft}=h;
  const f=frame(R,-.983,-5.982);
  const aspect=.855;
  const skirt:Point[]=[[.806,.012],[.838,.069],[.903,.091],[.953,.474],[.959,.543],[.931,.577],[.835,.58],[.803,.555]];
  const inside:Point[]=[[.807,.562],[.761,.563],[.725,.511],[.673,.244],[.594,.142],[.47,.111],[0,.111]];
  turn(f,0,0,skirt,m.marble,38,aspect);
  turn(f,0,0,inside,m.white,38,aspect);
  turn(f,0,0,[[.906,.093],[.91,.116]],m.brass,38,aspect);
  drum(f,.332,.124,.024,.063,.022,m.chrome,12);
  soft(f,.78,.597,-.021,.234,.131,.339,.086,m.night);
  const tap=frame(f,-.873,-.026,-Math.PI*.5);
  spout(h,tap,0,.579,0,1.222);
  drum(f,-.417,.603,.654,.039,.044,m.chrome,10);
}

function vanity(h:Hotel) {
  const {R,m,box,turn,drum,bar,soft,bounce}=h;
  const f=frame(R,-2.213,-7.374,-Math.PI/2);
  box(f,0,1.363,-.048,1.549,2.653,.109,m.marble);
  box(f,0,1.644,.036,1.394,1.499,.032,m.mirror);
  for(const x of both) {
    box(f,x*.664,1.653,.061,.094,1.415,.052,m.glow);
    bounce(f(.628*x,1.65,.174),.071);
  }
  // Hotel bathroom mirror television and the light strips are flush,
  // with the screen off so the reflected view stays local.
  box(f,-.41,1.674,.064,.354,.267,.016,m.storm);
  box(f,-.411,1.677,.077,.334,.246,.013,m.night);
  box(f,0,.821,.309,1.513,.082,.65,m.marble);
  box(f,0,.704,.291,1.469,.164,.572,m.wood);
  box(f,-.583,.443,.287,.266,.737,.566,m.wood);
  for(const y of [.282,.474,.645])box(f,-.585,y,.581,.257,.011,.012,m.brass);
  turn(f,0,.369,[[.128,.848],[.191,.926],[.222,1.031],[.206,1.038],[.173,.949],[.087,.892],[0,.892]],m.white,20,.901);
  drum(f,0,.899,.369,.028,.012,m.zinc,10);
  spout(h,f,0,.866,.104,.947);
  bar(f(-.37,.651,.628),f(.422,.651,.628),.022,m.chrome,8);
  for(const x of [-.352,.407])bar(f(x,.644,.532),f(x,.644,.628),.025,m.chrome,7);
  for(const s of both) {
    const x=.186*s;
    soft(f,x,.517,.644,.231,.267,.036,.024,m.white,2);
    box(f,x,.426,.668,.208,.027,.014,m.linen);
  }
  box(f,.443,.899,.286,.298,.074,.291,m.wood);
  for(const i of seq(3)){
    const x=.357+.086*i;
    drum(f,x,1.011,.262,.032,.147,i===1?m.gold:m.white,8);
    drum(f,x,1.096,.262,.033,.032,m.brass,8);
  }
  for(const x of [-.543,-.428])drum(f,x,.938,.19,.048,.146,m.clear,9);
}

function shower(h:Hotel) {
  const {R,m,box,bar,drum,oval,pane,turn}=h;
  const shower=frame(R,-.317,-9.444);
  box(shower,-.591,1.32,-.021,2.63,2.623,.115,m.marble);
  box(shower,-.657,1.329,.641,.067,2.654,1.282,m.taupe);
  // The sliding screen is stacked at one side. The guest can stand at
  // the controls without intersecting the glass or the WC compartment.
  pane(shower,-.616,-.347,.044,2.333,1.319,m.clear);
  box(shower,-.495,.042,1.324,.278,.061,.059,m.chrome);
  box(shower,-.36,1.139,1.32,.021,2.286,.046,m.chrome);
  bar(shower(-.384,.867,1.364),shower(-.384,1.232,1.364),.024,m.chrome,6);
  box(shower,-.025,2.326,1.332,1.231,.051,.064,m.chrome);
  drum(shower,0,2.46,.619,.021,.46,m.chrome,9);
  drum(shower,0,2.229,.619,.194,.038,m.chrome,18);
  drum(shower,0,2.202,.619,.175,.022,m.storm,18);
  for(const i of seq(12)){
    const a=TAU*i/12;
    drum(shower,.124*Math.cos(a),2.189,.619+.124*Math.sin(a),.009,.009,m.chrome,5);
  }
  box(shower,.061,1.126,.066,.354,.197,.049,m.chrome);
  for(const k of both)box(shower,.056+k*.104,1.126,.127,.073,.065,.092,m.zinc);
  bar(shower(-.361,.92,.112),shower(-.361,1.975,.112),.023,m.chrome,7);
  box(shower,-.364,1.862,.14,.081,.214,.043,m.chrome);
  const hose=(t:number)=>shower(-.364+.379*t,1.772-5.13*t+4.419*t*t,.178+.187*Math.sin(t*Math.PI));
  for(let i=0;i<13;i++)bar(hose(i/13),hose((i+1)/13),.014,m.chrome,5);
  box(shower,0,.018,.157,.781,.012,.059,m.storm);
  const wc=frame(shower,-1.289,0);
  turn(wc,0,.537,[[.137,.011],[.179,.116],[.221,.334],[.207,.398],[.144,.391],[.122,.177],[0,.168]],m.white,17,1.41);
  oval(wc,0,.419,.538,.221,.044,.322,m.white,14,6);
  box(wc,0,.677,.119,.428,.391,.143,m.white);
  box(wc,0,.931,.063,.168,.094,.039,m.chrome);
  for(const i of seq(2)) {
    box(wc,-.445,1.578+.297*i,.227,.283,.051,.356,m.wood);
    drum(wc,-.449,1.702+.297*i,.224,.093,.201,m.white,12);
  }
}
