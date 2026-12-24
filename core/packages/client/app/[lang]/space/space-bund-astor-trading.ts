import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import labels from './space-shanghai-inscriptions.json';
import { onFace, type Face } from './space-shanghai-block';
import { hall, pair, seq, shift, tau, type Mat, type MuseumKit } from './space-bund-astor-kit';

// The museum uses white display figures to show the red and yellow
// exchange jackets. These small studies are unpainted, anonymous forms.
// Rows give the height, two radii, forward offset and opening of the vest.
type Row=[number,number,number,number,number?];
function form(k:MuseumKit,f:Face,rows:Row[],mat:Mat) {
  const vertices:number[]=[],indices:number[]=[];
  const sides=18;
  for(const [j,[y,w,d,v,gap=0]] of rows.entries()) {
    for(const i of seq(sides+1)) {
      const a=gap+(tau-2*gap)*i/sides;
      const r=gap?1+.024*Math.sin(9*a+j):1;
      const n=vertices.length/3;
      vertices.push(w*Math.sin(a)*r,y,d*Math.cos(a)*r+v);
      if(i && j)indices.push(n-sides-2,n-sides-1,n-1,n-1,n-sides-1,n);
    }
  }
  const shape=new THREE.BufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  shape.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(vertices.length*2/3),2));
  shape.setIndex(indices);
  onFace(k.g,f,shape,mat);
}

function plasterHead(k:MuseumKit,f:Face,seated:boolean) {
  const {m,box,bead,tube}=k;
  const shirt=m.white;
  const head=shift(f,0,0,.027,seated?.08:-.042);
  // A seated figure wearing glasses and a standing one shading its eyes.
  // All details stay in cream plaster, including the sculpted hair.
  form(k,head,[[1.491,.036,.051,.041],[1.507,.056,.081,.029],[1.539,.072,.094,.021],
    [1.583,.087,.106,.007],[1.62,.093,.11,.003],[1.644,.089,.111,0],
    [1.676,.09,.115,-.001],[1.731,.081,.093,-.006],[1.77,.052,.061,-.004],
    [1.781,.003,.002,0]],shirt);
  for(const s of pair) {
    bead(head(s*.09,1.606,.003),.015,.025,shirt);
    // Upper lid, brow and fold at the side of the nose.
    tube([head(s*.013,1.619,.112),head(s*.033,1.623,.109),
      head(s*.056,1.621,.088)],.0035,m.marble,4);
    tube([head(s*.013,1.641,.112),head(s*.035,1.647,.104),
      head(s*.062,1.64,.081)],.005,m.ivory,5);
    bead(head(s*.012,1.588,.116),.007,.006,shirt);
  }
  tube([head(0,1.631,.107),head(0,1.611,.113),head(0,1.593,.125)],.011,shirt,4,7);
  bead(head(0,1.59,.129),.011,.009,shirt);
  tube([head(-.024,1.553,.109),head(0,1.551,.117),head(.024,1.553,.109)],.002,m.marble,5);
  bead(head(0,1.545,.113),.011,.005,shirt);
  const hair:Face=(u,h,v=0)=>head(u,h+Math.min(1,(1.789-h)*8)*Math.min(v,.087)*.81,v);
  form(k,hair,[[1.602,.089,.108,-.016],[1.657,.097,.121,-.009],[1.714,.104,.133,-.007],
    [1.753,.088,.109,-.006],[1.782,.056,.072,-.008],[1.793,.002,.003,0]],m.ivory);
  for(const i of seq(8)) {
    const a=(i-3.5)*.238;
    tube([head(.095*Math.sin(a),1.67+.027*Math.abs(a),.123*Math.cos(a)),
      head(.099*Math.sin(a+.279),1.717,.13*Math.cos(a+.279)),
      head(.08*Math.sin(a+.442),1.768,.1*Math.cos(a+.442)),
      head(.047*Math.sin(a+.724),1.783,.039*Math.cos(a+.724))],.012,m.ivory,7);
  }
  if(seated) {
    for(const s of pair) {
      k.oval(head,s*.041,1.621,.118,.069,.042,.003,m.bronze,14);
      tube([head(.074*s,1.629,.117),head(.093*s,1.619,.007)],.003,m.bronze,2);
    }
    box(head,0,1.625,.117,.02,.005,.006,m.bronze);
    bead(head(0,1.603,-.107),.086,.133,m.ivory);
  }
}

