import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { lettering, localFace, onFace, panel, ribbon, type Face, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { SquarePalette } from './space-bund-chen-square';
import { bundDeckY, bundParkEdge, bundPlazaY, bundWestX } from './space-bund-promenade-grade';
import { printSign } from './space-bund-chen-square-inscriptions';
import labels from './space-shanghai-inscriptions.json';

function facade(g: CityGeometry, m: SquarePalette, font: Font, f: Face) {
  const box=(u:number,y:number,v:number,w:number,h:number,d:number,mat:THREE.Material)=>
    panel(g,f,[w,h,d],[u,y,v],mat);
  const text=(label:string,u:number,y:number,v:number,w:number,h:number,mat:THREE.Material,slant=0)=>
    printSign(g,f,font,label,[u,y,v],w,h,mat,slant);
  const disc=(u:number,y:number,v:number,r:number,d:number,mat:THREE.Material)=>
    onFace(g,f,new THREE.CylinderGeometry(r,r,d,40).rotateX(Math.PI/2).translate(u,y,v),mat);
  const rail=(line:Point[],v:number,r:number,mat:THREE.Material)=>{
    const curve=new THREE.CatmullRomCurve3(line.map(([x,y])=>new THREE.Vector3(...f(x,y,v))));
    g.add(new THREE.TubeGeometry(curve,line.length*2,r,7),mat);
  };
  const grille=(a:number,b:number,n:number,mat:THREE.Material)=>{
    const u=(a+b)/2, w=b-a;
    box(u,1.21,-.206,w+.009,2.48,.088,m.shade);
    for(const x of [a+.036,b-.036])box(x,1.18,-.077,.072,2.42,.188,m.frame);
    for(let j=1;j<4;j++)box(a+w*j/4,1.18,-.132,.036,2.46,.083,m.enamel);
    for(let i=0;i<n;i++)box(u,.121+2.197*i/(n-1),-.01,w-.028,.068,.083,mat);
  };
  const lintel=(a:number,b:number,bottom:number,top:number,n:number,v=0)=>{
    const w=(b-a)/n, h=top-bottom, y=(top+bottom)/2;
    box((a+b)/2,y,v-.184,b-a,h,.163,m.joint);
    for(let i=0;i<n;i++)box(a+(i+.5)*w,y,v-.055,w-.007,h-.008,.112,m.wall);
  };
  const threshold=(a:number,b:number,v:number,depth:number,h:number)=>{
    box((a+b)/2,h-.047,(v-depth)/2,b-a,.094,depth+v,m.paving);
    ribbon(g,[f(a,h,v),f(b,h,v)],[f(a,-.012,v+.256),f(b,-.012,v+.256)],m.paving);
  };
  return {box,text,disc,rail,grille,lintel,threshold};
}

// The visitor centre occupies the southern end bay, 341 Zhongshan East
// First Road. The shopfront projects ahead of the cladding. Its two arches
// have quite different profiles; the right frame also forms a small canopy.
function information(g:CityGeometry,m:SquarePalette,font:Font,f:Face) {
  const {box,text,disc,rail,threshold}=facade(g,m,font,f);
  const width=5.75, face=.334, door=2.747;
  threshold(0,width,face+.129,3.02,.064);
  box(2.875,2.945,.056,width,1.11,.556,m.shell);
  for(const [a,b] of [[0,.213],[2.206,door],[5.268,width]]) {
    box((a+b)/2,1.223,.042,b-a,2.352,.584,m.shell);
  }
  for(const x of [.024,width-.022])box(x,1.773,face+.004,.018,3.418,.017,m.white);
  box(width/2,3.478,face+.003,width-.04,.017,.018,m.white);
  for(let i=1;i<=6;i++)box(.804*i,2.969,face+.001,.004,1.044,.008,m.frame);
  const left:Point[]=[[.209,.062],[.209,1.359]];
  for(let i=0;i<=20;i++){
    const a=Math.PI*i/20;
    left.push([1.211-1.002*Math.cos(a),2.034+.975*Math.sin(a)]);
  }
  left.push([2.213,1.38],[2.213,.062]);
  const right:Point[]=[[door,.062],[door,1.435],[door,2.261]];
  for(let i=0;i<=18;i++) {
    const t=i/18;
    right.push([door+(width-door)*t,2.361+.106*t+2.409*t*(1-t)]);
  }
  for(const arc of [left,right]) {
    rail(arc,face+.009,.023,m.frame);
    rail(arc,face+.028,.013,m.white);
  }
  const screen:Face=(x,y,z=0)=>f(x,y,z+.211);
  {
    facade(g,m,font,screen).grille(.194,2.223,11,m.shell);
    const words=[
      [labels.bundWelcome,.68,2.294,.58,.237],[labels.bundWelcomeEn,1.675,2.294,.485,.153],
      [labels.bundWelcomeDe,.721,1.666,.536,.104],[labels.bundWelcomeFr,1.759,1.666,.544,.124],
      [labels.bundWelcomeIt,1.751,1.419,.345,.123],[labels.bundWelcomeSh,.617,.965,.472,.191],
      [labels.bundWelcomeEs,.781,.301,.716,.19],
    ] as const;
    for(const [word,u,y,w,h] of words) {
      box(u,y,.264,w+.022,h+.017,.052,m.shade);
      text(word,u,y,.301,w,h,m.gold);
    }
  }
  const informationName=labels.bundSightseeingTunnel.slice(0,2);
  box(4.014,4.107,.061,3.471,1.224,.18,m.enamel);
  for(let i=0;i<4;i++)box(2.714+i*.867,4.107,.18,.858,1.214,.065,m.joint);
  lettering(g,f,font,informationName,[3.621,4.094,.211],.694,.266,m.sign,.042);
  text('info',4.378,4.044,.236,.685,.331,m.steel,.381);
  text('info',4.375,4.057,.244,.685,.331,m.sign,.381);
  disc(2.507,2.926,.385,.514,.094,m.sign);
  disc(2.507,2.926,.431,.498,.015,m.white);
  disc(2.507,2.926,.444,.482,.018,m.sign);
  disc(2.161,2.931,.461,.073,.013,m.white);
  text('i',2.161,2.929,.476,.044,.113,m.sign,.365);
  text(labels.bundTouristInformation,2.589,2.958,.468,.686,.076,m.white);
  text('Shanghai Tourist Information & Service',2.589,2.89,.469,.69,.032,m.white);
  text(labels.bundRiverCruise,4.307,2.773,.368,1.061,.181,m.sign,.106);
  text('Huangpu River Cruise',4.285,2.593,.369,1.241,.118,m.sign,.196);
  box(5.547,3.157,.499,.552,.348,.345,m.sign);
  for(const y of [3.324,2.989])box(5.557,y,.674,.537,.014,.016,m.white);
  box(4.006,2.295,.122,2.545,.181,.848,m.frame);
  box(4.019,2.298,.552,2.461,.124,.023,m.glass);
  text(informationName+' info',4.007,2.298,.572,.651,.074,m.white);
  for(const z of [.47,.349])box(4.025,2.202,z,2.451,.013,.009,m.white);
  box(5.495,1.482,.359,.327,.479,.068,m.sign);
  disc(5.495,1.512,.403,.078,.019,m.white);
  text('i',5.495,1.511,.421,.044,.12,m.sign,.394);

  // Only the recessed threshold, illuminated display and visible counter
  // under the deck. No geometry continues into the underground tunnel.
  box(4.018,2.279,-1.628,2.606,.214,2.793,m.paving);
  for(const x of [2.712,5.305]) {
    box(x,1.178,-1.592,.131,2.253,2.827,m.frame);
    box(x,1.152,-.153,.143,2.193,.097,m.steel);
    box(x,1.17,-.097,.013,2.091,.011,m.white);
  }
  box(4.023,1.162,-2.979,2.666,2.243,.121,m.shell);
  box(3.967,1.371,-2.894,1.661,.876,.088,m.enamel);
  box(3.967,1.371,-2.842,1.601,.819,.024,m.sign);
  // A small relief of the Bund in the tourist display, picked out in
  // cut brass and ivory. The Customs House clock marks its central bay.
  for(let i=0;i<9;i++) {
    const x=3.273+i*.174;
    const h=[.268,.297,.237,.218,.338,.226,.203,.261,.307][i];
    box(x,1.031+h/2,-2.815,.175,h,.044,i%3===0?m.gold:m.shell);
    box(x,1.035+h,-2.802,.18,.026,.042,m.white);
    for(let k=0;k<3;k++)box(x+.047*(k-1),1.042+h/2,-2.789,.015,h-.067,.022,m.enamel);
  }
  box(3.966,1.449,-2.797,.143,.311,.063,m.letters);
  for(const y of [1.551,1.626])box(3.966,y,-2.782,.174,.032,.059,m.gold);
  disc(3.966,1.493,-2.762,.061,.014,m.enamel);
  disc(3.966,1.493,-2.751,.051,.009,m.white);
  box(3.966,1.512,-2.741,.009,.038,.009,m.enamel);
  box(3.982,1.492,-2.74,.038,.009,.008,m.enamel);
  box(3.967,1.013,-2.787,1.581,.062,.031,m.steel);
  box(3.964,.469,-2.593,2.36,.852,.557,m.shell);
  box(3.962,.916,-2.603,2.394,.058,.588,m.gold);
  for(let i=0;i<3;i++){
    box(3.112+.597*i,.492,-2.309,.008,.81,.019,m.frame);
    box(3.451+.578*i,.819,-2.297,.14,.023,.017,m.steel);
  }
  box(3.839,.111,-2.306,2.114,.096,.034,m.joint);
  text(labels.bundTouristInformation,3.951,1.944,-2.884,.941,.093,m.sign);
  box(5.049,.476,-1.547,.438,.803,1.97,m.shell);
  box(5.041,.896,-1.548,.479,.051,2.035,m.gold);
  // Side window miniature, on the cream display sill at the entrance.
  box(5.245,1.476,-1.523,.052,1.001,1.747,m.display);
  for(let i=0;i<11;i++) {
    const z=-2.336+i*.152;
    const y=.089+.054*Math.sin(i*4.16)+.031*(i%2);
    box(5.115,.924+y/2,z,.128,y,.141,m.paving);
    box(5.115,.929+y,z,.137,.012,.148,m.white);
    if(i===3||i===7)box(5.101,.966+y,z,.089,.096,.074,m.white);
    for(let j=0;j<4;j++)box(5.043,.924+y/2,z-.049+j*.032,.009,y*.71,.01,m.frame);
  }
  for(const d of [-2.402,-1.521,-.644])box(5.222,1.477,d,.034,1.042,.016,m.white);
  box(5.22,1.987,-1.523,.036,.017,1.761,m.white);
  box(4.82,2.146,-1.503,.032,.04,1.996,m.enamel);
  for(let i=0;i<5;i++) {
    const p=f(4.824,2.068,-.648-i*.416);
    g.add(new THREE.CylinderGeometry(.036,.036,.13,8),m.enamel,p);
    g.add(new THREE.CylinderGeometry(.031,.031,.014,8),m.lamp,[p[0],p[1]-.065,p[2]]);
  }
  const lamp=f(3.899,2.151,-1.094);
  g.add(new THREE.CylinderGeometry(.473,.471,.052,32).scale(1,1,.811),m.lamp,lamp);
  g.add(new THREE.TorusGeometry(.624,.012,6,40).rotateX(Math.PI/2).scale(1,1,.811),m.white,lamp);
}

// The sightseeing tunnel portal is shared with the public conveniences.
// Recess the open bays under the promenade; the underground line is outside
// this site. Do not model a second building on the deck above the portal.
function tunnel(g:CityGeometry,m:SquarePalette,font:Font,f:Face,begin:number,end:number) {
  const {box,text,disc,grille,lintel,threshold}=facade(g,m,font,f);
  const head=2.26, door=1.44;
  lintel(begin,0,head,3.5,5);
  lintel(0,end,head,3.5,17);
  lintel(begin,-3.27,-.071,head,2);
  lintel(door,1.709,-.071,head,1);
  grille(1.709,3.257,10,m.frame);
  lintel(3.257,3.513,-.071,head,1);

  threshold(-3.27,door,.137,3.462,.033);
  box(-.917,2.328,-1.716,4.739,.168,3.461,m.shade);
  for(const x of [-3.269,door])box(x,1.104,-1.724,.104,2.332,3.481,m.joint);
  box(-.901,1.112,-3.462,4.712,2.333,.085,m.shade);
  for(const x of [-.564,-2.709]) {
    const outer=x===-.564;
    const d=outer?-.273:-2.739;
    box(x,1.17,d,.336,2.286,.489,m.paving);
    box(x,.533,d,.35,1.035,.502,m.wall);
    box(x,.079,d,.363,.112,.513,m.enamel);
  }
  for(const x of [-1.929,.593]) {
    for(const v of [-.321,-1.586,-2.816]) {
      const p=f(x,2.233,v);
      g.add(new THREE.CylinderGeometry(.064,.07,.039,12),m.steel,p);
      g.add(new THREE.CylinderGeometry(.052,.053,.021,12),m.white,[p[0],p[1]-.022,p[2]]);
    }
    for(const v of [-2.519,-3.269]) {
      box(x,.664,v,.061,1.273,.059,m.steel);
      box(x,.053,v,.138,.065,.124,m.enamel);
    }
    box(x,1.274,-2.896,.081,.072,.905,m.steel);
  }
  const cam=f(.062,2.13,.019);
  g.add(new THREE.CylinderGeometry(.032,.032,.148,9),m.white,cam);
  g.add(new THREE.SphereGeometry(.076,12,8),m.enamel,[cam[0],cam[1]-.099,cam[2]]);
  g.add(new THREE.CylinderGeometry(.064,.086,.062,12),m.white,[cam[0],cam[1]-.063,cam[2]]);
  for(const [u,n] of [[-.641,'351'],[.81,'349']] as const) {
    box(u,2.396,.036,.477,.213,.064,m.gold);
    text(n,u,2.427,.078,.302,.087,m.enamel);
    text(labels.bundZhongshan,u,2.346,.078,.302,.049,m.enamel);
  }

  // Punched aluminium fascia, enamel face and applied lettering. Break
  // it on the change of bearing where the old flood wall turns by two degrees.
  const start=-1.47, finish=6.92;
  for(const [a,b] of [[start,0],[0,finish]]) {
    box((a+b)/2,2.955,.089,b-a,.764,.165,m.sign);
    for(const y of [2.578,3.333])box((a+b)/2,y,.174,b-a,.019,.024,m.steel);
  }
  const stamp=(x:number,y:number)=>{
    const cut=(x1:number,y1:number,x2:number,y2:number)=>ribbon(g,
      [f(x1,y2,.174),f(x2,y2,.174)],[f(x1,y1,.174),f(x2,y1,.174)],m.enamel);
    cut(x-.019,y-.005,x+.019,y+.005);
    cut(x-.005,y+.005,x+.005,y+.019);
    cut(x-.005,y-.019,x+.005,y-.005);
  };
  for(let i=0;i<87;i++)for(let j=0;j<7;j++)stamp(-1.413+.096*i,2.663+j*.097);
  [...labels.bundSightseeingTunnel].forEach((letter,i)=>{
    const u=-.996+i*.577;
    text(letter,u+.011,2.937,.206,.395,.433,m.shade);
    text(letter,u,2.949,.218,.395,.433,m.white);
  });
  disc(2.446,2.968,.208,.181,.051,m.steel);
  disc(2.446,2.968,.237,.147,.021,m.white);
  for(let i=0;i<2;i++) {
    const t=new THREE.TorusGeometry(.106-i*.038,.017,5,20,Math.PI*1.38);
    onFace(g,f,t.rotateZ(i?-.5:2.6).translate(2.446,2.968,.265),m.sign);
  }
  text('THE BUND SIGHTSEEING TUNNEL',4.745,2.953,.192,3.868,.186,m.white);
  box(1.898,2.128,.169,.367,.801,.412,m.enamel);
  for(const dx of [-.081,.081]) {
    disc(1.898+dx,2.413,.391,.029,.027,m.white);
    box(1.898+dx,2.323,.393,.055,.097,.014,m.white);
    for(const d of [-.018,.018])box(1.898+dx+d,2.251,.394,.022,.069,.017,m.white);
  }
  text(labels.bundRestroom.slice(0,2),1.898,2.135,.393,.262,.114,m.white);
  text(labels.bundRestroom.slice(2),1.898,1.992,.393,.262,.114,m.white);
  text('TOILET',1.898,1.844,.393,.282,.063,m.white);
  box(2.098,1.473,.085,.734,.354,.117,m.steel);
  box(2.098,1.473,.15,.693,.312,.025,m.sign);
  for(let i=0;i<5;i++)box(2.098,1.364+i*.053,.164,.62,.009,.01,m.white);

  // Preserve the glazed and louvred bays between the two photographed
  // doorways, without committing to a changing retail tenancy.
  const panes=(a:number,b:number,n:number)=>{
    const pitch=(b-a)/n;
    for(let i=0;i<n;i++) {
      const u=a+(i+.5)*pitch;
      box(u,1.101,-.128,pitch-.008,2.364,.106,m.display);
      box(u,.108,-.049,pitch,.248,.098,m.enamel);
      box(u,2.236,-.036,pitch,.117,.104,m.enamel);
      box(u,1.094,-.019,pitch,.071,.079,m.frame);
    }
    for(let i=0;i<=n;i++)box(a+pitch*i,1.144,-.056,.06,2.338,.176,m.enamel);
  };
  panes(3.513,7.553,4);
  lintel(7.553,7.859,-.071,head,1);
  panes(7.859,11.345,3);
  for(const x of [9.51,9.696]) {
    box(x,1.063,.113,.035,.653,.036,m.steel);
    for(const y of [.781,1.337])box(x,y,.039,.029,.034,.148,m.steel);
  }
  lintel(11.345,11.618,-.071,head,1);
  grille(11.618,13.705,10,m.frame);
  lintel(13.705,14.057,-.071,head,1);
  panes(14.057,end-1.976,2);
  lintel(end-1.976,end-1.758,-.071,head,1);
  grille(end-1.758,end,10,m.frame);
}

// A shallow utility door and slatted screen face the foot of the northern
// stair. The top of this splayed wall is part of the adjacent promenade.
function southWall(g: CityGeometry, m: SquarePalette, font:Font, f:Face, span:number) {
  const {box,grille,lintel}=facade(g,m,font,f);
  const height=bundDeckY(bundParkEdge[bundParkEdge.length-1][1])-bundPlazaY;
  lintel(0,3.591,2.173,height,4);
  lintel(0,.569,-.061,2.173,1);
  grille(.569,2.025,10,m.enamel);
  lintel(2.025,2.394,-.061,2.173,1);
  box(2.993,1.044,-.081,1.216,2.258,.15,m.shade);
  box(2.998,1.097,.004,1.099,2.113,.046,m.enamel);
  for(const x of [2.498,3.503])box(x,1.081,.036,.048,2.15,.05,m.frame);
  box(3.349,.937,.092,.031,.369,.097,m.steel);
  const n=12;
  for(let j=0;j<5;j++)lintel(3.591,span,-.061+j*(height+.061)/5,-.061+(j+1)*(height+.061)/5,n);
  for(const x of [4.512,8.205,11.902]) {
    box(x,2.87,.069,.287,.17,.144,m.enamel);
    box(x,2.785,.109,.216,.041,.088,m.lamp);
  }
}

export function visitorEntrance(g: CityGeometry, m: SquarePalette, [ox,oz]: Point, font: Font) {
  const [x0,z0]=bundParkEdge[bundParkEdge.length-3];
  const [xe,ze]=bundParkEdge[bundParkEdge.length-2];
  const [x1,z1]=bundParkEdge[bundParkEdge.length-1];
  const begin=1295.6, heading=Math.atan2(ze-z0,xe-x0);
  const north=localFace(x0-ox,z0-oz,Math.atan2(z0-begin,x0-bundWestX(begin)));
  const west=localFace(x0-ox,z0-oz,heading);
  const corner=localFace(xe-ox,ze-oz,Math.atan2(z1-ze,x1-xe));
  const end=Math.hypot(xe-x0,ze-z0)-5.75;
  const portal:Face=(u,y,v=0)=>{
    const [x,,z]=u<0?north(u,y):west(u,y);
    return [x-v*Math.sin(heading),y,z+v*Math.cos(heading)];
  };
  tunnel(g,m,font,portal,-Math.hypot(z0-begin,x0-bundWestX(begin)),end);
  information(g,m,font,(u,y,v=0)=>west(end+u,y,v));
  southWall(g,m,font,corner,Math.hypot(x1-xe,z1-ze));
}
