import type { Vec3 } from './space-state';
import { halves, pi, shared, U, V, type Kit } from './space-shanghai-pudong-taikang-kit';
import { fittings, officeLevel, type Furniture } from './space-shanghai-pudong-taikang-fittings';

// Level 9. Follow the photographed sequence of green stone reception,
// oak fins, lounge, brass-framed meeting rooms and coffered coffee bar.
function reception(k:Kit, f:Furniture) {
  const {m,bar,quad,triangle}=k;
  const {piece,globe,lounge,roundTable,tree}=f;
  piece(m.jade,0,.608,15.888,4.17,1.071,.892);
  piece(m.light,0,.055,15.888,4.097,.066,.821);
  piece(m.steel,0,1.158,15.888,4.204,.044,.914);
  // Follow the grain through each cut in the green stone. Small calcite
  // seams branch off the broader ribbons and stop inside the slab.
  const veins=[
    [-1.01,.436,.22,.031],[-.672,.241,.337,.013],
    [.294,.42,-.241,.027],[1.041,.235,.203,.044],[1.393,.221,.173,.015],
  ];
  for(const [i,[u,run,wave,w]] of veins.entries()) {
    const offset=(t:number) => u + run*(2*t-1) + wave*Math.sin(5.36*t+i)
      + .042*Math.cos(18*t-i*1.241) + .024*Math.sin(35*t+i*3.1) + .008*Math.cos(91*t);
    const z=15.438-i*.00064;
    for(let l=0;l<3;l++) {
      const start=l===0?0:5+2*i+6*l;
      const stop=l===0?41:start+10+(i*5+l)%7;
      const p=(n:number,side:number):Vec3=>{
        const t=n/41;
        const split=l===0?0:(l===1?1:-1)*(n-start)*.0133;
        const breadth=w*(l?.29:1)*(.31+.223*Math.cos(16*t+i)+.251*Math.sin(32*t-i)**2);
        return [offset(t)+split+side*breadth,shared+.101+1.019*t,z-l*.0007];
      };
      for(let n=start;n<stop;n++) {
        quad(l===2?m.porcelain:m.celadon,p(n,-1),p(n+1,-1),p(n+1,1),p(n,1));
      }
    }
  }
  piece(m.oak,.201,.728,16.512,3.688,.074,.573);
  for(const u of [-.829,.829]) {
    piece(m.frame,u,1.079,16.327,.421,.306,.059);
    piece(m.steel,u,.886,16.362,.047,.244,.051);
  }
  tree(1.703,15.947,1.179,.69);
  // A continuous rectangular pendant with a dark recess above.
  piece(m.frame,0,3.057,15.736,8.902,.081,4.446);
  for(const s of halves) {
    piece(m.bronze,0,2.632,15.88+s*.654,4.613,.073,.067);
    piece(m.light,0,2.59,15.88+s*.651,4.613,.016,.058);
    piece(m.light,2.317*s,2.608,15.88,.043,.057,1.373);
    for(const v of [15.357,16.409]) bar(m.bronze,[s*2.2,shared+2.658,v],[s*2.2,shared+3.027,v],.013);
  }
  piece(m.walnut,-5.773,1.552,13.771,.097,3.093,4.213);
  for(let i=0;i<24;i++) piece(m.oak,-5.642,1.538,11.754+i*.174,.173,3.076,.086);
  piece(m.light,-5.399,3.067,13.763,.059,.036,4.175);
  const centre:Vec3=[-4.189,shared+.005,13.953];
  for(let i=0;i<28;i++) {
    const p=(j:number,r:number):Vec3=>[centre[0]+r*Math.cos(pi*j/14),centre[1],centre[2]+r*Math.sin(pi*j/14)];
    triangle(i%8<3?m.blue:m.carpet,p(i+1,1.489),p(i,1.489),centre);
  }
  for(const s of halves) lounge(-4.556,13.923+s*.748,pi*(s>0?-.408:-.592),m.porcelain,.423);
  roundTable(-4.029,13.931,.536,.267,m.marble);
  globe(-4.473,13.989,1.941,.169);
}

