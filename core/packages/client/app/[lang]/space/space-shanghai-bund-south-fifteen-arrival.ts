import { localFace, type Point, type Plan } from './space-shanghai-block';
import { bay, entry, lobby, pair, pi, river, street, type Fifteen } from './space-shanghai-bund-south-fifteen-kit';

function fanlight(k: Fifteen, x: number, hotel: boolean) {
  const {m,rect,pane}=k;
  const spring=3.809, r=hotel?2.107:1.949;
  const point=(i: number, radius: number, depth: number) =>
    river(x+Math.cos(i*pi/20)*radius,spring+Math.sin(i*pi/20)*radius,depth);
  const glass=hotel ? m.glass : m.shop;
  for (let i=0;i<20;i++) {
    const a=point(i,r,-.306), b=point(i+1,r,-.306);
    glass.triangle(river(x,spring,-.306),a,b);
    // Actual arched opening with a separate intrados, radial joints
    // and moulded voussoirs. The centre stone projects past the spring.
    m.base.quad(a,point(i,r,.093),point(i+1,r,.093),b);
    const h=hotel?lobby-.029:lobby-.032;
    const p=point(i,r,.048), q=point(i+1,r,.048);
    m.base.quad(p,[p[0],h,p[2]],[q[0],h,q[2]],q);
    if (hotel) {
      const u=point(i,r,-.307), v=point(i+1,r,-.307);
      m.ivory.quad(u,v,[v[0],h,v[2]],[u[0],h,u[2]]);
    }
    const z=i===9||i===10?.292:.243;
    const outer=hotel?r+.213:r+.245;
    m.trim.quad(point(i+.02,r,z),point(i+.02,outer,z),point(i+.98,outer,z),point(i+.98,r,z));
    m.trim.quad(point(i,r,.039),point(i,outer,.044),point(i,outer,z),point(i,r,z));
    m.trim.quad(point(i,outer,.039),point(i+1,outer,.039),point(i+1,outer,z),point(i,outer,z));
    m.trim.quad(point(i,r,.039),point(i,r,z),point(i+1,r,z),point(i+1,r,.039));
    m.frame.strut(point(i,r-.028,-.246),point(i+1,r-.028,-.246),.092);
    m.frame.strut(point(i,r*.548,-.257),point(i+1,r*.548,-.257),.05);
    if (i>0 && i%4===0) m.frame.strut(point(i,.064,-.273),point(i,r-.052,-.273),.059);
  }
  rect(m.frame,river,x,spring,-.259,2*r,.112,.133);
  if (!hotel) {
    const h=spring-entry;
    pane(m.shop,river,x,entry+h/2,-.31,2*r,h);
    for (const dx of [-1.897,-1.018,0,1.018,1.897]) rect(m.frame,river,x+dx,entry+h/2,-.258,.086,h,.085);
    for (const sig of pair) rect(m.brass,river,x+sig*.108,1.64,-.17,.043,.826,.056);
    rect(m.frame,river,x,3.261,.278,6.21,.468,1.07);
    rect(m.line,river,x,3.034,.828,6.097,.027,.038);
    k.print(m.neon,river,x>0?'BUND 15':'平安银行',[x,3.275,.825],x>0?2.034:1.467,.256);
  } else {
    // The revolving drum sits behind the arch. The independent right
    // sidelight is open all the way to the arrival hall.
    const cy=entry+1.381, z=-1.061;
    for (const above of [false,true]) {
      const y=above?entry+2.743:entry+.012;
      k.drum(above?m.frame:m.dark,x,y,z,1.313,above?.134:.022,1.313,32);
      if (above) k.drum(m.globe,x,y-.081,z,1.218,.031,1.218,32);
    }
    k.drum(m.brass,x,cy,z,.068,2.697,.068,12);
    for (const t of pair) {
      const path=Array.from({length:10},(_,j)=>river(x+t*1.238*Math.cos((j-4.5)*.156),entry,z+1.238*Math.sin((j-4.5)*.156)));
      for (let i=1;i<path.length;i++) {
        const [a,b]=[path[i-1],path[i]];
        m.glass.quad(a,[a[0],entry+2.683,a[2]],[b[0],entry+2.683,b[2]],b);
      }
      for (const p of [path[0],path[9]]) rect(m.frame,river,p[0],cy,p[2],.061,2.712,.064);
      for (const y of [entry+.111,entry+2.633]) m.brass.chain(path.map(([u,,v])=>[u,y,v]),.046);
      rect(m.frame,river,2.111*t,(spring+entry)/2,-.295,.068,spring-entry,.152);
      const wing=localFace(t*2.064,-.281,t>0?1.424:0);
      rect(m.glass,wing,.397,cy,0,.788,2.703,.022);
      for (const y of [entry+.074,entry+2.674]) rect(m.frame,wing,.39,y,0,.83,.097,.081);
      for (const dx of [.013,.784]) rect(m.frame,wing,dx,cy,0,.048,2.707,.093);
      rect(m.brass,wing,.671,1.617,.084,.039,.718,.046);
      for (const y of [1.279,1.941]) rect(m.brass,wing,.671,y,.048,.04,.039,.095);
    }
    for (let j=0;j<3;j++) {
      const f=localFace(x,z,.38+2*pi*j/3);
      pane(m.glass,f,.622,cy,0,1.177,2.577);
      for (const y of [entry+.076,entry+2.619]) rect(m.frame,f,.627,y,0,1.19,.065,.057);
      rect(m.brass,f,1.205,cy,0,.038,2.627,.054);
      rect(m.brass,f,.724,1.49,.043,.831,.034,.06);
    }
    pane(m.glass,river,0,3.528,-.32,4.215,.524);
    rect(m.frame,river,0,3.284,-.252,4.223,.074,.123);
  }
  // The glazed transom and sill above the two open side aisles
  // remain separate from the spandrel of the second-floor café.
  for (const sig of pair) {
    const width=bay/2-r;
    rect(m.base,river,x+sig*(r+width/2),lobby/2,-.242,width+.01,lobby,.654);
    rect(m.trim,river,x+sig*(r+.12),spring/2,.145,.219,spring,.234);
    rect(m.trim,river,x+sig*(r+.11),spring-.136,.169,.485,.239,.376);
  }
}