function displayFigure(k:MuseumKit,base:Face,seated:boolean) {
  const {m,box,bead,tube,disc}=k;
  const f=shift(base,0,seated?-.267:0,0);
  const material=seated?m.handset:m.vest;
  const shirt=m.white;
  for(const s of pair) {
    const x=s*.102;
    const hip=f(x,.923,0),knee=base(x,seated?.563:.501,seated?.412:.047);
    const ankle=base(x,.119,seated?.401:.002);
    tube([hip,knee,ankle],.083,shirt,14,8);
    box(base,x,.076,seated?.461:.064,.167,.113,.264,shirt);
    bead(base(x,.074,seated?.574:.181),.081,.056,shirt);
  }
  form(k,f,[[.778,.146,.106,.01],[.946,.18,.118,.012],[1.14,.163,.106,0],
    [1.329,.211,.126,.008],[1.402,.221,.096,-.009],[1.446,.123,.078,-.003],
    [1.461,.066,.054,.013],[1.529,.059,.065,.018]],shirt);
  const rows:Row[]=[[.877,.19,.143,.009,.039],[.924,.202,.153,.008,.027],
    [1.102,.188,.139,0,.013],[1.217,.193,.149,.003,.032],[1.336,.215,.152,.006,.31],
    [1.415,.212,.126,-.011,.488],[1.457,.129,.092,-.017,.779]];
  form(k,f,rows,material);
  for(const s of pair) {
    const hem=rows.map(([y,w,d,v,gap=0])=>f(s*w*Math.sin(gap),y,v+d*Math.cos(gap)+.007));
    tube(hem,.006,material,10);
    box(f,s*.104,1.043,.119,.119,.029,.031,material);
    const arm=f(s*.207,1.36,-.01);
    bead(arm,.063,.072,shirt);
    if(!seated && s===1) {
      const elbow=f(.324,1.317,.218);
      tube([arm,f(.273,1.313,.09),elbow],.059,shirt,8,10);
      bead(elbow,.059,.059,shirt,10);
      tube([elbow,f(.261,1.469,.211),f(.142,1.616,.154)],.046,shirt,8,10);
      bead(f(.12,1.64,.141),.041,.052,shirt,10);
      for(const j of seq(4))
        tube([f(.119+j*.007,1.641,.141-j*.013),f(.092+j*.002,1.698,.156-j*.011),
          f(.043+j*.004,1.709+j*.01,.152-j*.007)],.01,shirt,5,6);
      tube([f(.107,1.616,.159),f(.077,1.652,.176)],.013,shirt,3,6);
    } else {
      const elbow=f(s*.25,1.076,.032);
      tube([arm,f(s*.238,1.228,-.007),elbow],.063,shirt,6,8);
      bead(elbow,.062,.064,shirt);
      const hand=f(s*.181,seated?1.178:.811,seated?.312:.072);
      tube([elbow,hand],.051,shirt,4,8);
      bead(hand,.042,.071,shirt);
    }
    // Two points of the starched shirt collar.
    k.section(f,[[s*.009,1.432],[s*.061,1.376],[s*.103,1.431],[s*.062,1.474]],.085,.032,shirt);
  }
  for(const i of seq(4))disc(f,0,.954+i*.083,.157,.017,.017,.006,m.bronze,8);
  box(f,.109,1.316,.143,.072,.035,.013,m.ivory);
  box(f,.109,1.323,.15,.051,.005,.006,m.red);
  if(!seated) {
    const back:Face=(u,y,z=0)=>f(-u,y,-.154*Math.sqrt(1-u*u/.042)-z);
    k.caption(back,'012',0,1.223,.011,.221,.109,m.ivory);
  }
  plasterHead(k,f,seated);
}

