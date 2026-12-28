import { localFace, type Face } from './space-shanghai-block';
import { rotaryDoor } from './space-shanghai-tower-fittings';
import type { Vec3 } from './space-state';
import { pi, signs, south, type Hotel } from './space-shanghai-bund-renaissance-kit';
import { monogram, plaque, print } from './space-shanghai-bund-renaissance-signs';
import { orchid, printPanel, sofa } from './space-shanghai-bund-renaissance-furnishings';

function luggageCart(k:Hotel,x:number,z:number) {
  const {m,box,soft,drum,bead}=k;
  const f=localFace(x,z,.11);
  for(const s of signs) {
    for(const t of signs) {
      const [a,,b]=f(s*.447,0,t*.27);
      bead(m.black,[a,.083,b],.083,.081,.044,.11);
      drum(m.steel,[a,.165,b],.034,.114,6);
    }
    const arch=(d:number,y:number)=>f(d,y,s*.269);
    m.gold.chain([arch(-.489,.239),arch(-.489,1.349),arch(-.438,1.504),arch(-.275,1.667),arch(0,1.742),
      arch(.275,1.667),arch(.438,1.504),arch(.489,1.349),arch(.489,.239)],.041,8);
    m.gold.strut(f(s*.489,.94,-.269),f(s*.489,.94,.269),.039,6);
  }
  m.gold.strut(f(0,1.742,-.269),f(0,1.742,.269),.044,6);
  bead(m.gold,[x,1.793,z],.07,.067,.07);
  box(m.gold,x,.213,z,1.107,.083,.71,.11);
  box(m.wine,x,.267,z,1.075,.031,.665,.11);
  for(const s of signs) {
    const h=s===1?.715:.551;
    soft(s===1?m.blue:m.leather,f,[.401,h,.38],[s*.224,.283+h/2,0],.051);
    for(const t of signs) {
      k.part(m.black,f,[.023,h-.025,.392],[s*.224+t*.107,.283+h/2,0]);
      m.steel.strut(f(s*.224+t*.086,.267+h,0),f(s*.224+t*.086,.35+h,0),.021);
    }
    m.black.strut(f(s*.224-.096,.35+h,0),f(s*.224+.096,.35+h,0),.034);
  }
}

function hedge(k:Hotel,x:number,z:number,w:number,d:number) {
  const {m,box,bead}=k;
  box(m.black,x,.177,z,w,.377,d);
  box(m.paving,x,.368,z,w+.037,.069,d+.037);
  box(m.leaf,x,.533,z,w-.122,.352,d-.116);
  const count=Math.floor((w+d)*2.1);
  for(let i=0;i<count;i++) {
    const u=(i+.5)/count-.5;
    const cx=x+(w-.299)*(w>d?u:Math.sin(i*3.85)*.26);
    const cz=z+(d-.297)*(w>d?Math.sin(i*2.27)*.26:u);
    bead(m.leaf,[cx,.681+.049*Math.sin(i*1.6),cz],.388,.266,.387,i*2.44);
  }
}
function marker(k:Hotel) {
  const {m,part,box}=k;
  const face=localFace(-29.97,14.25,pi/2);
  part(m.black,face,[4.209,3.36,.442],[0,2.286,0]);
  part(m.wood,face,[4.151,.197,.42],[0,.527,0]);
  part(m.black,face,[4.187,.564,.576],[0,.245,0]);
  plaque(k,face,m.opal,[0,2.133,.231],3.024);
  hedge(k,-30.637,14.22,.815,5.5);
  hedge(k,-27.147,16.496,5.332,.889);
  hedge(k,12.8,16.88,8.498,1.13);
  hedge(k,21.69,16.88,5.333,1.13);
  for(let i=0;i<3;i++) {
    const x=-28.619+i*.747;
    k.drum(m.black,[x,.124,14.706],.178,.228,10);
    k.drum(m.steel,[x,4.27,14.706],.051,8.417,8);
    k.bead(m.gold,[x,8.5,14.706],.082,.108,.082);
  }
  box(m.gold,-25.207,2.38,15.593,.779,.54,.064);
  print(k,south,m.black,'159',[-25.21,2.386,15.631],.47,.289);
}

function planter(k:Hotel,x:number,z:number) {
  const {m,drum}=k;
  drum(m.bronze,[x,.346,z],.191,.677,10,.316);
  drum(m.gold,[x,.667,z],.324,.031,10);
  k.disk(m.wood,[x,.694,z],.303,.303,10);
  for (let j=0;j<23;j++) {
    const a=j*2.4, height=.514+.542*(j%4)/3;
    const p=(r:number,h:number,s=0):Vec3=>[x+r*Math.cos(a)-s*Math.sin(a),
      .692+height*h,z+r*Math.sin(a)+s*Math.cos(a)];
    const base=p(.029,0),tip=p(.517-.343*(j%4)/3,.723+.061*(j%5));
    const l=p(.193,.621,-.075), r=p(.193,.621,.075), mid=p(.172,.665);
    m.leaf.quad(base,l,tip,mid);
    m.leaf.quad(mid,tip,r,base);
  }
}

