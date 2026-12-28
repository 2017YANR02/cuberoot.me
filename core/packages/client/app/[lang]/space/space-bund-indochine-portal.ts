import * as THREE from 'three';
import type { Face, Point } from './space-shanghai-block';
import { move, pair, seq, type BankKit } from './space-bund-indochine-kit';

// Enamel and engraved lettering sit flush with their individual plates.
// Only the roof sign requires full letter returns.
function inscriptions(k: BankKit, f: Face) {
  const { m, box, place, font } = k;
  const enamel = (str: string, x: number, y: number, z: number, w: number, h: number, mat: THREE.Material) => {
    for (const ch of str) if (!font.data.glyphs[ch]) throw Error('Missing Bund 29 inscription glyph ' + ch);
    const geo = new THREE.ShapeGeometry(font.generateShapes(str,1), h<.061 ? 1 : 2);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(w/size.x,h/size.y,1);
    const idx = geo.index!.array, p = geo.getAttribute('position'), keep: number[] = [];
    for (let i=0; i<idx.length; i+=3) {
      const a=idx[i], b=idx[i+1], c=idx[i+2];
      const area = (p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a)) -
        (p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
      if (Math.abs(area)>2e-8) keep.push(a,b,c);
    }
    geo.setIndex(keep);
    place(f,geo,[x,y,z],mat);
  };
  box(f,0,4.418,.598,.401,.291,.039,m.gold);
  enamel('29',0,4.456,.623,.264,.148,m.iron);
  enamel('中山东一路',0,4.325,.624,.29,.044,m.iron);
  // Both plates follow the photograph published 23 November 2026.
  // Transcribe only legible headings and hours; omit the tiny footnotes.
  const x = 2.443;
  box(f,-x,2.085,.083,.817,1.047,.063,m.rose);
  box(f,-x,2.342,.119,.814,.519,.023,m.rose);
  enamel('营业时间',-x,2.514,.138,.347,.072,m.gold);
  enamel('OPENING HOURS',-x,2.447,.137,.329,.031,m.gold);
  enamel('公司业务 个人业务',-x-.123,2.371,.138,.294,.031,m.gold);
  enamel('个人业务',-x-.195,2.277,.138,.149,.029,m.gold);
  enamel('9:00-17:00',-x+.171,2.348,.138,.175,.032,m.gold);
  enamel('9:00-16:30',-x+.171,2.262,.138,.175,.032,m.gold);
  k.pane(f,-x,2.196,.137,.543,.006,m.gold);
  enamel('Bank',-x-.231,1.963,.126,.226,.081,m.gold);
  enamel('中国光大银行',-x+.154,1.974,.126,.355,.057,m.gold);
  enamel('私人银行(上海)中心',-x,1.842,.125,.596,.055,m.gold);
  enamel('上海外滩支行',-x,1.703,.125,.487,.062,m.gold);
  box(f,x,2.337,.094,.817,.541,.069,m.zinc);
  box(f,x,2.337,.121,.808,.531,.032,m.cream);
  k.annulus(f,x,2.531,.144,.026,.005,m.gold,1,10);
  enamel('全国重点文物保护单位',x,2.476,.144,.485,.035,m.iron);
  k.pane(f,x,2.448,.143,.601,.005,m.zinc);
  enamel('上海外滩建筑群',x,2.394,.144,.267,.029,m.iron);
  enamel('东方汇理银行大楼',x,2.332,.144,.56,.057,m.iron);
  enamel('中山东一路29号',x,2.258,.144,.243,.028,m.iron);
  for (const s of pair) for (const t of pair) {
    place(f,new THREE.CircleGeometry(.012,7),[x+s*.347,2.334+t*.206,.143],m.iron);
    for (const row of [1.817,2.342]) place(f,new THREE.CircleGeometry(.014,7),
      [-x+s*.347,row+t*.201,.135],m.zinc);
  }
}

