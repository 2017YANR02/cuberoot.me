import { tree } from './space-shanghai-planting';
import type { Plan } from './space-shanghai-block';
import { ground as y, halfTurn, quarter, signs, type Studio, type Frame } from './space-shanghai-hang-seng-kit';

const landing=y+5.58;

// Floor joints pass around the darker diamond inserts in the main aisle.
// Keep the entrance walk on the same plane as the external compass rose.
function pavement(k:Studio){
  const {m,root}=k;
  k.floorFinish(m.limestone,[[-18.06,10.3],[12.86,10.3],[12.86,27.69],[8.47,27.69],[8.47,33.18],
    [-8.47,33.18],[-8.47,27.3],[-12.43,27.3],[-12.43,27.18],[-18.06,27.18]],0,y,[
    [-18.06,12.86,10.3,27.18],[-12.43,12.86,27.18,27.3],[-8.47,12.86,27.3,27.69],[-8.47,8.47,27.69,33.18],
  ],.716);
  const base=y+.003;
  for(let i=-12;i<=9;i++) {
    const x=i*1.416, end = Math.abs(i)<=5 ? 33.18 : 27.169;
    root.quad(m.reveal,[x-.008,base,end],[x+.008,base,end],[x+.008,base,10.41],[x-.008,base,10.41]);
  }
  for(let j=0;j<=15;j++){
    const z=32.893-j*1.416;
    const l=z>27.16?-8.47:-18,r=z>27.65?8.47:12.8;
    root.quad(m.reveal,[l,base+.001,z+.008],[r,base+.001,z+.008],[r,base+.001,z-.008],[l,base+.001,z-.008]);
    if(j%2===0&&j>=2&&j<=12)for(let i=-4;i<=4;i++){
      if((Math.abs(i)<2&&j>4)||(j<3&&i%2===0))continue;
      const x=i*1.416,r=.244;
      root.quad(m.inlay,[x,base+.005,z+r],[x+r,base+.005,z],[x,base+.005,z-r],[x-r,base+.005,z]);
    }
  }
  root.box(m.wool,0,y+.015,32.51,8.36,.026,1.227);
  for(let j=0;j<9;j++)root.box(m.inlay,0,y+.032,31.992+j*.122,8.364,.006,.018);
}

function lifts(k:Studio, f:Frame, base:number) {
  const {m}=k;
  f.box(m.clay,0,base+2.678,-.276,17.36,5.36,.43);
  f.box(m.plaster,0,base+5.317,.608,17.36,.133,1.369);
  f.box(m.metal,0,base+5.245,1.292,17.36,.136,.075);
  for(let i=-2;i<=2;i++) {
    const x=i*3.25;
    f.box(m.frame,x,base+1.347,0,1.953,2.694,.189);
    for(const s of signs) {
      f.box(m.metal,x+s*.397,base+1.224,.105,.781,2.448,.045);
      f.box(m.coping,x+s*.879,base+1.346,.108,.176,2.692,.105);
    }
    f.box(m.ink,x,base+2.558,.114,.434,.135,.084);
    f.box(m.line,x,base+2.566,.162,.106,.061,.023);
    if(i<2) {
      f.box(m.metal,x+1.591,base+1.194,.037,.226,.467,.052);
      f.box(m.light,x+1.591,base+1.203,.072,.082,.081,.023);
    }
    f.box(m.light,x,base+5.223,.964,2.16,.068,.114);
  }
}