// A stepped tonal landscape in the same blue family as the acoustic
// panels in the published meeting-room photographs. No image texture.
function meetingRoom(k:Kit,f:Furniture) {
  const {m,quad}=k;
  const {piece,screen,meeting}=f;
  piece(m.blue,14.657,1.545,14.177,.173,3.09,4.928);
  piece(m.carpet,10.018,.004,14.158,9.134,.008,4.971);
  piece(m.porcelain,9.978,1.544,11.784,9.11,3.091,.098);
  for(let row=0;row<4;row++) {
    const p=(i:number,low:boolean):Vec3=>{
      const x=i/27;
      const line=2.37-.487*row+.21*Math.sin(17*x+row)+.153*Math.sin(31*x+2*row)+.316*Math.sin(7*x);
      return [5.509+8.93*x,shared+(low?.077:Math.max(.176,line)),11.842+.006*row];
    };
    for(let i=0;i<27;i++)quad([m.steel,m.blue,m.deep,m.frame][row],p(i+1,true),p(i+1,false),p(i,false),p(i,true));
  }
  for(let i=0;i<4;i++)piece(m.bronze,6.68+2.232*i,1.54,11.873,.012,3.08,.013);
  for(const v of [12.093,16.336])piece(m.light,10.044,3.073,v,8.744,.037,.051);
  screen(5.483,13.5,5.483,16.614,3);
  screen(5.483,16.632,14.629,16.632,7);
  piece(m.bronze,5.483,1.539,11.865,.085,3.076,.085);
  piece(m.bronze,5.483,2.863,12.639,.053,.078,1.73);
  meeting(10.134,14.187,14.403,4.715,4);
}

function pantry(k:Kit, f:Furniture) {
  const {m} = k;
  const {piece,globe,tree,screen}=f;
  piece(m.frame,7.436,3.048,20.168,27.338,.093,6.985);
  for(let i=0;i<32;i++)piece(m.oak,-6.087+i*.866,2.957,20.142,.071,.142,6.883);
  for(let i=0;i<9;i++)piece(m.oak,7.317,2.964,16.739+i*.853,27.187,.131,.066);
  for(const u of [-5.59,-2.133,1.36,4.779,8.227,11.67,15.12,18.603]) {
    for(const v of [17.978,21.41])piece(m.light,u,2.981,v,.227,.052,.222);
  }
  // Stone waterfall counter and a row of four bar stools.
  piece(m.marble,11.437,1.038,20.236,5.362,.102,1.102);
  for(const s of halves) piece(m.marble,11.437+s*2.629,.504,20.236,.105,1.008,1.104);
  for (let i=0;i<4;i++) {
    const x=9.719+i*1.178;
    piece(m.porcelain,x,.735,19.31,.466,.101,.471);
    piece(m.carpet,x,.887,19.101,.473,.328,.073);
    for(const sx of halves)for (const sv of halves) {
      k.bar(m.bronze,[x+sx*.214,shared+.02,19.31+sv*.215],[x+sx*.174,shared+.699,19.31+sv*.151],.026);
    }
    piece(m.bronze,x,.269,19.503,.389,.025,.032);
    globe(x,20.255,2.187-.164*(i%2),.148,2.983);
  }
  piece(m.oak,15.38,.448,20.25,1.143,.896,5.106);
  piece(m.porcelain,15.332,.919,20.25,1.279,.077,5.183);
  piece(m.bronze,15.924,1.983,20.237,.082,2.045,5.18);
  for(let i=0;i<5;i++) {
    const v=18.203+i*1.016;
    piece(m.porcelain,15.656,2.543,v,.490,.928,1.002);
    piece(m.light,15.664,2.062,v,.437,.06,.896);
    piece(m.frame,14.786,.441,v,.019,.774,.016);
  }
  piece(m.black,15.353,1.314,20.707,.687,.709,.852);
  piece(m.steel,14.97,1.511,20.707,.11,.255,.817);
  piece(m.celadon,14.913,1.539,20.676,.012,.127,.368);
  for(let i=0;i<4;i++)k.lathe(m.marble,[15.053,shared+.96,18.742+.227*i],[[.047,0],[.071,.154],[.052,.148],[.039,.058]],7);
  tree(15.296,22.251,.96,.82);
  // Freestanding open shelves, deliberately interrupted for the aisle.
  for (let i=0;i<=4;i++) piece(m.bronze,6.682,1.502,16.887+i*.837,.336,3.004,.043);
  for(let i=0;i<5;i++) piece(m.oak,6.682,.091+.702*i,18.563,.355,.037,3.401);
  for(let i=0;i<4;i++) tree(6.647,17.298+i*.837,.112+.702*((3*i+2)%4),.581);
  screen(16.477,16.731,21.221,16.731,4,true);
}