function brokenPediment(k: BankKit, f: Face) {
  const { m, box, course, lathe, place, relief, thread } = k;
  place(f,new THREE.CircleGeometry(1.597,22,0,Math.PI),[0,4.928,-1.044],m.shade);
  box(f,0,4.447,-.226,3.161,1.044,1.533,m.carving);
  box(f,0,4.061,-.154,3.177,.097,1.465,m.edge);
  box(f,0,4.356,.54,3.208,.491,.069,m.block);
  box(f,0,4.17,.581,3.243,.037,.066,m.edge);
  for (const i of seq(3)) {
    const u=(i-1)*.727;
    for (const s of pair) {
      box(f,u+s*.313,3.924,-.183,.047,.032,1.004,m.edge);
      box(f,u,3.923,-.183+s*.485,.602,.036,.051,m.edge);
    }
  }
  for (const i of seq(5)) {
    const x = (i-2)*.681;
    k.strip(f,x,4.134,.577,.212,.025,.064,m.carving,'x');
    for (const j of seq(5)) k.pane(f,x+(j-2)*.041,4.107,.599,.031,.034,m.edge);
  }
  course(f,0,4.63,0,3.426,[[0,-.712],[0,.494],[.124,.547],[.16,.622],
    [.224,.641],[.269,.704],[.336,.741],[.427,.749],[.427,-.712]],m.edge);
  for (const j of seq(9)) box(f,(j-4)*.369,4.798,.574,.187,.155,.279,m.carving);
  // The silhouette falls away under each scroll, leaving two cutouts
  // through to the shadow of the niche. The urn has a separate plinth.
  const side: Point[] = [[1.535,5.028],[1.51,5.271],[1.437,5.516],[1.26,5.769],
    [1.047,5.927],[.812,6.014],[.632,6.004],[.483,5.924],[.402,5.792],
    [.412,5.634],[.503,5.509],[.639,5.462],[.8,5.498],[.903,5.598],
    [.876,5.427],[.807,5.293],[.683,5.188],[.526,5.153],[.373,5.173],[.247,5.272],[.188,5.473]];
  relief(f,[...side,...side.slice().reverse().map(([x,y]): Point=>[-x,y])],-.206,.503,m.carving);
  for (const s of pair) {
    const outline: Point[] = [[1.534,5.051],[1.45,5.43],[1.242,5.756],[.949,5.953],
      [.703,5.997],[.513,5.929],[.407,5.754],[.466,5.571],[.628,5.503],
      [.779,5.558],[.824,5.701],[.754,5.817],[.631,5.825],[.552,5.738],[.591,5.642],[.68,5.647]];
    thread(f,outline.map(([x,y],i)=>[s*x,y,.594+.041*i/outline.length]),.039,m.edge,39,5);
    thread(f,outline.slice(0,6).map(([x,y],i)=>[s*(x-.087*Math.cos(i*.323)),y-.098*Math.sin(i*.323),.53]),
      .036,m.edge,10);
    place(f,new THREE.CylinderGeometry(.245,.202,.691,16).rotateX(Math.PI/2),
      [s*.649,5.721,.264],m.carving);
    for (const i of seq(9)) {
      const a = i*Math.PI*2/9;
      place(f,new THREE.OctahedronGeometry(1).scale(.024,.055,.022).rotateZ(a),
        [s*.649-.066*Math.sin(a),5.721+.066*Math.cos(a),.634],m.carving);
    }
    k.oval(f,s*.649,5.721,.651,.038,.038,.032,m.edge,6);
    const haunch: Point[] = [[1.461,5.006],[1.411,5.282],[1.296,5.521],[1.091,5.75],[.875,5.831],
      [.726,5.857],[.629,6.009],[.791,6.026],[1.064,5.942],[1.26,5.791],[1.468,5.504],[1.548,5.244],[1.561,5.006]];
    relief(f,haunch.map(([x,y])=>[s*x,y]),.215,.384,m.edge);
  }
  box(f,0,5.43,.108,.369,.194,.415,m.carving);
  box(f,0,5.529,.119,.471,.073,.514,m.edge);
  box(f,0,5.228,.292,.037,.381,.061,m.edge);
  lathe(f,0,5.539,.139,[[.187,.0],[.201,.061],[.143,.123],[.097,.136],[.092,.184],
    [.121,.188],[.122,.213],[.173,.247],[.215,.316],[.237,.489],[.254,.494],
    [.251,.526],[.207,.55],[.129,.556],[.092,.661],[.123,.686],
    [.12,.737],[.101,.797],[.054,.866],[.018,.891]],m.carving,16);
  thread(f,[[-.172,6.009,.304],[-.109,5.922,.366],[0,5.879,.378],[.109,5.922,.366],
    [.172,6.009,.304]],.022,m.edge,9);
  for (const s of pair) for (const j of seq(3))
    place(f,new THREE.IcosahedronGeometry(1).scale(.029,.069,.033).rotateZ(s*(.18+j*.531)),
      [s*(.166-j*.044),5.927-j*.019,.317+.033*j],m.edge);
  for (const i of seq(3)) {
    const y = 6.243+i*.044, r = .118-i*.019;
    thread(f,[[-r,y+.042,.147],[0,y,.165+r],[r,y-.046,.147]],.012,m.edge,7);
  }
  k.oval(f,0,6.421,.139,.029,.026,.031,m.edge,7);
}

