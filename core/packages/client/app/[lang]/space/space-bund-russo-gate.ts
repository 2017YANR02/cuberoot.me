import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { onFace, removeCollinearCaps, type Face, type Plan } from './space-shanghai-block';
import { shanghaiSignLetters } from './space-shanghai-signs';
import signs from './space-shanghai-inscriptions.json';
import { arc, both, offset, steps, type BankKit } from './space-bund-russo-kit';
import type { bankReliefs } from './space-bund-russo-relief';

export function bankDoors(k: BankKit, sculpture: ReturnType<typeof bankReliefs>, font: Font) {
  const {g, m, box, flat, rib, solid, edge, turned, cornice} = k;

  // The small capitals and addresses are shallow castings. Keep the font's
  // natural tracking on the English line, unlike the eight spaced characters.
  function cast(f: Face, text: string, y: number, z: number, width: number, height: number,
    depth: number, mat: THREE.Material) {
    const letters = new THREE.ExtrudeGeometry(font.generateShapes(text,1), {
      depth, bevelEnabled:false, curveSegments:height < .15 ? 1 : 2,
    });
    removeCollinearCaps(letters);
    letters.computeBoundingBox();
    const size=letters.boundingBox!.getSize(new THREE.Vector3());
    letters.center().scale(width/size.x,height/size.y,1).translate(0,y,z);
    onFace(g,f,letters,mat);
  }
  // Both gilt inscriptions use the older guo and hui forms. The second
  // 中 reaches down to the moulding, while the final 心 is much flatter.
  // Fit the stock sign glyphs independently to their photographic bounds.
  function dedication(f: Face, lintel = false) {
    const sizes = [
      [.731,.963,-.024,.059], [.662,.721,-.038,-.053], [.849,.789,.038,-.041],
      [.721,.785,-.016,.028], [.658,.846,.052,.047], [.653,.818,.027,-.061],
      [.744,1.097,-.013,.048], [.994,.542,-.037,-.035],
    ];
    const a=f(1,0), b=f(0,0);
    const angle=-Math.atan2(a[2]-b[2],a[0]-b[0]);
    [...signs.bundForeignExchangeCarving].forEach((char,i)=>{
      const [w,h,dy,rotation]=sizes[i];
      const geo=shanghaiSignLetters(font,char,1,1);
      const span=geo.boundingBox!.getSize(new THREE.Vector3());
      const width=lintel ? .079+w*.216 : w;
      const height=lintel ? .047+h*.236 : h;
      geo.scale(width/span.x,height/span.y,(lintel ? .052 : .105)/span.z);
      removeCollinearCaps(geo);
      geo.rotateZ(rotation).rotateY(angle);
      const p=lintel ? f((i-3.5)*.399,4.811+dy*.25,.714) : f((i-3.5)*1.958,16.182+dy,.409);
      g.add(geo,m.gilding,p);
    });
  }
  function gate(f: Face) {
    // Two large decorated leaves, a narrow light either side and a four-
    // part overlight. Iron ribs stand proud of the textured glass.
    const door = offset(f,0,0,-.704);
    // Keep the sidelights and overlight fixed. Split the backing at
    // the hinges so the open iron leaves reveal the stair hall.
    box(door,0,2.987,-.164,3.909,.749,.123,m.frame);
    flat(door,0,2.916,-.068,3.311,.628,m.screen);
    const bar = (x: number,y: number,w: number,h: number) => box(door,x,y,.026,w,h,.088,m.iron);
    for(const x of [-1.608,-.984,.984,1.608])bar(x,1.563,.094,3.29);
    bar(0,2.914,.094,.588);
    for(const y of [2.635,3.136]) bar(0,y,3.294,.092);
    const spray=(f: Face,x: number,y: number,size: number,angle = 0) => {
      for (let i=-1;i<2;i++) {
        const dx=Math.sin(angle+i*.885)*size,dy=Math.cos(angle+i*.885)*size;
        sculpture.leaf(f,[x,y],[x+dx,y+dy],size*.47,.047,m.graphite);
        rib(f,[[x,y],[x+dx*.793,y+dy*.793]],.066,.011,m.graphite);
      }
    };
    const iron=(f: Face, path: Plan, w=.027)=>rib(f,path,.021,w,m.graphite,.028);
    const stem=(f: Face,path: Plan,w=.024)=>{
      const curve=new THREE.SplineCurve(path.map(([x,y])=>new THREE.Vector2(x,y)));
      iron(f,curve.getPoints((path.length-1)*3).map(v=>[v.x,v.y]),w);
    };
    for(const s of both) {
      const transom=offset(door,s*.491), light=offset(door,s*1.297);
      box(door,s*1.464,1.247,-.164,.981,2.727,.123,m.frame);
      flat(light,0,1.255,-.068,.709,2.709,m.screen);
      box(light,0,.342,-.013,.676,.746,.095,m.iron);
      for(const y of [.244,.645]) bar(s*1.297,y,.7,.092);
      const angle=1.52, c=Math.cos(angle), t=s*Math.sin(angle);
      const leaf: Face=(x,y,z=0)=>door(s*.929+c*(x-s*.464)-t*z,y,t*(x-s*.464)+c*z);
      box(leaf,0,1.321,-.089,.922,2.53,.05,m.frame);
      flat(leaf,0,1.641,-.061,.89,1.941,m.screen);
      box(leaf,0,.383,-.013,.914,.666,.095,m.iron);
      for(const y of [.244,.645,2.55])box(leaf,0,y,.026,.919,.076,.088,m.iron);
      for(const x of [-.443,.443])box(leaf,x,1.325,.022,.041,2.53,.083,m.iron);
      for(const [p,w] of [[leaf,.427],[light,.241]] as const) {
        for(const y of [.431,2.885]) {
          const h=y<1 ? .132 : .191;
          iron(y>2.6 && p===leaf ? transom : p,[[-w+.054,y-h],[-w,y-h+.048],[-w,y+h-.049],[-w+.052,y+h],
            [w-.052,y+h],[w,y+h-.049],[w,y-h+.048],[w-.054,y-h],[-w+.054,y-h]],.036);
        }
        for(const t of both){
          iron(p,[[t*(w-.044),.68],[t*w,.769],[t*w,2.531],[t*(w-.052),2.603]]);
          sculpture.leaf(p,[0,.44],[t*w*.74,.464],.131,.046,m.graphite);
        }
        iron(p,[[0,.747],[0,2.586]],.025);
      }
      for (let i=0;i<3;i++) iron(leaf,arc(0,2.241,.231+i*.068,.152+i*.059,24,0,Math.PI*2),.023);
      for (const a of both) {
        // Long parallel stalks join a fan of foliage below three oval
        // rings. Small rosettes sit on the corners and the central stile.
        stem(leaf,[[0,.818],[a*.164,.828],[a*.207,.902],[a*.207,1.064]]);
        iron(leaf,[[a*.206,1.063],[a*.206,1.725],[a*.13,1.762],[a*.079,1.881],[0,1.912]]);
        iron(leaf,[[a*.361,.815],[a*.311,.856],[a*.311,1.781],[a*.38,1.961],[a*.38,2.277]]);
        for(const y of [1.052,1.747])iron(leaf,[[a*.193,y],[a*.325,y]],.029);
        stem(leaf,[[0,1.922],[a*.119,1.885],[a*.255,1.868],[a*.341,1.816]]);
        stem(leaf,[[a*.046,2.043],[a*.066,2.212],[a*.178,2.335],[a*.287,2.424]]);
        spray(leaf,a*.278,2.414,.144,a*.465);
        spray(leaf,a*.097,2.131,.152,a*.941);
        spray(leaf,a*.231,1.861,.17,a*.211);
        spray(leaf,a*.371,.707,.139,-a*.649);
        // Paired branches on each of the two principal transom lights.
        iron(transom,[[0,2.752],[a*.182,2.752],[a*.247,2.719],[a*.387,2.719],[a*.387,3.03]]);
        stem(transom,[[0,2.742],[a*.139,2.789],[a*.216,2.891],[a*.28,3.022]]);
        spray(transom,a*.226,2.894,.156,.346*a);
        spray(transom,a*.202,2.779,.139,1.092*a);
        // The narrow side lights have stepped borders framing a
        // vertical sequence of tied stems with three palmettes.
        iron(light,[[0,.85],[a*.166,.85],[a*.166,1.492],[a*.221,1.492],
          [a*.221,1.744],[a*.166,1.744],[a*.166,2.381],[a*.204,2.381],
          [a*.204,2.544],[0,2.544]],.021);
        iron(light,[[a*.119,.958],[a*.119,2.381],[0,2.468]],.019);
        for(const y of [1.213,1.643,2.077]){
          stem(light,[[0,y-.184],[a*.048,y-.099],[a*.042,y-.033],[0,y]],.018);
          iron(light,[[a*.161,y+.047],[a*.083,y+.041],[0,y]],.025);
        }
        spray(light,a*.117,1.595,.121,.412*a);
        for (const t of both)
          spray(light,a*.203,2.882+t*.171,.103,(t>0?-2.328:-.817)*a);
      }
      spray(leaf,0,2.239,.171);
      spray(transom,0,2.793,.196);
      spray(leaf,0,.846,.158,Math.PI);
      spray(leaf,0,1.927,.123,Math.PI);
      for(const y of [1.212,1.644,2.059,2.373]) spray(light,0,y,.158);
      box(leaf,s*.317,.127,.063,.144,.045,.024,m.graphite);
      box(leaf,-s*.443,1.654,.081,.044,1.854,.039,m.graphite);
      for(const y of [.779,2.513]) box(leaf,-s*.443,y,.104,.071,.064,.041,m.graphite);
      for(const y of [.988,1.291])box(leaf,-s*.371,y,-.157,.039,.039,.111,m.bronze);
      box(leaf,-s*.371,1.139,-.213,.038,.344,.038,m.bronze);
    }
  }

  function column(f: Face, x: number, z: number, r: number) {
    turned(f,x,z,[[r*1.19,-.154],[r*1.19,.044],[r,.075],[r*.966,1.51],
      [r*.853,3.004],[r*.93,3.029],[r*.941,3.078],[r*.871,3.096],
      [r*.912,3.173],[r*1.023,3.23],[r*1.122,3.251],[r*1.134,3.294]],m.shaft,18);
    box(f,x,3.341,z,r*2.481,.127,r*2.481,m.trim);
  }

  function main(f: Face) {
    gate(f);
    flat(f,0,3.316,-.699,3.781,.249,m.inset);
    box(f,0,.007,-.097,3.79,.056,1.658,m.block);
    for(const s of both) {
      // Panels on the return are visible obliquely when passing the door.
      const inside: Face=(x,y,z=0)=>f(s*(1.76-z),y,-.13+s*x);
      box(inside,0,1.655,-.107,1.331,3.439,.234,m.stone);
      for(const y of [.361,1.129,1.895,2.66]){
        flat(inside,0,y,.012,.76,.572,m.inset);
        flat(inside,0,y,.018,.66,.474,m.rust);
        for(const side of both){
          box(inside,.39*side,y,.024,.054,.626,.069,m.trim);
          box(inside,0,y+.308*side,.021,.77,.045,.062,m.trim);
        }
      }
      box(f,s*2.122,1.678,.123,.682,3.507,.494,m.stone);
      for(const delta of [-.378,.378]) column(f,s*(2.816+delta),.569,.272);
      box(f,s*2.816,3.592,.33,1.459,.407,1.124,m.stone);
      const address=offset(f,s*2.816);
      box(address,0,3.586,.931,.393,.31,.081,m.iron);
      box(address,0,3.586,.975,.347,.271,.02,m.graphite);
      cast(address,'15',3.629,.992,.202,.13,.015,m.stone);
      cast(address,signs.bundZhongshan,3.504,.992,.259,.044,.012,m.trim);
      cornice(address,0,3.755,-.007,1.703,.142,.981,m.trim);
      box(address,0,4.143,.545,2.046,.237,1.163,m.stone);
      box(address,0,4.283,.557,2.113,.077,1.186,m.trim);
      box(address,0,4.519,.373,1.463,.423,1.193,m.stone);
      cornice(address,0,4.676,-.061,1.51,.123,1.043,m.trim);
      for (const i of steps(4))box(address,(i-1.5)*.434,3.956,.676,.181,.162,.606,m.trim);
      // Original portal is partly below today's pavement. Match the
      // uppermost visible rail and drain at the shared walkable level.
      const rail=offset(f,s*2.611);
      for(const y of [.17,.319]) box(rail,0,y,.879,1.948,.033,.032,m.iron);
      for(const i of steps(12)) box(rail,(i-5.5)*.165,.094,.879,.019,.192,.026,m.iron);
      for(const i of both)box(rail,i*.957,.157,.879,.033,.319,.036,m.iron);
      g.beam(f(s*3.565,.32,.88),f(s*3.565,.32,.037),.032,m.iron);
      g.beam(f(s*1.654,.32,.88),f(s*1.654,.04,.281),.033,m.iron);
      box(rail,0,.009,.792,1.905,.031,.14,m.graphite);
      for(const dx of [-.648,.648]){
        const x=s*(2.811+dx);
        box(f,x,.025,.766,.165,.033,.172,m.graphite);
        box(f,x,.046,.766,.109,.017,.111,m.glow);
      }
    }
    box(f,0,3.423,-.094,4.251,.486,1.316,m.stone);
    box(f,0,3.709,.063,4.251,.143,1.147,m.block);
    box(f,0,3.84,.063,4.346,.135,1.219,m.trim);
    for(const i of steps(9))box(f,(i-4)*.431,3.966,.514,.187,.141,.477,m.trim);
    box(f,0,4.15,.188,3.804,.23,1.337,m.stone);
    box(f,0,4.28,.219,3.851,.076,1.361,m.trim);
    solid(f,[[-2.147,4.23],[-2.147,4.794],[0,5.515],[2.147,4.794],[2.147,4.23]],-.391,1.104,m.stone);
    const crest:Plan=[[-2.19,4.846],[-1.732,4.846],[0,5.455],[1.732,4.846],[2.19,4.846]];
    const move=(dy:number):Plan=>crest.map(([x,y])=>[x,y+dy]);
    edge(f,move(.182),-.341,move(.182),.875,m.trim);
    edge(f,move(.182),.875,move(.114),.875,m.trim);
    edge(f,move(.114),.875,move(.089),.798,m.inset);
    edge(f,move(.089),.798,move(.028),.789,m.trim);
    edge(f,move(.028),.789,move(-.042),.706,m.stone);
    dedication(f,true);
    cast(f,'CHINA FOREIGN EXCHANGE TRADE SYSTEM',4.461,.729,3.191,.101,.028,m.gilding);
    cast(f,signs.bundInterbank,3.421,.589,2.81,.221,.055,m.gilding);
  }

  function north(f: Face) {
    box(f,0,1.687,-.355,3.285,3.573,.147,m.iron);
    box(f,0,3.333,.037,3.247,.397,.835,m.stone);
    for (const s of both) {
      box(f,s*1.564,1.532,-.104,.343,3.252,.482,m.stone);
      column(f,s*1.565,.474,.313);
      box(f,s*.677,1.437,-.256,1.278,2.917,.117,m.frame);
      flat(f,s*.686,1.565,-.194,1.078,2.266,m.dark);
      for (const i of steps(6))box(f,s*(.239+i*.179),1.563,-.169,.023,2.301,.031,m.iron);
      box(f,s*.107,1.134,-.136,.057,.288,.05,m.bronze);
    }
    box(f,0,3.598,.189,4.087,.369,1.208,m.stone);
    cornice(f,0,3.756,-.016,4.478,.186,1.02,m.trim);
    for(const j of steps(10))box(f,(j-4.5)*.429,3.983,.663,.176,.165,.58,m.trim);
    box(f,0,4.177,.422,4.907,.228,1.276,m.stone);
  }
  return { main, north, cast, dedication };
}
