import type { Face } from './space-shanghai-block';
import { both, frame, piano, seq, TAU, type Hotel } from './space-shanghai-expo-intercontinental-kit';
import { glassScreen, plafonnier, riverRunner } from './space-shanghai-expo-intercontinental-decor';

export function expoLobby(h:Hotel) {
  const {A,m,turn,box,drum}=h;
  riverRunner(h);
  for(const x of [-20.996,-5.56,5.56,16.21]) {
    for(const z of [-22.74,-32.06]){
      const height=z===-22.74?10.094:4.695;
      turn(A,x,z,[[.846,0],[.846,.084],[.819,.094],[.819,height-.084],[.841,height-.061],[.841,height]],m.taupe,28);
      for(const y of [.137,1.753,3.35,4.603]){
        turn(A,x,z,[[.822,y],[.822,y+.016]],m.brass,28);
      }
      if(z===-22.74)turn(A,x,z,[[.834,piano+.028],[.834,piano+.114]],m.zinc,28);
    }
  }
  for(const x of [-18.47,-7.28,7.28,17.74]){
    for(const offset of [-.055,.055]){
      box(A,x+offset,4.648,-31.51,.033,.049,19.728,m.night,'z');
    }
  }
  for(const x of [-19.33,-11.32,-4.14,4.14,11.92,17.53]) {
    for(const j of seq(7)){
      const z=-22.56-2.95*j;
      drum(A,x,4.642,z,.066,.057,m.zinc,8);
      drum(A,x,4.607,z,.052,.016,m.glow,8);
    }
  }
  for(const x of [-17.15,-11.03,-4.52,2.18,8.47,15.82]) {
    for(const z of [-10.16,-14.43,-18.72]){
      drum(A,x,10.076,z,.094,.105,m.glow,8);
    }
  }
  for(const [x,z] of [[-10.71,-23.74],[.12,-23.74],[.12,-31.68],[.12,-38.56],[10.65,-23.74]]){
    plafonnier(h,x,z);
  }
  reception(h);
  lounge(h);
  glassScreen(h);
  lobbyEnd(h);
}

function orchids(h:Hotel,f:Face,x:number,y:number,z:number,s=1){
  const {m,turn,bar,oval}=h;
  turn(f,x,z,[[.079*s,y],[.106*s,y+.21*s],[.053*s,y+.243*s],[.049*s,y+.286*s],[.036*s,y+.286*s]],m.chrome,10);
  for(let i=0;i<5;i++){
    const a=TAU*i/5;
    const u=x+s*.097*Math.sin(a),v=z+s*.089*Math.cos(a),t=y+s*(.44+.077*Math.cos(a));
    bar(f(x,y+.173*s,z),f(u,t,v),.007*s,m.leaf,4);
    oval(f,u,t,v,.076*s,.041*s,.068*s,m.red,6,4);
  }
}

function reception(h:Hotel) {
  const {m,A,box,soft,drum,bar,batch}=h;
  // Front desk at the end of the short axis. Bronze panels behind
  // the three stations fold along the shadow gaps between courses.
  box(A,-13.76,2.323,-33.135,16.42,4.668,16.343,m.wood);
  box(A,-13.92,.681,-24.871,14.885,1.337,.185,m.taupe);
  for(let i=0;i<26;i++) for(let j=0;j<5;j++) {
    const x=-20.961+i*.541+(j%2)*.201,y=1.361+j*.591;
    const left=A(x,y,-24.927),right=A(x+.515,y,-24.927);
    const peak=A(x+.39,y+.246,-24.574);
    const high=A(x,y+.56,-24.881),end=A(x+.515,y+.56,-24.881);
    batch(m.brass).quad(peak,left,right,end);
    batch(i%3===1?m.pear:m.wood).quad(peak,end,high,left);
  }
  box(A,-13.825,4.423,-24.64,14.384,.071,.116,m.gold);
  box(A,-13.86,.483,-21.44,12.13,.952,1.102,m.taupe);
  box(A,-13.86,.133,-20.857,12.08,.135,.078,m.brass);
  box(A,-13.86,.986,-21.46,12.256,.078,1.252,m.marble);
  for(const x of [-17.25,-13.78,-10.31]){
    box(A,x,1.216,-21.66,.123,.342,.136,m.zinc);
    soft(A,x,1.364,-21.74,.716,.415,.077,.031,m.night,1);
    box(A,x-.718,1.048,-21.057,.485,.044,.262,m.wood);
    box(A,x-.718,1.074,-21.057,.333,.014,.216,m.chalk);
    bar(A(x-.529,1.09,-21.16),A(x-.547,1.09,-20.987),.02,m.brass,5);
    box(A,x+1.18,1.218,-21.476,.121,.425,.094,m.chrome);
    box(A,x+1.18,1.448,-21.476,.37,.393,.259,m.glow);
  }
  orchids(h,A,-19.08,1.025,-21.593,1.66);
  // Black concierge station beside the tall glazing, then leather seats.
  box(A,-11.86,.519,-9.77,3.061,1.028,1.91,m.night);
  box(A,-11.86,1.048,-9.77,3.112,.056,1.933,m.storm);
  box(A,-10.324,.867,-9.77,.021,.044,1.893,m.chrome);
  box(A,-11.896,1.193,-9.723,.495,.264,.163,m.night);
  for(let j=0;j<4;j++) {
    const z=-10.413+j*.426;
    soft(A,-10.795,1.231,z,.085,.34,.139,.048,m.white,2);
    box(A,-10.746,1.118,z,.043,.074,.193,m.chrome);
  }
  const letters=frame(A,-10.32,-9.783,-Math.PI/2);
  h.label(letters,'Concierge',[0,.956,.012],.474,.079,m.chrome,.009);
  box(A,-11.86,.867,-10.727,3.079,.044,.021,m.chrome);
  orchids(h,A,-12.933,1.081,-9.774,1.173);
  for(const z of [-11.177,-15.902]) {
    const f=frame(A,-19.65,z,-Math.PI/2);
    soft(f,0,.261,0,3.588,.467,1.063,.201,m.rust,2);
    soft(f,0,.681,-.426,3.654,.618,.312,.132,m.rust,2);
    for(const i of both)soft(f,i*1.71,.59,.122,.246,.429,.925,.109,m.rust,2);
    drum(f,0,.361,1.484,.237,.699,m.brass,10);
    drum(f,0,.714,1.484,.542,.061,m.taupe,16);
    orchids(h,f,0,.751,1.484,.654);
  }
}