// These two letters are channel strokes, since the shared road-sign
// subset contains neither of the first two characters in the name.
function channels(k: Fifteen, offset: number, y: number, z: number, scale: number) {
  const {m}=k;
  const characters: Plan[][]=[
    [
      [[.078,.899],[.223,.766]],[[.053,.588],[.204,.588],[.204,.199],[.068,.083]],
      [[.187,.199],[.341,.112],[.592,.073],[.968,.073]],
      [[.537,.972],[.449,.836],[.298,.717]],[[.48,.86],[.783,.86],[.667,.692]],
      [[.372,.686],[.879,.686],[.879,.457],[.372,.457],[.372,.686]],
      [[.627,.692],[.603,.497],[.554,.348],[.443,.247],[.318,.202]],
      [[.671,.452],[.671,.242],[.703,.211],[.88,.211],[.915,.239],[.923,.327]],
      [[.746,.409],[.832,.318]],
    ],
    [
      [[.433,.96],[.546,.874]],[[.232,.794],[.866,.794],[.866,.596],[.231,.596]],
      [[.227,.807],[.22,.461],[.173,.248],[.065,.079]],
      [[.499,.539],[.499,.048]],[[.674,.544],[.674,.052]],
      [[.29,.456],[.494,.456]],[[.275,.316],[.501,.316]],[[.246,.146],[.494,.192]],
      [[.676,.46],[.914,.46]],[[.675,.313],[.892,.313]],[[.674,.162],[.941,.162]],
    ],
  ];
  characters.forEach((paths,i)=>paths.forEach(path=>{
    m.neon.chain(path.map(([x,v])=>[offset+(i*1.154+x)*scale,y+(v-.5)*scale,z]),.071*scale,4,false,.035);
  }));
}