// The twin escalators are modelled as separate flights. 31 risers keep the
// step height below 0.227 m. The arcs at the ends sit outside each walkway.
function escalators(k:Studio) {
  const {m,root}=k;
  const z0=26.309,z1=15.707,rise=.18,run=(z0-z1)/31;
  for(const s of signs) {
    const f=root.sub(s*1.394,0);
    k.shadow(s*1.394,z0-1.415,1.582,5.44,y);
    f.box(m.inlay,0,y+.034,z0+.652,1.656,.061,1.304);
    f.box(m.metal,0,landing+.018,z1-.511,1.517,.041,1.046);
    for(let j=0;j<31;j++) {
      const z=z0-j*run, h=y+rise*(j+1);
      f.quad(m.frame,[-.631,h,z],[.631,h,z],[.631,h,z-run],[-.631,h,z-run]);
      f.face(m.metal,-.632,.632,h-rise,h,z);
      f.face(m.line,-.631,.631,h-.018,h,z+.003);
    }
    f.quad(m.inlay,[-.799,y-.008,z0-1.094],[-.799,landing-.591,z1],[.799,landing-.591,z1],[.799,y-.008,z0-1.094]);
    for(const p of signs) {
      const x=p*.713;
      f.bar(m.metal,[x,y+.148,z0+.17],[x,landing+.097,z1-.083],.217,4,.221);
      f.quad(m.glass,[x,y+.147,z0],[x,y+1.132,z0],[x,landing+1.132,z1],[x,landing+.063,z1]);
      const q=.799*p;
      if (p<0) f.quad(m.metal,[q,y-.008,z0-1.094],[q,y+.132,z0],[q,landing+.069,z1],[q,landing-.591,z1]);
      else f.quad(m.metal,[q,landing-.591,z1],[q,landing+.069,z1],[q,y+.132,z0],[q,y-.008,z0-1.094]);
      f.bar(m.ink,[x,y+1.127,z0],[x,landing+1.127,z1],.091,8);
      for(const [z,base,dir] of [[z0,y,1],[z1,landing,-1]]) {
        const end=z+dir*.718;
        f.quad(m.glass,[x,base+.128,z],[x,base+1.121,z],[x,base+1.121,end],[x,base+.128,end]);
        f.bar(m.ink,[x,base+1.127,z],[x,base+1.127,end],.091,8);
        f.box(m.metal,x,base+.153,z+dir*.471,.238,.252,.946);
        for (let i=0;i<8;i++) {
          const a=i*halfTurn/8,b=(i+1)*halfTurn/8;
          const h=(v:number)=>base+.692+.435*Math.cos(v);
          const d=(v:number)=>end+dir*.435*Math.sin(v);
          f.bar(m.ink,[x,h(a),d(a)],[x,h(b),d(b)],.092,6);
          k.batch(m.glass).triangle(f.f(x,base+.692,end),f.f(x,h(a),d(a)),f.f(x,h(b),d(b)));
        }
      }
    }
  }
  root.box(m.plaster,0,landing-.262,13.019,17.347,.524,5.376);
  root.quad(m.glass,[-.512,landing,z1],[-.512,landing+1.12,z1],[.512,landing+1.12,z1],[.512,landing,z1]);
  root.bar(m.metal,[-.512,landing+1.13,z1],[.512,landing+1.13,z1],.084,6);
  for(const v of [-.512,.512])root.bar(m.metal,[v,landing,z1],[v,landing+1.13,z1],.057);
  for(const s of signs){
    const path:Plan=[];
    for(let i=0;i<=10;i++){
      const t=quarter*i/10;
      path.push([s*(5.292-1.762*Math.cos(t)),20.45+1.762*Math.sin(t)]);
    }
    path.push([s*8.667,22.212]);
    const plan:Plan=[[s*3.53,15.702],...path,[s*8.667,15.702]];
    k.slab(m.plaster,plan,landing-.746,.775);
    for(const [i,[x,z]] of path.entries()){
      if(i===0)continue;
      const [a,b]=path[i-1];
      root.quad(m.glass,[a,landing,b],[a,landing+1.107,b],[x,landing+1.107,z],[x,landing,z]);
      root.bar(m.metal,[a,landing+1.126,b],[x,landing+1.126,z],.089,6);
      root.bar(m.light,[a,landing-.168,b+.037],[x,landing-.168,z+.037],.035);
      root.bar(m.clay,[a,landing-.111,b],[x,landing-.111,z],.139,4,.074);
      if(i%2===0)root.bar(m.metal,[x,landing,z],[x,landing+1.117,z],.051);
      if(i===4||i===8||i===11){
        const grille=root.sub((a+x)*.5,(b+z)*.5,s*Math.atan2(z-b,Math.abs(x-a)));
        grille.drum(m.metal,0,landing-.752,0,.128,.036,.128,12);
        grille.box(m.frame,0,landing-.47,.012,.179,.179,.034);
        for(let j=-1;j<=1;j++)grille.box(m.metal,0,landing-.472+.037*j,.033,.162,.013,.011);
      }
    }
    for(const [x,z,a,b] of [[3.53,15.705,3.53,20.45],[2.28,15.712,3.53,15.712]]) {
      root.quad(m.glass,[s*x,landing+.029,z],[s*x,landing+1.103,z],[s*a,landing+1.103,b],[s*a,landing+.029,b]);
      root.bar(m.metal,[s*x,landing+1.138,z],[s*a,landing+1.138,b],.091,6);
      root.bar(m.metal,[s*x,landing,z],[s*x,landing+1.138,z],.061);
    }
    for(let i=0;i<5;i++)root.drum(m.light,s*(4.257+i*.879),landing-.772,21.052,.086,.054,.086,8);
  }
}