function banquettes(k:Kit, f:Furniture) {
  const {m}=k;
  const {piece,screen,tree,roundTable,lounge}=f;
  piece(m.oak,-10.773,1.575,16.756,9.621,3.029,.16);
  piece(m.blue,-10.759,1.425,16.843,8.364,2.53,.028);
  piece(m.oak,-10.768,2.962,18.288,9.613,.187,3.144);
  for(const u of [-13.096,-8.469]) {
    piece(m.porcelain,u,.733,18.271,1.56,.074,2.043);
    for(const s of halves) {
      piece(m.frame,u,.362,18.275+s*.662,.079,.741,.194);
      piece(m.jade,u+s*1.291,.24,18.239,.772,.48,2.739);
      piece(m.jade,u+s*1.676,.674,18.239,.176,.583,2.754);
      for(let i=-3;i<=3;i++) piece(m.leaf,u+s*1.583,.716,18.239+i*.363,.009,.437,.022);
    }
    piece(m.amber,u,1.905,16.868,.222,.211,.124);
  }
  // Communal seating facing the windows, with the oak grid carried over.
  piece(m.porcelain,.103,.193,19.46,4.299,.381,.776);
  piece(m.carpet,.103,.737,19.138,4.27,.731,.339);
  for(const x of [-1.304,1.177]) {
    roundTable(x,20.342,.681,.518,m.porcelain);
    lounge(x,21.269,pi,m.jade,.389);
    f.globe(x,20.362,2.124,.137,2.982);
  }
  for (const x of [-1.241,-.081,1.16]) tree(x,19.147,1.086,.651);
  screen(-15.614,11.931,-15.614,16.654,4,true);
  screen(-15.697,16.753,-21.201,16.753,5,true);
  screen(-5.786,15.914,-5.786,16.769,1,true);
  // The meeting suite at the back is opaque below the transom.
  piece(m.blue,-10.764,1.491,13.311,9.623,2.98,3.024);
  piece(m.porcelain,-18.399,1.513,14.318,5.561,3.041,4.617);
  piece(m.porcelain,17.984,1.491,14.066,6.486,2.982,4.753);
  tree(-16.917,18.139,0,1.262);
}

export function taikangArcc(k:Kit) {
  const {m}=k;
  const f=fittings(k,shared);
  officeLevel(k,shared);
  for(const s of halves) {
    f.piece(m.porcelain,s*11.191,1.55,11.673,20.114,3.1,.149);
    f.piece(m.porcelain,s*(U*14/16+.021),1.55,(V+11.67)/2,.133,3.1,V-11.67);
    f.piece(m.bronze,s*1.136,1.446,11.663,.071,2.892,.177);
    f.piece(m.light,s*2.904,3.069,13.266,3.108,.044,.041);
  }
  f.piece(m.bronze,0,2.884,11.672,2.318,.052,.149);
  f.piece(m.porcelain,0,2.999,11.675,2.243,.193,.131);
  reception(k,f);
  meetingRoom(k,f);
  pantry(k,f);
  banquettes(k,f);
}