function canopy(k: Fifteen) {
  const {m,box,print,slab}=k;
  // Two radiused corners and a convex fascia projecting over the steps.
  const rim=(d: number): Plan => {
    const path: Plan=[[-3.92-d,-.062],[3.92+d,-.062]];
    for (const t of [1,-1]) {
      for (let i=0;i<=6;i++) {
        const theta=t>0?pi*i/12:pi/2+pi*i/12;
        path.push([t*3.125+(.795+d)*Math.cos(theta),1.203+(.795+d)*Math.sin(theta)]);
      }
    }
    return path;
  };
  slab(m.frame,rim(.017),3.37,.514);
  slab(m.brass,rim(.046),3.841,.076);
  slab(m.neon,rim(.011),3.326,.038);
  slab(m.frame,rim(-.11),3.277,.067);
  for (const t of pair) {
    m.frame.strut([t*3.195,3.884,1.764],[t*3.195,5.451,.05],.049,6);
    m.frame.strut([t*3.158,5.45,.056],[t*3.233,5.45,.056],.136,8);
    for (let j=0;j<3;j++) k.drum(m.neon,t*(1.596+j*.754),3.269,1.43,.088,.023,.088,12);
    box(m.brass,t*2.665,3.633,2.031,.021,.237,.034);
    print(m.neon,river,'BUND 15',[t*2.075,3.643,2.024],.923,.179);
  }
  print(m.neon,river,'UrCove',[-.478,3.642,2.026],1.523,.315,.031);
  print(m.neon,river,'by HYATT',[.806,3.636,2.029],.93,.141);
  box(m.frame,0,3.95,1.939,4.871,.063,.115);
  box(m.frame,0,4.234,1.889,4.877,.619,.049);
  box(m.brass,0,4.543,1.889,4.871,.017,.071);
  channels(k,-2.264,4.243,1.955,.525);
  print(m.neon,river,'酒店',[-.544,4.246,1.938],1.063,.479,.04);
  print(m.neon,river,'凯悦集团旗下品牌',[1.229,4.171,1.932],2.163,.208);
}

function calf(k: Fifteen) {
  // Small free-standing red bull by the door. Keep the step to its left clear.
  const {m,oval,drum,box}=k;
  const x=2.798,z=.949,y=street;
  drum(m.frame,x,y+.052,z,.497,.104,.488,22);
  for (const t of pair) {
    drum(m.red,x+t*.15,y+.284,z,.096,.38,.119,9);
    oval(m.red,x+t*.144,y+.18,z+.036,.247,.131,.286);
    oval(m.red,x+t*.311,y+.551,z+.005,.165,.347,.194);
    oval(m.red,x+t*.368,y+1.021,z-.04,.225,.119,.143);
    const horn: Point[]=[[.21,1.125],[.32,1.156],[.411,1.244],[.423,1.322]];
    for (let j=1;j<horn.length;j++) m.brass.strut(
      [x+t*horn[j-1][0],y+horn[j-1][1],z-.065],[x+t*horn[j][0],y+horn[j][1],z-.065],.131-j*.028,8);
    oval(m.frame,x+t*.133,y+.998,z+.243,.063,.078,.067,8);
    oval(m.frame,x+t*.091,y+.838,z+.373,.037,.043,.04,8);
  }
  oval(m.red,x,y+.543,z,.643,.547,.46);
  oval(m.red,x,y+.952,z,.779,.561,.568,14);
  oval(m.clay,x,y+.834,z+.227,.467,.265,.317,12);
  box(m.brass,x,y+.673,z+.194,.264,.062,.041);
  oval(m.brass,x,y+.592,z+.231,.116,.13,.106,8);
}