function concierge(k:Hotel) {
  const {m,box,span,mat,pane,downlight}=k;
  box(m.wall,-3.68,3.954,8.574,14.46,.226,10.821);
  span(m.wall,3.154,3.391,-.031,3.912,-3.58,13.227);
  span(m.wood,-1.502,3.286,-.035,3.917,-3.532,-3.411);
  span(m.wall,-10.977,3.16,3.854,4.028,-3.449,3.234);
  span(m.wood,-11.005,-10.857,-.04,3.856,3.222,13.341);
  span(m.wall,-1.53,-1.28,-.013,3.85,-3.5,-2.404);
  for (const s of signs) {
    box(m.wood,-5.04,3.41,s*3.43,7.18,.926,.273);
    box(m.gold,-5.04,3.192,s*3.584,7.06,.032,.049);
  }
  print(k,south,m.opal,'LOBBY   L',[-5.04,3.38,3.583],1.741,.202);
  m.opal.chain([[-6.179,3.38,3.592],[-6.603,3.38,3.592]],.028);
  m.opal.chain([[-6.484,3.469,3.592],[-6.604,3.38,3.592],[-6.484,3.292,3.592]],.028);
  for(let j=0;j<15;j++) {
    const x=-8.193+.45*j;
    box(m.gold,x,1.452,3.506,.012,2.867,.019);
  }
  box(m.black,-5.05,.269,3.856,5.367,.497,.578);
  box(m.oak,-5.05,.513,3.856,5.411,.058,.608);
  for(let i=0;i<4;i++) softBench(k,-7.048+i*1.334);
  planter(k,-8.132,3.972);
  planter(k,-1.963,3.969);
  printPanel(k,localFace(3.112,8.937,pi/2),0,1.893,.019,1.297,1.071);
  for(let i=0;i<24;i++) {
    const z=3.65+i*.405;
    for (let j=0;j<5;j++) {
      const a=-10.55+j*2.672+(i%2)*.823;
      mat(i%5===0?m.paving:m.oak,a,a+1.724,z,z+.136,.005);
    }
  }
  for(const x of [-9.546,-6.041,-2.46,1.547]) {
    box(m.wood,x,3.796,8.316,.477,.081,9.43);
    for(const z of [4.459,6.56,8.671,10.823,12.385]) downlight(x,3.755,z,.091);
  }
  for (const z of [4.59,12.05]) box(m.glow,-3.941,3.829,z,13.188,.034,.045);
  // Bronze luggage counter below the warm back wall, with a dark
  // toe recess and illuminated book-matched stone beneath the ledge.
  box(m.wood,1.251,1.91,5.482,3.8,3.842,.301);
  box(m.gold,1.251,2.042,5.648,2.828,2.509,.057);
  box(m.black,1.251,2.042,5.683,2.728,2.405,.048);
  monogram(k,south,m.opal,[1.25,2.276,5.716],.83,.044);
  print(k,south,m.opal,'CONCIERGE',[1.25,1.498,5.721],1.924,.161);
  box(m.black,.997,.494,7.546,3.482,.961,.649);
  box(m.glow,.998,.537,7.885,3.334,.718,.05);
  for (let i=0;i<12;i++) box(m.gold,-.619+i*.293,.533,7.914,.024,.733,.017);
  box(m.marble,1,.996,7.546,3.693,.085,.802);
  box(m.bronze,.575,1.154,7.56,.068,.254,.038);
  box(m.black,.575,1.312,7.526,.556,.33,.057);
  box(m.gold,1.875,1.129,7.823,.297,.163,.032);
  orchid(k,[2.352,1.044,7.59],1.35);
  sofa(k,2.48,.003,10.98,pi/2,2.69,m.leather);
  luggageCart(k,-9.908,10.628);
  for (const z of [4.809,7.616]) {
    const s=localFace(-10.826,z,-pi/2);
    pane(m.gold,s,-.651,.651,1.051,2.295,.011);
    pane(m.wood,s,-.605,.605,1.101,2.247,.013);
    monogram(k,s,m.oak,[0,1.662,.021],.81,.016);
  }
}

function softBench(k:Hotel,x:number) {
  k.soft(k.m.leather,south,[1.319,.091,.581],[x,.571,3.856],.043);
}