function atrium(k:Studio) {
  const {m,root}=k;
  lifts(k,root.sub(0,10.662),y);
  lifts(k,root.sub(0,10.662),landing);
  root.box(m.plaster,0,11.849,18.731,25.69,.07,16.625);
  root.box(m.light,0,11.775,25.816,15.806,.098,.16);
  for (const s of signs) {
    root.box(m.plaster,8.969*s,10.061,21.758,2.577,3.56,10.88);
    root.box(m.light,7.635*s,11.584,21.185,.117,.182,9.474);
    root.box(m.clay,8.664*s,8.712,13.018,.282,6.291,5.251);
    root.box(m.clay,8.165*s,6.028,24.791,.832,11.676,.936);
    k.shadow(s*8.165,24.791,.832,.936,y);
    for (const z of [15.72,20.65]) {
      const x=5.469*s;
      root.drum(m.clay,x,6.063,z,.761,11.72,.761,18);
      root.drum(m.metal,x,.321,z,.794,.231,.795,18);
      root.drum(m.metal,x,11.714,z,.827,.32,.795,18);
      for(let i=1;i<6;i++)root.drum(m.reveal,x,.465+1.793*i,z,.768,.027,.768,18);
      k.shadow(x,z,1.58,1.58,y);
    }
    for(let j=0;j<8;j++) {
      root.drum(m.light,s*6.961,11.779,12.339+1.831*j,.113,.092,.113,8);
      root.drum(m.light,s*1.789,11.779,12.339+1.831*j,.113,.092,.113,8);
    }
  }
  const f=root.sub(-6.319,25.268,-.18);
  f.cushion(m.oak,0,.762,0,2.779,1.11,1.168,.232);
  f.cushion(m.marble,0,1.363,0,2.847,.111,1.221,.233);
  f.box(m.metal,0,.372,.584,2.27,.126,.062);
  f.box(m.frame,0,1.566,-.16,.093,.347,.072);
  f.box(m.ink,0,1.83,-.16,.703,.427,.068);
  f.box(m.inlay,0,1.83,-.111,.639,.369,.013);
  f.box(m.green,0,.951,.588,.555,.366,.031);
  f.box(m.light,0,.948,.605,.361,.054,.019);
  const p=root.f(-10.94,y+.306,25.606);
  root.drum(m.inlay,-10.94,.64,25.606,.734,.895,.979,16);
  tree(k.g,p,6.713,1.554,m.oak,m.foliage);
  k.shadow(-6.319,25.268,2.77,1.124,y);
  k.shadow(-10.94,25.606,1.41,1.41,y);
  // Side of the branch opens onto the lobby through a pair of slid-back
  // leaves. Leave the central 2.25 metres clear on the floor and at eye level.
  root.box(m.clay,-8.66,5.014,15.001,.292,9.599,9.271);
  root.box(m.clay,-8.66,5.052,23.978,.292,9.605,4.15);
  root.box(m.clay,-8.66,6.572,20.757,.321,6.503,2.316);
  const door=root.sub(-8.66,20.768,-quarter);
  door.box(m.green,0,3.053,0,6.147,.731,.507);
  door.title(m.white,'恒生银行',-1.092,3.043,.264,1.877,.356,.039);
  door.title(m.white,'HANG SENG BANK',1.14,3.027,.261,2.222,.189,.036);
  door.badge(-2.432,3.076,.271,.24);
  for(const s of signs) {
    door.box(m.metal,s*1.129,1.476,0,.118,2.587,.231);
    door.face(m.glass,s===1?1.18:-2.179,s===1?2.179:-1.18,y,2.674,.219);
    door.box(m.metal,s*1.346,1.301,.271,.038,.841,.052);
  }
  root.box(m.plaster,8.582,4.765,15.619,.248,9.105,10.539);
  root.box(m.plaster,10.675,5.021,20.931,4.312,9.709,.25);
  root.box(m.oak,10.673,1.721,21.121,4.313,3.077,.14);
  root.box(m.clay,12.713,6.017,24.31,.22,11.716,6.62);
  for(let i=0;i<15;i++)root.box(m.reveal,8.794+.271*i,1.711,21.206,.036,2.994,.055);
  for (const z of [22.816,25.242]){
    k.shadow(10.431,z,2.266,.57,y);
    root.drum(m.oak,10.431,1.014,z,.641,.095,.643,16);
    root.drum(m.frame,10.431,.586,z,.073,.778,.073,8);
    root.drum(m.frame,10.431,.253,z,.352,.059);
    for (const s of signs){
      root.cushion(m.clay,10.431+s*.881,.68,z,.536,.16,.586,.117);
      root.cushion(m.oak,10.431+s*1.142,.873,z,.077,.799,.611,.025);
      root.box(m.frame,10.431+s*.88,.411,z,.461,.41,.411);
    }
    root.bar(m.frame,[10.431,4.42,z],[10.431,2.811,z],.018);
    root.drum(m.light,10.431,2.735,z,.224,.216,.115,12);
  }
  root.box(m.plaster,10.675,4.411,24.118,4.362,.159,6.389);
}