function bronzeLeaf(k: BankKit, f: Face, s: number) {
  const { m, box, pane, place } = k;
  // Fold both leaves back inside the reveals, as photographed during
  // business hours. Their pierced roundels remain visible at the jambs.
  const leaf = move(f,s*1.026,-.81,s*1.387);
  const x = -s*.503;
  for (const a of pair) box(leaf,x+a*.465,1.948,0,.097,3.215,.129,m.copper);
  for (const [y,h] of [[.437,.216],[1.722,.103],[2.228,.097],[3.48,.152]]) {
    box(leaf,x,y,0,.911,h,.131,m.copper);
  }
  for (const i of seq(4)) {
    const u=x+(i-1.5)*.205;
    box(leaf,u,2.004,-.031,.024,2.846,.092,m.copper);
    for (const j of seq(10)) {
      const y=.649+.226*j+(j>=5?.576:0);
      place(leaf,new THREE.CircleGeometry(.091,11),[u,y,.027],m.copper);
    }
  }
  box(leaf,x,1.959,.006,.69,.419,.075,m.copper);
  pane(leaf,x,1.967,.056,.54,.299,m.teak);
  for (const y of [1.336,2.155]) box(leaf,x-.372*s,y,.093,.056,.067,.176,m.gold);
  k.lathe(leaf,x-.372*s,1.749,.161,[[.015,-.451],[.029,-.421],[.021,-.392],
    [.021,.392],[.029,.421],[.015,.451]],m.copper,9);
  for (const y of [1.298,2.2])
    k.oval(leaf,x-.372*s,y,.161,.036,.033,.036,m.copper,6);
}

function wallFixtures(k: BankKit, f: Face) {
  const { m, box, place } = k;
  for (const s of pair) {
    const foot = move(f,10.672*s);
    box(foot,0,3.139,.097,.185,.214,.177,m.zinc);
    box(foot,0,3.133,.218,.067,.069,.349,m.zinc);
    box(foot,0,3.218,.373,.072,.183,.061,m.zinc);
    const head = move(foot,0,.381,s*.963);
    place(head,new THREE.BoxGeometry(.138,.116,.358).rotateX(.275),[0,3.319,.028],m.cream);
    place(head,new THREE.BoxGeometry(.111,.089,.049).rotateX(.275),[0,3.265,.213],m.iron);
    k.strip(f,s*10.456,8.109,.175,1.075,.213,.386,m.carving);
  }
}

export function entrance(k: BankKit, f: Face) {
  const { m, box, lathe, course } = k;
  box(f,0,-.13,-.402,2.959,.572,2.288,m.shade);
  box(f,0,.193,-.701,2.649,.242,2.389,m.aggregate);
  box(f,0,.31,-.726,2.481,.049,2.523,m.carving);
  for (const s of pair) {
    box(f,s*1.337,1.996,-.489,.471,3.922,.912,m.shade);
    for (const j of seq(9)) {
      box(f,s*1.335,.514+.398*j,-.178,.479,.361,.461,m.block);
      k.strip(f,s*1.185,.514+.398*j,-.551,.245,.36,.613,m.block);
    }
    const x = 1.386*s, z = .286;
    box(f,x,.145,z,.603,.367,.727,m.block);
    box(f,x,.326,z,.579,.092,.618,m.carving);
    lathe(f,x,0,z,[[.245,.35],[.281,.404],[.276,.45],[.226,.482],
      [.219,.536],[.257,.573],[.255,.612],[.21,.659],[.185,3.631],
      [.197,3.669],[.211,3.682],[.212,3.699],[.193,3.738],
      [.217,3.782],[.243,3.82],[.24,3.869],[.217,3.893]],m.shaft,19);
    box(f,x,3.886,z,.533,.107,.555,m.carving);
    bronzeLeaf(k,f,s);
    course(f,s*.996,3.574,-.791,.176,[[0,0],[0,.152],[.137,.152],[.207,.112],[.292,0]],m.teak);
    box(f,s*.987,1.942,-.849,.147,3.239,.148,m.copper);
  }
  box(f,0,3.726,-.842,2.034,.374,.194,m.teak);
  box(f,0,3.641,-.722,1.986,.064,.102,m.copper);
  brokenPediment(k,f);
  wallFixtures(k,f);
  inscriptions(k,f);
}