function hotline(k:MuseumKit,f:Face) {
  const {m,box,bead,tube}=k;
  const body=m.handset;
  const rounded=(at:Face,y:number,w:number,h:number,d:number,r:number)=>
    onFace(k.g,at,new RoundedBoxGeometry(w,h,d,2,r).translate(0,y,0),body);
  const slope:Face=(x,y,z=0)=>f(x,y-.228*z,z+.228*y);
  rounded(f,.034,.263,.066,.21,.013);
  rounded(slope,.067,.263,.043,.211,.012);
  box(f,0,.041,.105,.224,.002,.003,m.dark);
  box(slope,.045,.091,0,.113,.013,.156,m.dark);
  for(const i of seq(4))for(const j of seq(3)) {
    const x=.044+.033*(j-1),z=.032*(i-1.5);
    box(slope,x,.102,z,.028,.013,.027,i===3 && !j?body:m.ivory);
    const key:Face=(u,h,d=0)=>slope(x+u,.11+d,z-h);
    if(i<3 || j===1)k.caption(key,i===3?'0':String(i*3+j+1),0,0,0,.009,.013,m.dark);
    else for(const s of pair)box(key,0,s*.002,0,.011,.001,.001,j?m.dark:m.ivory);
  }
  for(const s of pair) {
    box(slope,-.078,.096,s*.078,.083,.048,.062,body);
    bead(slope(-.078,.122,s*.099),.04,.033,body);
  }
  tube([slope(-.078,.125,-.103),slope(-.078,.151,-.068),slope(-.078,.158,.015),
    slope(-.078,.144,.091),slope(-.078,.121,.106)],.025,body,9,8);
  // The red cable loops over the visitor side of the desk.
  const lead=[f(-.078,.082,.121),f(-.068,.021,.182),f(-.069,.014,.213)];
  for(const i of seq(104)) {
    const t=i/103,a=t*19*tau;
    lead.push(f(-.196+.126*Math.cos(Math.PI*t)+.009*Math.cos(a),
      -.319*Math.sin(Math.PI*t)+.009*Math.sin(a),.226+.03*Math.sin(t*Math.PI)));
  }
  lead.push(f(-.322,.012,.198),f(-.321,.009,.103),f(-.133,.029,.01));
  tube(lead,.006,body,152,4);
}

function chair(k:MuseumKit,f:Face) {
  const {m,box}=k;
  for(const s of pair)for(const t of pair)
    box(f,.213*s,.247,.193*t,.039,.494,.049,m.wood);
  box(f,0,.498,0,.502,.109,.446,m.marble);
  box(f,0,.769,-.201,.496,.497,.078,m.marble);
  box(f,0,1.017,-.205,.509,.036,.089,m.oak);
}