function award(k:Hotel,f:Face,x:number) {
  const {part,m}=k;
  part(m.gold,f,[.37,.534,.039],[x,1.795,.067]);
  for (let j=0;j<5;j++) {
    const ray=(i:number):Vec3=>f(x+(j-2)*.061+.025*Math.sin(i*2*pi/5),
      1.825+.026*Math.cos(i*2*pi/5),.091);
    for (let i=0;i<5;i++) m.wood.triangle(f(x+(j-2)*.061,1.825,.091),ray(i+2),ray(i));
  }
  print(k,f,m.wood,'HOTEL',[x,1.701,.091],.228,.041);
}
function portal(k:Hotel) {
  const {m,box,span,pane,drum,downlight}=k;
  const f=localFace(-12.602,14.632,0);
  span(m.black,-14.716,-10.492,-.052,4.529,13.152,14.63);
  span(m.black,-10.492,-10.286,-.047,4.531,13.148,14.62);
  plaque(k,f,m.steel,[-.22,2.298,.021],2.79);
  award(k,f,1.697);
  box(m.steel,-11.013,.629,14.819,.407,1.26,.268);
  pane(m.black,south,-11.164,-10.867,.46,1.081,14.957);
  monogram(k,south,m.gold,[-11.018,.797,14.968],.163,.004);
  // Keep the revolving leaves visible. The separate sliding door to
  // their east is parked open, as in the recent entrance photograph.
  rotaryDoor({g:k.g,bronze:m.steel.material,seal:m.black.material,light:m.opal.material,
    trim:m.bronze.material,glass:m.clear.material},[-8.673,13.271],.011,3.12,1.501,pi/2);
  for (const x of [-10.213,-7.112,-5.175,-3.647,-1.552,.56,2.693,3.274]) {
    box(m.steel,x,1.536,13.283,.081,3.073,.126);
  }
  pane(m.clear,south,-5.176,3.342,.025,3.143,13.275);
  pane(m.clear,south,-5.154,-3.617,.049,2.843,13.375);
  pane(m.clear,south,-10.31,3.344,3.13,4.43,13.279);
  box(m.steel,-6.19,2.998,13.359,2.018,.307,.236);
  box(m.bronze,-6.19,2.952,13.495,.197,.094,.049);
  box(m.steel,-.915,.073,13.256,8.544,.17,.115);
  for (const y of [.874,.973]) pane(m.opal,south,-5.15,3.136,y,y+.026,13.392);
  monogram(k,south,m.opal,[-4.496,1.563,13.391],.458,.008);
  for(const x of [-6.918,-5.41]) {
    drum(m.steel,[x,.435,14.267],.064,.861,10);
    drum(m.bronze,[x,.764,14.267],.068,.052,10);
  }
  box(m.steel,-3.475,3.833,13.864,13.653,1.412,1.287);
  for(let i=0;i<6;i++) box(m.bronze,-8.267+1.87*i,3.832,14.508,.016,1.392,.012);
  for(let i=0;i<3;i++) {
    const angle=pi/2+i*2*pi/3+.179;
    const s=Math.cos(angle)<0?-1:1;
    const pane=localFace(-8.673,13.271,angle+(s<0?pi:0));
    monogram(k,pane,m.opal,[s*.832,1.631,.016],.352,.002);
  }
  for(const x of [-7.869,-4.47]) {
    k.drum(m.gold,[x,.017,14.475],.164,.024,12);
    k.disk(m.glow,[x,.031,14.475],.151,.146,14);
  }
  k.mat(m.black,-6.984,-5.284,12.687,14.077,.013);
  for(let j=0;j<16;j++) {
    const z=12.731+j*.083;
    k.mat(m.vents,-6.972,-5.293,z,z+.039,.018);
  }
  for(let i=0;i<7;i++) monogram(k,south,m.black,[-9.202+1.87*i,3.563,14.512],.174,.007);
  box(m.bronze,-5.642,4.749,16.984,19.175,.31,5.658);
  box(m.wall,-5.642,4.579,17.02,18.984,.062,5.495);
  box(m.gold,-5.64,4.566,19.761,19.122,.097,.197);
  for (let i=0;i<4;i++) {
    const x=-14.301+i*5.763;
    m.steel.strut([x,7.263,14.602],[x,4.899,18.964],.084,8);
    box(m.bronze,x,7.253,14.66,.21,.253,.206);
    box(m.steel,x,4.945,18.97,.247,.112,.341);
  }
  for (let i=0;i<8;i++) {
    const x=-13.692+2.276*i;
    for (const z of [15.693,18.836]) downlight(x,4.547,z,.125);
    box(m.steel,x-1.03,4.547,17.142,.023,.029,4.972);
  }
}

export function arrival(k:Hotel) {
  const {m,span,box}=k;
  // The entrance lane is way/822854042 at local z=22.3..23. Keep the
  // kerb and the entire sign island on the hotel side of its carriageway.
  span(m.paving,-38.42,27.513,-.21,-.024,-23.078,19.788);
  box(m.stone,-5.394,-.074,19.79,66.167,.114,.219);
  for (const x of [-34.04,-31.15,-24.91,-21.16,-17.11,-2.66,3.74,8.45,18.25,25.1]) {
    box(m.black,x,.216,19.149,.222,.495,.221);
    box(m.glow,x,.481,19.149,.209,.065,.216);
    box(m.steel,x,.523,19.149,.235,.033,.235);
  }
  portal(k);
  marker(k);
  concierge(k);
}
