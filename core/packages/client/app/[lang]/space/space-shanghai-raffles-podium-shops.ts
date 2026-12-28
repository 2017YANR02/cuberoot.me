import { length, localFace, type Face } from './space-shanghai-block';
import { floor, run, second, turn, type Podium } from './space-shanghai-raffles-podium-kit';

type Paint = Podium['m']['ivory'];

// The 01-12 store combines a coffee counter, cut flowers and cycle display.
// Reference https://www.sohu.com/a/479703504_120670542
function cycle(k:Podium,f:Face,y:number,finish:Paint) {
  const {mesh,m,box}=k;
  const black=mesh(m.graphite), metal=mesh(m.steel),frame=mesh(finish);
  for(const x of [-.534,.534]) {
    const rim=(i:number,r:number,z:number)=>{
      const a=i*Math.PI/10;
      return f(x+r*Math.cos(a),y+.342+r*Math.sin(a),z);
    };
    for(let i=0;i<20;i++) {
      black.quad(rim(i,.345,.023),rim(i+1,.345,.023),rim(i+1,.309,.023),rim(i,.309,.023));
      black.quad(rim(i,.309,-.023),rim(i+1,.309,-.023),rim(i+1,.345,-.023),rim(i,.345,-.023));
      black.quad(rim(i,.345,-.023),rim(i+1,.345,-.023),rim(i+1,.345,.023),rim(i,.345,.023));
      if(i%2===0)metal.quad(rim(i,.012,0),rim(i,.311,0),rim(i+.098,.311,0),rim(i+.098,.012,0));
    }
    metal.strut(f(x,y+.342,-.066),f(x,y+.342,.066),.055);
  }
  const axle=f(-.534,y+.342),pedals=f(-.098,y+.301),seat=f(-.24,y+.756),tube=f(.352,y+.754);
  frame.chain([axle,pedals,seat,axle],.034);
  frame.chain([seat,tube,f(.404,y+.621),pedals],.046);
  frame.strut(f(.534,y+.342,.04),f(.401,y+.634,.04),.034);
  black.strut(seat,f(-.292,y+.911),.035);
  box(f,-.276,y+.928,0,.21,.046,.128,m.graphite);
  metal.chain([tube,f(.329,y+.86),f(.472,y+.914)],.033);
  black.strut(f(.472,y+.914,-.227),f(.472,y+.914,.227),.036);
  metal.strut(f(-.098,y+.3,.067),f(-.006,y+.194,.067),.027);
  box(f,-.006,y+.194,.124,.071,.028,.164,m.graphite);
  const stand=mesh(m.graphite);
  stand.chain([f(-.697,y,-.174),f(-.467,y+.35,-.069),f(-.334,y,-.184)],.038);
}

function planter(k:Podium,f:Face,x:number,z:number,scale:number,bloom:boolean) {
  const {m,oval,mesh,drum}=k;
  drum(f(x,floor+.201*scale,z),.281*scale,.402*scale,m.paving,7,.209*scale);
  for(let i=0;i<5;i++) {
    const a=i*2.3999+x,t=.144+.054*(i%3),v=.711+.46*(i%2)+.082*i;
    const dx=Math.cos(a)*t*scale,dz=Math.sin(a)*t*scale,h=floor+v*scale;
    const p=f(x+dx,h,z+dz);
    mesh(m.leaves).strut(f(x,floor+.38*scale,z),p,.029);
    oval(p,.163*scale,.228*scale,.161*scale,i%2?m.turf:m.leaves);
    if(bloom&&i%2===0)oval(f(x+dx,h+.238*scale,z+dz),.14*scale,.083*scale,.161*scale,i===2?m.red:m.ivory);
  }
}

function coffeeMachine(k:Podium,f:Face,y:number) {
  const {m,box,drum}=k;
  box(f,0,y+.257,0,.863,.434,.448,m.graphite);
  box(f,0,y+.381,.231,.903,.189,.188,m.steel);
  box(f,0,y+.041,.079,.876,.085,.476,m.steel);
  for(const x of [-.209,.209]){
    box(f,x,y+.227,.287,.029,.166,.042,m.graphite);
    drum(f(x,y+.543,.026),.065,.125,m.ivory,6,.043);
  }
}

function stool(k:Podium,f:Face,height:number,back=false) {
  const {m,box,mesh}=k;
  const y=floor+height,legs=mesh(m.graphite);
  box(f,0,y,0,.397,.068,.395,m.walnut);
  for(const s of [-1,1]) {
    for(const v of [-1,1]){
      legs.strut(f(.191*s,floor,.194*v),f(.134*s,y,.127*v),.033);
    }
    if(back)legs.strut(f(.134*s,y,.127),f(.147*s,y+.336,.199),.029);
  }
  if(back)box(f,0,y+.341,.201,.389,.143,.048,m.timber);
  else legs.strut(f(-.174,floor+.274,.168),f(.174,floor+.274,.168),.026);
}