function exchange(k:MuseumKit) {
  const {box,m,disc,text,cyl,bead,tube}=k;
  const f=hall(-4.791,1.197,-.671);
  const yellow=hall(0,.331);
  // The visitor looks towards the front of an early U-shaped
  // trading counter. Its inner shelves and access from the back remain.
  for(const s of pair) {
    box(yellow,s*1.737,.549,-.116,.103,1.063,3.467,m.wood,1,4,8);
    box(yellow,s*1.561,1.101,-.143,.628,.056,3.414,m.oak,2,1,5);
    box(yellow,s*1.797,.093,-.147,.052,.149,3.376,m.dark);
    for(const t of pair)box(yellow,s*1.526,.557,.651*t-.776,.438,1.046,.086,m.wood);
    box(yellow,s*1.536,.804,-.126,.423,.036,3.297,m.wood);
  }
  box(yellow,0,.548,1.721,3.637,1.059,.214,m.wood,12,3);
  box(yellow,0,.086,1.83,3.646,.122,.036,m.dark);
  box(yellow,0,1.102,1.704,3.746,.065,.559,m.oak,12,1,3);
  box(yellow,0,1.077,1.979,3.724,.019,.017,m.bronze);
  // The shelves below the visitor side are visible from inside the U.
  for(const y of [.168,.563,.948])box(yellow,-.648,y,1.306,1.108,.037,.497,m.wood);
  for(const i of seq(12)) {
    const x=-1.127+.086*i;
    box(yellow,x,.746,1.304,.079,.319,.373,i===1?m.drape:m.red);
    for(const j of [0,1,2])box(yellow,x,.807-.039*j,1.109,.046,.008,.014,m.gilt);
  }
  displayFigure(k,shift(yellow,.186,.012,1.037),false);
  hotline(k,shift(yellow,-.078,1.135,1.787,-.043));
  k.spark(yellow(.149,1.943,1.792),.412);

  // A separate red-jacket seat with its original numbered positions.
  box(f,0,.634,.014,1.747,.937,.539,m.oak,6,3);
  box(f,0,1.107,.014,1.795,.043,.573,m.oak,6,1,2);
  for(const s of pair) {
    box(f,s*.717,.135,0,.081,.233,.084,m.gilt);
    box(f,s*.717,.052,0,.14,.064,.749,m.bronze);
    disc(f,s*.502,.897,.302,.251,.122,.026,m.ivory);
    text(f,s<0?'601':'101',s*.502,.899,.32,.179,.07,m.red,.007);
    box(f,s*.868,1.126,0,.023,.061,.567,m.wood);
  }
  box(f,0,.942,.306,.431,.156,.051,m.dark);
  text(f,labels.astorExchange,0,.952,.337,.389,.043,m.gilt,.006);
  chair(k,shift(f,0,0,-.695));
  displayFigure(k,shift(f,0,0,-.679),true);
  for(const s of pair) {
    cyl(f,s*1.079,.053,.927,.154,.059,m.dark,.061);
    cyl(f,s*1.079,.527,.927,.032,.956,m.dark);
    cyl(f,s*1.079,.927,.927,.044,.061,m.gilt);
    bead(f(s*1.079,1.017,.927),.072,.072,m.dark);
  }
  tube([f(-1.062,.93,.926),f(-.477,.647,1.002),f(0,.589,1.014),f(.477,.647,1.002),f(1.062,.93,.926)],.028,m.red,14,6);
  k.spark(f(0,1.658,.655),.361);
}

function terminal(k:MuseumKit,f:Face,active:boolean) {
  const {m,box,print}=k;
  box(f,0,.749,0,1.586,.077,.742,m.oak,5,1,3);
  for(const s of pair) {
    box(f,s*.728,.378,0,.081,.733,.697,m.wood);
    box(f,s*.749,.782,-.029,.07,.234,.78,m.wood);
  }
  box(f,0,.753,-.334,1.541,.51,.052,m.wood);
  box(f,0,.838,-.082,.344,.134,.377,m.white);
  box(f,0,1.124,-.102,.426,.361,.376,m.white);
  box(f,0,1.127,.062,.451,.393,.09,m.ivory);
  box(f,0,1.134,.112,.393,.312,.026,m.dark);
  box(f,0,1.137,.13,.365,.287,.014,m.ink);
  for(const i of seq(6)) {
    const y=1.231-i*.037;
    print(f,-.164,y,.139,.009,.009,m.card);
    for(const col of seq(3)) {
      const w=.044+.034*(.51+.489*Math.cos(i*4.5+col*3.58+(active?1:0)));
      const x=-.132+col*.104;
      for(const n of seq(6)) {
        const height=.007+(i*4+n+col*7)%5*.002;
        print(f,x+(n+.5)*w/6,y,.139,w*.118,height,col===1?m.yellow:m.card);
      }
    }
  }
  box(f,.129,.96,.11,.061,.016,.012,m.steel);
  box(f,.177,.96,.112,.013,.013,.009,m.light);
  box(f,0,.803,.257,.46,.037,.152,m.white);
  for(const i of seq(5))for(const j of seq(14)) {
    if(i===4 && j>=3 && j<=10)continue;
    box(f,(j-6.5)*.03,.824,.257+.026*(i-2),.026,.016,.021,i===0||j===13?m.marble:m.ivory);
  }
  box(f,0,.824,.31,.211,.016,.022,m.ivory);
  k.tube([f(.293,.809,.288),f(.391,.801,.136),f(.347,.799,-.188),f(.204,.803,-.222)],.005,m.dark);
  k.bead(f(.293,.803,.288),.04,.027,m.white);
  for(const i of seq(3)) {
    const book=shift(f,-.476,.807+.033*i,.027,.049*i);
    box(book,0,0,0,.243,.032,.314,i%2?m.drape:m.wood);
    box(book,0,.004,.015,.229,.017,.292,m.white);
    box(book,0,.018,0,.193,.005,.128,m.white);
  }
  chair(k,shift(f,0,0,.846,Math.PI));
  k.spark(f(.211,1.694,.441),.402);
}