function lounge(h:Hotel) {
  const {A,m,box,soft,bar,drum,turn,deck}=h;
  box(A,10.841,.002,-28.45,9.77,.012,11.52,m.wool);
  for(const z of seq(14)){
    const at=-23.37-z*.781;
    deck(A,6.1,15.34,at-.104,at,.011,z%3===0?m.wood:m.rust);
    deck(A,7.812+Math.sin(z)*.683,12.14,at-.379,at-.279,.012,m.storm);
  }
  for(const z of [-24.96,-27.66,-30.324]) {
    for(const side of both){
      const f=frame(A,9.814+side*1.628,z,side*Math.PI/2);
      soft(f,0,.331,0,.947,.204,.88,.126,m.linen,2);
      soft(f,0,.631,-.388,.983,.718,.212,.098,m.linen,2);
      for(const k of both){
        box(f,k*.354,.157,0,.077,.274,.794,m.wood);
        soft(f,k*.471,.497,.041,.139,.348,.873,.067,m.linen,1);
      }
      box(f,0,.222,.001,.824,.128,.824,m.wood);
    }
    turn(A,9.826,z,[[.314,.019],[.341,.059],[.168,.086],[.116,.442],[.301,.495]],m.wood,10);
    box(A,9.826,.512,z,1.191,.062,.782,m.brass);
    box(A,9.826,.553,z,1.122,.023,.734,m.mirror);
    drum(A,9.918,.603,z+.072,.084,.069,m.white);
    drum(A,9.918,.648,z+.072,.074,.014,m.wood,10);
  }
  for(const z of [-24.91,-30.39]){
    const x=13.047;
    box(A,x,.297,z,.689,.581,.689,m.wood);
    drum(A,x,.607,z,.183,.043,m.brass,12);
    bar(A(x,.603,z),A(x,1.14,z),.058,m.brass,8);
    turn(A,x,z,[[.341,.913],[.298,1.28],[.276,1.28],[.311,.913]],m.glow,14);
  }
  // Rounded scarlet backlit mosaic at the end of the lounge.
  const wall=frame(A,10.294,-34.365);
  box(wall,0,2.308,-.25,10.67,4.687,.372,m.wood);
  for(const j of seq(21)){
    const x=(j-10)*.286,z=.022+.047*x*x;
    box(wall,x,2.286,z,.281,4.362,.071,m.red);
    for(const i of seq(14)){
      const y=.394+i*.298;
      const green=(x+.33)**2+(y-2.845)**2<.691;
      const face=green?m.leaf:(j+7*i)%5===0?m.rust:m.red;
      h.pane(wall,x-.112,x+.112,y-.121,y+.121,z+.044,face);
      if((j+3*i)%6===1)bar(wall(x-.12,y+.131,z+.045),wall(x+.12,y+.131,z+.045),.017,m.brass);
    }
    if(j%3===0)box(wall,x,.132,z+.157,.24,.076,.087,m.gold);
  }
}

function lobbyEnd(h:Hotel){
  const {A,m,box,turn,drum}=h;
  for(const x of [-3.497,3.497]){
    box(A,x,1.597,-41.511,2.708,3.181,.342,m.brass);
    for(const s of both)box(A,x+.524*s,1.393,-41.313,1.039,2.8,.107,m.zinc);
    box(A,x,2.993,-41.293,.527,.171,.122,m.night);
    box(A,x+1.442,1.261,-41.436,.124,.32,.386,m.chrome);
    drum(A,x+1.44,1.349,-41.247,.035,.052,m.glow,8);
  }
  // Green glass tower on the long axis beyond the carpet.
  const f=frame(A,0,-39.758);
  drum(f,0,.159,0,.895,.316,m.taupe,24);
  drum(f,0,.341,0,.713,.047,m.glow,24);
  turn(f,0,0,[[.561,.362],[.61,4.173],[.561,4.228]],m.clear,20);
  for(const k of seq(26)){
    const a=k*TAU/26,x=.491*Math.cos(a),z=.491*Math.sin(a);
    const bright=k%4===1?m.glow:m.mirror;
    box(f,x,2.237,z,.059,3.786,.059,bright,'y');
  }
  drum(f,0,4.25,0,.697,.103,m.brass,24);
  drum(f,0,4.49,0,.583,.397,m.glow,24);
}