function re(k:Podium) {
  const {m,box,face,mesh,text}=k;
  const f=localFace(-32.9,61.33,-.62),rear=-6.969;
  box(f,-.601,(floor+second)/2,rear,18.815,second-floor,.231,m.brick);
  box(f,-.601,6.78,-3.415,18.848,3.354,7.052,m.graphite);
  for(const x of [-9.89,8.711])box(f,x,2.707,-3.389,.184,5.003,6.849,m.ivory);
  box(f,-.554,floor+.004,-3.403,18.477,.008,6.778,m.paving);
  for(let j=0;j<32;j++) {
    const x=-9.601+.582*j;
    box(f,x,4.939,-3.427,.072,.212,6.82,m.timber);
    if(j%3===0)box(f,x,4.799,-2.064,.103,.079,3.363,m.opal);
  }
  // Slatted baffle over the counter, with one brick pier and a ventilated screen.
  box(f,-6.869,3.984,-1.779,5.69,.231,4.814,m.walnut);
  box(f,-6.869,3.855,-1.817,5.437,.049,4.698,m.timber);
  box(f,-4.89,2.096,-.811,1.201,3.819,1.318,m.brick);
  box(f,-4.933,2.235,-.125,.834,1.547,.057,m.graphite);
  for(let i=0;i<7;i++)face(f,-5.213,i%3===0?-4.814:-4.643,2.739-i*.144,2.768-i*.144,-.091,m.ivory);
  box(f,-8.107,2.064,-3.454,3.361,3.762,.139,m.walnut);
  for(let i=0;i<11;i++)for(let j=0;j<7;j++) {
    const x=-9.561+.464*j+(i%2)*.168;
    k.fin(f,x,.377+i*.309,.584+i*.309,-3.406,.23,.369,m.brick);
  }
  box(f,-7.482,.734,-.812,3.976,1.043,1.113,m.timber);
  box(f,-7.482,1.301,-.812,4.142,.084,1.238,m.graphite);
  box(f,-7.482,.302,-.241,3.991,.145,.058,m.walnut);
  coffeeMachine(k,turn(f,-7.448,-.836),1.342);
  for(let j=0;j<4;j++) {
    const x=-8.981+j*.977;
    stool(k,turn(f,x,.164),.741);
    box(f,x,3.788,.048,.142,.098,.137,m.opal);
  }
  for(const x of [-5.894,-2.179]){
    const board=turn(f,x,.357,x< -4?.141:-.268);
    box(board,0,.803,-.041,.601,1.068,.086,m.timber);
    face(board,-.266,.266,.319,1.293,.013,m.mint);
    for(let i=0;i<5;i++)face(board,-.178,i%2?.101:.211,1.152-i*.149,1.176-i*.149,.019,m.ivory);
    for(const s of [-1,1])mesh(m.walnut).strut(board(.269*s,.211,-.299),board(.269*s,1.336,0),.041);
  }
  for(let j=0;j<5;j++){
    const x=-6.692+j*.172;
    k.drum(f(x,1.418,-.513),.067,.161,m.ivory,6,.049);
  }
  // Right hand oak bay with suspended circular RE mark and a narrow lightbox.
  for(const x of [2.81,4.164,7.674,8.628])box(f,x,2.477,-.093,.142,4.515,.187,m.walnut);
  for(const y of [3.475,4.631])box(f,5.697,y,-.105,6.034,.15,.293,m.walnut);
  box(f,5.777,4.049,-.116,4.973,1.031,.143,m.walnut);
  face(f,2.919,4.081,.582,3.289,.012,m.poster,1,1,2);
  face(f,7.762,8.568,.253,3.379,-.078,m.clear);
  const ring=(i:number,r:number)=>f(4.39+r*Math.cos(i*Math.PI/10),4.017+r*Math.sin(i*Math.PI/10),.094);
  for(let i=0;i<20;i++)mesh(m.opal).quad(ring(i,.423),ring(i+1,.423),ring(i+1,.374),ring(i,.374));
  text(f,'RE',4.391,4.019,.094,.557,.424,m.opal);
  text(f,'RE',6.02,4.042,.094,1.368,.582,m.opal);
  box(f,3.504,.459,.532,2.332,.378,1.095,m.timber);
  box(f,3.504,.671,.532,2.384,.069,1.149,m.ivory);
  cycle(k,turn(f,3.502,.622,.062),.705,m.ivory);
  box(f,-.856,.527,-5.612,7.39,.54,1.26,m.walnut);
  box(f,-.856,.828,-5.612,7.536,.088,1.413,m.timber);
  cycle(k,turn(f,.795,-5.591,-.149),.872,m.bronze);
  cycle(k,turn(f,-1.623,-5.612,.158),.872,m.red);
  // The long rear sign band turns down to form the frame of the cycle wall.
  box(f,-.781,3.319,-6.579,7.569,.402,.498,m.walnut);
  box(f,-.781,3.088,-6.343,7.045,.084,.096,m.honey);
  for(const x of [-4.412,2.799])box(f,x,1.976,-6.579,.184,2.53,.491,m.walnut);
  for(let j=0;j<3;j++){
    const y=.841+j*.999;
    box(f,5.64,y,-6.407,5.967,.092,.774,m.timber);
    box(f,5.64,y-.069,-6.071,5.756,.036,.047,m.honey);
    for(let i=0;i<6;i++)box(f,3.393+i*.772,y+.277,-6.349,.432,.461,.335,[m.walnut,m.ivory,m.steel][(j+i)%3]);
  }
  for(const [x,z,t] of [[-3.776,-.49,.83],[-2.989,-1.427,1.092],[-2.513,-.502,.746],
    [1.641,-1.027,1.119],[2.299,-3.567,1.94],[7.681,-1.175,.914]])planter(k,f,x,z,t,t<1.3);
}

