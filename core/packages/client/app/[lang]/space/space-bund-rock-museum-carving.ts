import * as THREE from 'three';
import { localFace, type Plan } from './space-shanghai-block';
import { half, pair, range, street as f, type Kit } from './space-bund-rock-museum-kit';

// The seal script reads right to left. Stroke paths follow the rubbing-like
// shadows in the west elevation, instead of modern printed Chinese type.
const seals: Plan[][] = [
  [ // hui (traditional)
    [[-.4,.11],[-.305,.242],[0,.5],[.308,.232],[.396,.112]],
    [[-.265,.189],[-.183,.239],[.165,.239],[.261,.172]],
    [[-.314,.147],[-.312,.014],[-.26,-.045],[-.036,-.046],[-.036,.132]],
    [[.311,.147],[.311,.014],[.26,-.045],[.042,-.046],[.042,.132]],
    [[-.197,.127],[-.153,.052]],[[.198,.127],[.148,.05]],
    [[-.227,-.152],[-.228,-.342],[-.188,-.414],[.186,-.414],[.23,-.34],[.23,-.15],[-.186,-.15]],
    [[-.21,-.265],[.2,-.265]],
  ],
  [ // 文
    [[-.331,-.079],[-.329,.154],[-.285,.264],[0,.413],[.297,.26],[.344,.164],[.344,-.078]],
    [[-.184,-.44],[-.184,-.174],[-.136,-.03],[.171,.235]],
    [[.17,-.44],[.17,-.14],[.122,-.032],[-.17,.235]],
    [[-.024,.41],[.025,.472]],
  ],
  [ // 洲
    ...[-.259,0,.259].flatMap((u):Plan[]=>[
      [[u-.091,.332],[u-.044,.402],[u+.028,.41],[u+.083,.363],[u+.067,.272],[u-.021,.19],[u-.023,.129]],
      [[u-.095,.052],[u-.025,.111],[u+.061,.077],[u+.073,.007],[u+.014,-.067],[u-.017,-.16],[u-.017,-.441]],
    ]),
  ],
  [ // ya (traditional)
    [[-.355,.386],[-.316,.429],[.291,.429],[.346,.386]],
    [[-.354,-.389],[-.244,-.389]],[[-.163,-.389],[.146,-.389]],[[.24,-.389],[.349,-.389]],
    ...pair.flatMap((s):Plan[]=>[
      [[s*.128,.408],[s*.128,.237],[s*.179,.19],[s*.299,.19],[s*.329,.243],[s*.329,.321]],
      [[s*.346,.04],[s*.277,.086],[s*.127,.086],[s*.118,-.141],[s*.17,-.316],[s*.201,-.395]],
    ]),
  ],
];

function cartouche(k: Kit) {
  const {box,cut,line,m} = k;
  box(f,0,9.334,-.34,4.731,1.418,.376,m.trim);
  cut(f,[[-2.261,9.976],[-2.261,8.89],[-2.188,8.812],[2.188,8.812],[2.261,8.89],[2.261,9.976]],
    -.166,.048,m.chalk);
  for(const [index,paths] of seals.entries()) for (const [j,path] of paths.entries()) {
    const marks= (dy:number):Plan => path.map(([x,y])=>[(index-1.5)*.977+.61*x,9.367+.596*y+dy]);
    line(f,marks(.003),-.121,.024,.0085+j*.00022,m.relief);
    line(f,marks(-.004),-.119,.009,.01+j*.00024,m.trim);
  }
  for(const s of pair) {
    box(f,.962*s,8.612,-.292,.243,.267,.445,m.trim);
    for(const i of range(3)) {
      const cx=.962*s+(i-1)*.066;
      k.band(f,cx,8.621,-.076,.018,.014,.015,.18,5.34,9,m.relief);
      k.band(f,cx,8.547,-.076,.018,.014,.015,3.36,8.41,9,m.relief);
    }
  }
}

function frieze(k: Kit, x:number) {
  const {box,band,cut,line,m} = k;
  const w=half-2.718+.031;
  box(f,x,22.689,-.6,w,1.471,1.237,m.trim);
  box(f,x,21.973,-.54,w+.019,.073,1.15,m.chalk);
  box(f,x,22.24,.048,w-.087,.076,.098,m.relief);
  box(f,x,22.305,.055,w-.09,.061,.103,m.chalk);
  box(f,x,23.204,.036,w+.014,.073,.091,m.chalk);
  for (const s of pair) {
    for(const i of range(10)) box(f,x+s*(1.015+i*.074),22.747,.037,.05,.835,.067,m.chalk);
    const xc=x+s*.527;
    // Paired cloud scrolls surround a central lobe. Each arc has its own
    // return, including the short flares on the outside of the volute.
    for(const [r,mat] of [[.178,m.chalk],[.133,m.relief],[.084,m.chalk]] as const)
      band(f,xc,22.661,.017,r,.039,.068,-.42,5.43,15,mat);
    for(const j of range(8)) {
      const a=j*.305+.12;
      line(f,[[xc+s*.266*Math.cos(a),22.67+.266*Math.sin(a)],
        [xc+s*.36*Math.cos(a+.095),22.67+.36*Math.sin(a+.095)]],.017,.052,.061,m.relief);
    }
    line(f,[[x+s*.076,22.755],[x+s*.183,22.882],[xc,22.887],[xc+.21*s,22.767],
      [xc+.211*s,22.483],[xc+.307*s,22.378]],.028,.04,.072,m.chalk);
    line(f,[[xc,22.551],[x+s*.204,22.551],[x+s*.081,22.394]],.023,.037,.062,m.relief);
  }
  cut(f,[[x-.203,22.655],[x,22.542],[x+.203,22.655],[x+.12,22.83],[x,23.003],[x-.12,22.83]],.022,.087,m.chalk);
  line(f,[[x-.073,22.681],[x,22.739],[x+.072,22.677]],.103,.031,.019,m.relief);
}