// The four corner kiosks described in the museum's 2026 exhibition
// guide. Their headsets and folded straps are static scale models.
function headsetDesk(k:MuseumKit,f:Face) {
  const {m,box,cyl,disc,oval,bead,tube}=k;
  box(f,0,.073,0,.704,.119,.532,m.dark);
  box(f,0,.563,0,.658,.892,.457,m.wood,2,3);
  box(f,0,.969,0,.846,.061,.621,m.oak);
  box(f,0,.884,.239,.519,.039,.021,m.bronze);
  const badge:Face=(u,h,d=0)=>f(u,.671+h,.242+d);
  box(badge,0,0,0,.397,.221,.022,m.bronze);
  box(badge,0,0,.013,.368,.198,.013,m.dark);
  k.caption(badge,'VR',0,0,.025,.18,.083,m.gilt);
  for(const s of pair) {
    box(f,s*.324,.534,.223,.032,.817,.041,m.oak);
    cyl(f,s*.322,1.052,-.22,.017,.153,m.steel,.017,7);
  }
  const display:Face=(u,h,d=0)=>f(u,1.204+h*.951+d*.309,-.22-h*.309+d*.951);
  box(display,0,0,0,.738,.269,.028,m.steel);
  k.print(display,0,0,.016,.705,.237,m.drape);
  k.caption(display,labels.astorExchange,0,.047,.019,.566,.051,m.ivory);
  k.caption(display,'1990',0,-.049,.019,.163,.049,m.gilt);
  const headset=shift(f,-.077,1.081,.062,-.199);
  onFace(k.g,headset,new RoundedBoxGeometry(.283,.149,.127,1,.031),m.ivory);
  onFace(k.g,headset,new RoundedBoxGeometry(.268,.12,.049,1,.019).translate(0,0,.055),m.dark);
  for(const s of pair) {
    disc(headset,s*.068,0,.082,.074,.074,.013,m.steel,10);
    oval(headset,s*.068,0,.093,.052,.052,.004,m.ink,10);
    disc(headset,s*.072,.011,.093,.013,.014,.005,m.card,7);
    box(headset,s*.113,.016,-.063,.043,.039,.117,m.dark);
  }
  tube([headset(-.119,.016,-.099),headset(-.083,.003,-.168),
    headset(0,-.039,-.181),headset(.102,.037,-.138),headset(.119,.016,-.096)],.017,m.steel,8);
  tube([headset(0,.054,-.057),headset(.014,.09,-.108),headset(.074,.048,-.159)],.014,m.dark,6);
  const controller=shift(f,.193,1.049,.11,.774);
  tube([controller(0,0,-.053),controller(.028,-.012,.092)],.024,m.ivory,4,6);
  bead(controller(0,.002,-.054),.041,.038,m.white);
  bead(controller(.028,-.012,.092),.024,.023,m.ivory,6);
  bead(controller(0,.028,-.055),.027,.011,m.dark);
  oval(controller,0,.009,-.069,.128,.097,.009,m.ivory,11);
  k.spark(f(.04,1.619,.246),.217);
}

export function tradingFloor(k:MuseumKit) {
  exchange(k);
  for(const s of pair)for(const t of pair)
    headsetDesk(k,hall(s*5.774,t*4.606,s*(Math.PI/2+t*.438)));
  for(const s of pair)terminal(k,hall(5.485,s*1.536,Math.PI/2),s===1);
}