function lokal(k:Podium) {
  const {m,box,mesh,oval,text,face}=k;
  const f=localFace(44,58,Math.PI);
  const post=mesh(m.bronze);
  // Warm low dining room below a deep woven metal transom on the chamfer.
  box(f,6.729,4.411,-11.408,.21,8.413,22.983,m.walnut);
  box(f,-.566,4.112,-10.4,14.431,.246,20.829,m.timber);
  box(f,-.566,6.339,-.173,14.466,4.218,.186,m.vitrine);
  box(f,-.566,3.811,-.091,14.487,.428,.407,m.walnut);
  for(const x of [-7.576,-4.365,3.252,6.452])box(f,x,1.956,-.093,.177,3.624,.193,m.bronze);
  text(f,'LOKAL',-.513,3.819,.137,2.904,.356,m.opal);
  for(let i=0;i<7;i++)box(f,-6.092+i*1.948,4.981,-.054,.089,1.368,.204,m.bronze);
  box(f,4.246,.807,-6.682,1.526,1.19,9.175,m.walnut);
  box(f,4.246,1.444,-6.682,1.744,.085,9.354,m.travertine);
  box(f,3.352,1.363,-6.682,.053,.042,9.186,m.honey);
  for(let j=0;j<4;j++) {
    box(f,6.187,1.317+j*.605,-6.682,.878,.084,9.138,m.timber);
    for(let i=0;i<7;i++){
      const h=.157+(i%4)*.046;
      k.drum(f(6.056,1.36+j*.605+h/2,-3.9-i*.934),.072,h,i%2?m.ivory:m.bronze,6);
    }
  }
  coffeeMachine(k,turn(f,4.201,-4.323,-Math.PI/2),1.488);
  for(const [x,z,a] of [[-4.873,-3.301,.117],[-4.733,-8.426,.106],[-3.544,-14.155,.174],
    [2.421,-15.281,-.113],[3.79,-19.664,-.371],[-.927,-19.063,.114]]) {
    const t=turn(f,x,z,a);
    box(t,0,1.01,0,1.241,.085,.82,m.timber);
    box(t,0,.627,0,.103,.752,.135,m.graphite);
    box(t,0,.248,0,.66,.081,.396,m.graphite);
    for(const side of [-1,1])stool(k,turn(t,0,side*.771,side>0?0:Math.PI),.441,true);
    post.strut(t(0,2.576,0),t(0,4.079,0),.029);
    oval(t(0,2.51,0),.231,.236,.231,m.opal,1);
  }
  for(const [x,z,size] of [[-6.661,-6.017,.933],[4.362,-12.286,1.126],[-4.127,-19.824,1.402]]){
    planter(k,f,x,z,size,false);
  }
  for(let j=0;j<3;j++)stool(k,turn(f,2.862,-6.532-j*1.142,Math.PI/2),.748);
  const woven=run(k.p[20],k.inset[0]);
  const half=length(k.p[20],k.inset[0])/2-.215;
  face(woven,-half,half,4.659,8.44,-.446,m.vitrine);
  for(let i=0;i<23;i++) {
    const x=(i/22-.5)*(2*half-.857);
    for(const d of [-1,1])post.strut(woven(x-d*.418,4.661,-.379),woven(x+d*.418,8.419,-.379),.056);
  }
  box(woven,0,4.62,-.302,half*2,.149,.329,m.bronze);
  box(woven,0,4.518,-.305,half*2-.047,.072,.183,m.honey);
  for(let j=0;j<6;j++) {
    const x=(j/5-.5)*(2*half-1.282);
    post.strut(woven(x,2.893,-.852),woven(x,4.684,-.852),.022);
    oval(woven(x,2.833,-.852),.158,.166,.158,m.opal);
  }
}

export function shops(k:Podium) {
  re(k);
  lokal(k);
}