function crest(k: Kit) {
  const {box,line,g,m} = k;
  box(f,0,24.733,-.656,6.483,.352,.672,m.trim);
  box(f,0,25.086,-.652,4.158,1.369,.809,m.trim);
  box(f,0,25.107,-.25,3.932,1.097,.098,m.chalk);
  box(f,0,25.731,-.546,4.263,.306,.916,m.trim);
  box(f,0,25.865,-.505,4.299,.061,.894,m.chalk);
  box(f,0,24.407,-.517,4.242,.086,.843,m.relief);
  // Broad, almost square bowls and the high crossbar of the carved initials.
  const initials:Plan[]=[
    [[-1.286,-.274],[-1.286,.264],[-.9,.264],[-.843,.225],[-.843,.078],[-.889,.029],[-1.273,.029]],
    [[-1.074,.028],[-.843,-.269]],
    [[-.259,-.267],[0,.266],[.258,-.267]],
    [[-.156,-.064],[.154,-.064]],
    [[1.242,.254],[.864,.254],[.816,.212],[.816,.047],[.859,.007],[1.173,.007],
      [1.217,-.032],[1.217,-.217],[1.161,-.259],[.809,-.259]],
  ];
  for(const [i,stroke] of initials.entries()) {
    const path:Plan=stroke.map(([x,y])=>[x,y+25.015]);
    line(f,path,-.204,.047,.009+i*.0007,m.relief);
    line(f,path.map(([x,y])=>[x,y-.004]),-.2,.022,.011+i*.0009,m.lime);
  }
  for(const x of [-.668,.421,1.393]) box(f,x,24.777,-.195,.051,.06,.021,m.relief);
  for(const s of pair) {
    const returnFace=localFace(1.073*s,0,-Math.PI/2);
    for(const j of [-1,0,1])
      k.band(returnFace,.131,24.553,.11*j-.046,.244,.092,.092,-1.571,.18,14,m.chalk);
    // Low, tiered stone finials flanking the Roman initials.
    const x=2.954*s;
    box(f,x,24.944,-.671,.601,.256,.694,m.trim);
    box(f,x,25.179,-.657,.558,.431,.638,m.relief);
    for(const i of range(3)) {
      const y=25.076+.146*i;
      box(f,x,y,-.641,.592-i*.018,.063,.681-i*.031,m.trim);
      for (const a of pair) box(f,x+a*.182,y+.047,-.32-.016*i,.081,.096,.08,m.trim);
    }
    for(const a of pair) g.add(new THREE.IcosahedronGeometry(.078,0),m.chalk,f(x+.138*a,25.33,-.266));
  }
  box(f,.727,24.371,-.195,.307,.148,.145,m.zinc);
  box(f,.727,24.344,-.117,.212,.075,.026,m.light);
}

function balcony(k: Kit) {
  const { box, cut, band, m } = k;
  box(f,0,4.33,.09,6.874,.329,1.345,m.trim);
  box(f,0,4.491,.104,6.881,.043,1.37,m.chalk);
  box(f,0,4.144,.231,6.775,.058,1.017,m.relief);
  const bracket:Plan = [[-.042,3.647],[.301,3.647],[.388,3.672],[.479,3.753],
    [.576,3.799],[.619,3.884],[.633,3.989],[.683,4.023],[.683,4.142],[-.042,4.142]];
  for (const x of [-3.142,-1.047,1.047,3.142]) {
    const edge=localFace(x,0,-Math.PI/2);
    cut(edge,bracket.map(([z,y])=>[-z,y]),-.243,.486,m.trim);
    for (const [y,z] of [[3.724,.46],[3.83,.585],[4.012,.665],[4.089,.681]])
      box(f,x,y,z,.49,.028,.028,m.chalk);
    box(f,x,5.172,.51,.455,1.329,.43,m.trim);
    for (const sign of pair) box(f,x+sign*.192,5.174,.73,.019,1.263,.029,m.chalk);
    box(f,x,5.807,.509,.409,.083,.382,m.relief);
    box(f,x,6.061,.507,.428,.422,.426,m.trim);
    for (const i of range(4)) for(const j of range(4)) {
      const u=x+(i-1.5)*.097, v=6.063+(j-1.5)*.097;
      const a=(i+j)%2 ? .27:Math.PI+.27;
      band(f,u,v,.715,.022,.012,.017,a,a+5.23,7,m.relief);
      box(f,u,v,.726,.018,.018,.017,m.chalk);
    }
  }
  for (const x of [-2.095,0,2.095]) {
    for(const y of [4.746,5.504]) box(f,x,y,.515,1.656,.136,.203,m.trim);
    box(f,x,5.125,.524,1.661,.323,.18,m.relief);
    for(const i of range(19)) box(f,x+.086*(i-9),5.126,.591,.077,.336,.092,m.trim);
    for(const [y,s] of [[4.877,1],[5.366,-1]]) {
      box(f,x,y,.546,.139,.203,.141,m.trim);
      for(const a of pair) band(f,x+a*.047,y,.613,.029,.017,.026,s*a>0?.5:2.2,
        (s*a>0?.5:2.2)+4.75,9,m.chalk);
    }
  }
  for(const s of pair) {
    for (const y of [4.743,5.504]) box(f,s*3.137,.001+y,.149,.176,.132,.391,m.trim);
    box(f,3.137*s,5.124,.14,.165,.321,.35,m.trim);
  }
}

export function stoneCarvings(k: Kit) {
  for(const s of pair) frieze(k,s*(half+2.718)/2);
  cartouche(k);
  crest(k);
  balcony(k);
}