function streetDetails(k: Fifteen) {
  const {m,box,drum,rect,print,span}=k;
  span(m.pavers,-42.85,43.315,.014,street,-.052,3.095);
  for (let i=0;i<2;i++) {
    const w=4.717-.106*i, front=1.245-.369*i, top=street+(entry-street)*(i+1)/2;
    span(m.trim,-w/2,w/2,street-.024*i,top,-.264,front);
    box(m.frame,0,top-.002,front-.062,w-.113,.009,.021);
  }
  for (const t of pair) {
    const u=t*4.085;
    drum(m.slate,u,street+1.261,2.728,.043,2.522,.043,10);
    drum(m.frame,u,street+.123,2.728,.106,.246,.081,10);
    const f=localFace(u,2.728,t*.43);
    rect(m.frame,f,0,1.665,.019,.683,1.516,.075);
    rect(m.ivory,f,0,1.654,.063,.638,1.435,.022);
    rect(m.ink,f,0,2.24,.081,.633,.263,.022);
    print(m.neon,f,'上海公交',[0,2.279,.096],.433,.083);
    print(m.neon,f,'BUS STOP',[0,2.167,.096],.349,.042);
    print(m.dark,f,'中山东二路金陵东路',[0,2.014,.086],.582,.065);
    (t===-1?['33','55','65']:['305','317','576']).forEach((line,i)=>{
      const y=1.801-i*.302;
      rect(m.red,f,-.184,y,.087,.191,.145,.018);
      print(m.neon,f,line,[-.184,y,.101],.139,.071);
      for (let j=0;j<3;j++) rect(m.slate,f,.101,y+.044-j*.046,.08,.322-j*.031,.012,.022);
    });
    for (const y of [.935,2.458]) drum(m.slate,u,y,2.728,.071,.078,.071,9);
    const x=t*2.513;
    box(m.frame,x,2.313,.279,.163,.84,.14);
    box(m.neon,x,2.315,.381,.092,.694,.087);
    for (const y of [1.916,2.716]) box(m.brass,x,y,.365,.212,.082,.193);
  }
  const f=localFace(-2.66,.653,.112);
  rect(m.frame,f,0,1.278,0,.53,2.121,.153);
  rect(m.brass,f,0,2.289,.078,.51,.016,.027);
  print(m.neon,f,'UrCove',[0,1.866,.084],.412,.096);
  print(m.neon,f,'by HYATT',[0,1.732,.084],.277,.049);
  print(m.neon,f,'SHANGHAI ON THE BUND',[0,1.441,.085],.47,.041);
  print(m.neon,f,'BUND 15',[0,.639,.085],.414,.091);
  const board=localFace(-3.383,1.058,.222);
  rect(m.frame,board,0,street+.029,0,.609,.058,.452);
  rect(m.red,board,0,street+.705,0,.564,1.341,.098);
  print(m.linen,board,'UrCove',[0,street+1.156,.056],.452,.095);
  print(m.linen,board,'2F',[0,street+.845,.057],.273,.204);
  print(m.linen,board,'LOBBY',[0,street+.638,.056],.334,.072);
  m.linen.chain([board(-.153,street+.352,.06),board(.142,street+.352,.06)],.024);
  for (const t of pair) m.linen.strut(board(.034,street+.352+t*.073,.06),board(.146,street+.352,.06),.024);
  box(m.ink,3.122,1.768,.113,.747,.576,.069);
  print(m.ivory,river,'中山东二路',[3.122,1.938,.151],.628,.104);
  print(m.ivory,river,'15',[3.122,1.675,.151],.319,.267);
  calf(k);
}

export function arrival(k: Fifteen) {
  const {m,pane,rect,relief}=k;
  for (let i=-8;i<=8;i++) {
    const x=i*bay, clear=Math.abs(i)<=1;
    if (i===0 || Math.abs(i)===6) {
      fanlight(k,x,i===0);
      continue;
    }
    const w=3.526, bottom=.773, top=5.634, h=top-bottom;
    for (const t of pair) {
      const u=x+t*(bay+w)/4;
      rect(m.base,river,u,lobby/2,-.227,(bay-w)/2+.014,lobby,.611);
      relief(m.slate,river,u,.453,.094,(bay-w)/2+.031,.572,.238);
      for (let j=1;j<=6;j++) pane(m.slate,river,u,.221+j*.805,.085,(bay-w)/2,.027);
      for (const dx of [.227,.482]) rect(m.frame,river,x+t*dx*w,(top+bottom)/2,-.25,.073,h+.012,.109);
    }
    rect(m.base,river,x,bottom/2,-.153,w+.012,bottom,.498);
    rect(m.base,river,x,(top+lobby)/2,-.164,w+.027,lobby-top,.504);
    rect(m.trim,river,x,bottom-.054,-.045,w+.171,.133,.452);
    pane(clear?m.glass:m.shop,river,x,(top+bottom)/2,-.276,w+.014,h+.004);
    for (const y of [bottom+.033,3.614,top-.027]) rect(m.frame,river,x,y,-.235,w,.084,.118);
    if (Math.abs(i)>=5) {
      for (const t of pair) pane(m.frame,river,x+t*.266,2.121,-.201,.062,2.966);
    }
  }
  canopy(k);
  streetDetails(k);
}