// Tenant unit 101 is confirmed by the bank. The partition positions and
// fittings below are a reconstruction, not a survey of the private office.
function banking(k: Studio) {
  const {m,root}=k;
  const x=-13.236;
  root.box(m.plaster,x,3.947,18.515,9.003,.131,16.137);
  root.box(m.plaster,-17.866,2.064,18.811,.284,3.76,16.948);
  root.box(m.clay,x,2.101,10.501,9.369,3.788,.186);
  root.box(m.oak,x,2.029,10.677,8.908,3.623,.139);
  root.box(m.green,x,2.11,10.778,7.482,3.443,.117);
  root.box(m.light,x,3.839,10.917,7.59,.048,.136);
  root.title(m.white,'恒生银行',x-.744,2.642,10.855,2.124,.402,.037);
  root.title(m.white,'HANG SENG BANK',x+1.7,2.627,10.856,2.298,.231,.037);
  root.badge(x-2.351,2.656,10.878,.319);
  root.cushion(m.oak,x, .761,13.245,8.379,1.104,.891,.257);
  root.cushion(m.marble,x,1.337,13.245,8.473,.094,1.036,.223);
  root.box(m.metal,x,.316,13.694,7.76,.109,.038);
  root.box(m.light,x,1.252,13.693,7.77,.023,.047);
  k.shadow(x,13.245,8.44,1.2,y);
  for(let i=0;i<3;i++) {
    const u=x+(i-1)*2.566;
    root.box(m.ink,u,1.661,13.066,.623,.389,.069);
    root.box(m.frame,u,1.478,13.081,.096,.207,.122);
    root.box(m.metal,u,1.415,13.08,.337,.028,.217);
    root.box(m.plaster,u+.31,1.409,13.447,.397,.035,.249);
    root.box(m.green,u+.295,1.43,13.478,.341,.009,.201);
    root.drum(m.green,u-.64,1.493,13.451,.082,.222,.098,8);
    root.box(m.frame,u,2.958,13.25,.723,.316,.112);
    root.title(m.light,String(i+1),u,2.956,13.315,.106,.184,.017);
    root.bar(m.metal,[u,3.09,13.25],[u,3.89,13.25],.025);
    for (const z of [12.15,16.95,21.75])root.box(m.light,u,3.855,z,.124,.055,4.105);
    if (i!==2) {
      root.box(m.clay,u+1.283,1.043,13.317,.096,1.674,1.212);
      root.face(m.glass,u+1.249,u+1.317,1.806,2.376,13.81);
    }
  }
  // Queuing aisle, low island and the seat wall leave separate paths to
  // all three counters, clear of the recessed screens and portable rails.
  for(const z of [16.383,19.487,22.591]) {
    const f=root.sub(-17.041,z,-quarter);
    f.cushion(m.oak,0,.435,0,2.761,.457,.89,.119);
    f.cushion(m.fabric,0,.73,.057,2.784,.197,.797,.101);
    f.cushion(m.fabric,0,1.076,-.406,2.788,.865,.203,.092,-.087);
    for (const s of signs)f.box(m.oak,s*1.354,.878,.044,.095,.332,.767);
    k.shadow(-17.041,z,.911,2.771,y);
  }
  for (const z of [15.566,17.428]){
    for (const u of [-14.974,-11.527]) {
      root.drum(m.metal,u,.712,z,.038,1.006,.038,8);
      root.drum(m.frame,u,.239,z,.196,.051,.191,12);
      root.drum(m.frame,u,1.157,z,.069,.162,.069,8);
    }
  }
  for(const u of [-14.974,-11.527])root.box(m.green,u,1.161,16.496,.022,.069,1.853);
  const f=root.sub(-12.469,23.909);
  k.shadow(-12.469,23.909,3.532,1.181,y);
  f.cushion(m.oak,0,.687,0,3.532,.973,1.181,.144);
  f.cushion(m.marble,0,1.2,0,3.667,.114,1.263,.157);
  for (const s of signs) {
    f.box(m.metal,s*.987,1.438,.041,.166,.347,.114);
    f.box(m.frame,s*.987,1.635,.041,.518,.402,.085);
    f.face(m.green,s*.987-.227,s*.987+.227,1.463,1.819,.094);
    f.box(m.plaster,s*.987,1.269,-.38,.422,.026,.221);
  }
  root.box(m.clay,-13.51,2.178,26.422,8.42,3.911,.151);
  root.box(m.green,-13.51,1.867,26.334,5.883,1.683,.044);
  root.box(m.light,-13.51,2.597,26.301,5.751,.061,.055);
}

export function hall(k:Studio) {
  pavement(k);
  escalators(k);
  atrium(k);
  banking(k);
}
