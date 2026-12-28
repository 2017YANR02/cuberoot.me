import * as THREE from 'three';
import { onFace, type Face, type Plan, type Point } from './space-shanghai-block';
import { arc, both, offset, steps, type BankKit } from './space-bund-russo-kit';

// Stone carving at the three arched openings, and the four masks in the
// frieze. The replacement masks are separate from the lion keystones. The
// bronze statues formerly on the entrance pedestals are no longer there.
export function bankReliefs(k: BankKit) {
  const {g,m,box,flat,skin,solid,edge,rib,cornice} = k;
  const relief = m.relief;
  const oval = (f: Face, x: number, y: number, z: number, rx: number, ry: number, d: number,
    angle = 0, mat = relief, n = 6) => {
    const geo = new THREE.SphereGeometry(1,n,n > 7 ? 5 : 3,0,Math.PI*2,0,Math.PI/2);
    geo.rotateX(Math.PI/2).scale(rx,ry,d).rotateZ(angle).translate(x,y,z);
    onFace(g,f,geo,mat);
  };
  const leaf = (f: Face, a: Point, b: Point, w: number, z: number, mat = relief) => {
    const dx=b[0]-a[0], dy=b[1]-a[1], scale=w/Math.hypot(dx,dy);
    const row = (s: number): Plan => [0,.38,.68,1].map((t,i) => {
      const d = s * [.07,.48,.43,.033][i]*scale;
      return [a[0]+dx*t-dy*d,a[1]+dy*t+dx*d];
    });
    edge(f,row(1),z,row(0),z+w*.4,mat);
    edge(f,row(0),z+w*.4,row(-1),z,mat);
  };
  const scroll = (f: Face, x: number, y: number, z: number, r: number, sign: number, mat = relief) => {
    const spiral: Plan = steps(19).map(i=>{
      const a=1.54+i*.505, radius=r*(1-.052*i);
      return [x+sign*radius*Math.cos(a),y+radius*Math.sin(a)];
    });
    rib(f,spiral,z,r*.27,mat,.19*r);
  };

  // A rounded fillet with a changing section. The cross-section rolls
  // away into stone along each side, instead of ending in a flat strip.
  function sweep(f:Face, points:[number,number,number,number][], mat=relief) {
    const path=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
    const n=points.length*2-2, mesh=new THREE.PlaneGeometry(1,1,n,5);
    const p=mesh.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)+.5, v=p.getY(i)*Math.PI;
      const index=u*(points.length-1), j=Math.min(points.length-2,Math.floor(index));
      const r=THREE.MathUtils.lerp(points[j][3],points[j+1][3],index-j);
      const q=path.getPoint(u), t=path.getTangent(u);
      p.setXYZ(i,q.x-r*t.y*Math.sin(v),q.y+r*t.x*Math.sin(v),q.z+r*Math.cos(v));
    }
    onFace(g,f,mesh,mat);
  }

  function angel(f: Face, sign: number) {
    // A draped figure leans inwards against an acanthus scroll. Vary
    // the inclination of the two heads just as in the repaired panels.
    const s=sign;
    const path = (points: Plan): Plan => points.map(([x,y])=>[x*s,y]);
    const sculpt = (x: number, y: number, z: number, rx: number, ry: number, d: number, a = 0, n=6) =>
      oval(f,x*s,y,z,rx,ry,d,a*s,relief,n);
    const limb=(path:[number,number,number,number][])=>sweep(f,path.map(([x,y,z,r])=>[x*s,y,z,r]));
    scroll(f,.888*s,.499,.174,.139,s);
    scroll(f,.062*s,-.628,.16,.116,-s);
    sculpt(.228,.091,.021,.286,.465,.117,-.326,8);
    limb([[.172,-.188,.064,.132],[.052,-.436,.095,.109],[.037,-.594,.125,.106]]);
    limb([[.318,.264,.056,.081],[.632,.394,.064,.102],[.927,.415,.105,.092],[1.146,.538,.079,.03]]);
    for (let i=0;i<3;i++) {
      leaf(f,[.693*s,.378],[(1.114+.051*i)*s,.622-i*.061],.105,.124);
      leaf(f,[.18*s,-.20],[(.026+i*.05)*s,-.58-.042*i],.152,.086);
      leaf(f,[.14*s,.35],[(-.202+i*.069)*s,.576-.105*i],.128,.12);
    }
    sculpt(.062,.139,.115,.118,.247,.052,-.696);
    for (let i=0;i<5;i++) leaf(f,[.235*s,.29],[(-.172+i*.044)*s,.117-i*.056],.097,.172);
    // Shoulders, bent knee, foot and long diagonal arms.
    sculpt(.303,.032,.116,.171,.287,.148,-.52,8);
    sculpt(.172,-.152,.114,.193,.161,.163,-.39,8);
    limb([[.183,-.148,.189,.103],[.273,-.244,.17,.079],
      [.246,-.329,.151,.063],[.075,-.382,.136,.05]]);
    limb([[.203,-.112,.147,.115],[.049,-.193,.175,.106],[-.044,-.277,.166,.072],
      [-.103,-.414,.155,.068],[-.183,-.527,.151,.038],[-.218,-.542,.146,.036]]);
    sculpt(.285,.175,.142,.128,.114,.117);
    limb([[.413,.174,.158,.074],[.537,.218,.158,.072],[.653,.276,.16,.052],[.761,.359,.192,.047]]);
    limb([[.227,.172,.188,.087],[.306,.095,.222,.088],[.421,.008,.217,.074],
      [.534,-.084,.238,.057],[.611,-.133,.217,.041]]);
    sculpt(.618,-.137,.217,.048,.054,.062,-.553);
    for(let i=0;i<3;i++) rib(f,path([[.074,-.118-.053*i],[.237,-.10-.043*i],[.349,-.024-.032*i]]),
      .242,.033,relief,.025);
    const tilt = sign<0 ? -.18 : .14;
    sculpt(.37,.369,.142,.16,.181,.144,tilt,9);
    sculpt(.367,.437,.102,.203,.172,.136,tilt,8);
    for(let i=0;i<7;i++){
      const a=i*.508-.069;
      sculpt(.36+Math.cos(a)*.148,.394+Math.sin(a)*.129,.205,.069,.049,.064,a);
    }
    for(const side of both) {
      const x=.397+side*.057;
      oval(f,x*s,.37,.279,.028,.013,.011,tilt,m.inset);
      rib(f,path([[x-.033,.388],[x,.401],[x+.039,.398]]),.281,.019,relief);
    }
    sculpt(.401,.338,.276,.024,.033,.033);
    rib(f,path([[.371,.294],[.399,.289],[.433,.293]]),.283,.017,m.inset);
  }

  function spandrel(f: Face) {
    // The surviving bas-reliefs sit between the extrados and the straight
    // course. The band above is interlaced in groups of two, five and two.
    const at=offset(f,0,8.12);
    skin(f,[[-2.098,7.304],[-2.098,9.549],[2.098,9.549],[2.098,7.304],
      ...arc(0,7.299,1.774,1.774,24).reverse()],.025,m.block);
    for(const s of both) {
      box(f,2.129*s,8.484,.062,.079,2.192,.162,m.stone);
      angel(offset(at,1.782*s,.660),-s);
      for(let i=0;i<3;i++) leaf(at,[s*.116,.962],[s*(.23+.042*i),1.22-i*.178],.094,.34,m.stone);
    }
    solid(at,[[-.203,.274],[-.271,1.347],[.271,1.347],[.203,.274]],.037,.312,m.trim);
    const lion=offset(at,0,1.017,.348);
    oval(lion,0,0,.012,.189,.219,.108,0,m.trim,9);
    oval(lion,0,.343,.035,.066,.079,.051);
    for (const s of both) {
      sweep(lion,[[s*.029,.291,.056,.029],[s*.092,.18,.066,.045],
        [s*.158,.127,.051,.046],[s*.18,-.107,.04,.044],[s*.113,-.272,.075,.039]]);
      oval(lion,.139*s,.156,.028,.058,.072,.093,-s*.41);
      rib(lion,[[s*.164,.097],[s*.07,.113],[s*.012,.045]],.094,.054,relief);
      oval(lion,s*.082,.052,.116,.035,.019,.013,0,m.inset);
      oval(lion,s*.069,-.085,.083,.085,.075,.118);
      rib(lion,[[.146*s,-.091],[.158*s,-.201],[.08*s,-.308],[0,-.319]],.073,.055,relief);
    }
    oval(lion,0,-.192,.094,.069,.079,.034,0,m.joint);
    oval(lion,0,-.042,.15,.074,.061,.083,0,m.stone);
    oval(lion,0,-.257,.129,.042,.017,.022,0,m.stone);
    box(f,0,9.66,.13,4.43,.14,.18,m.stone);
    box(f,0,10.105,.048,4.37,.784,.101,m.stone);
    for(const x of [-1.153,1.153])box(f,x,10.125,.114,.19,.528,.073,m.trim);
    for(const x of [-1.82,-1.407,-.84,-.42,0,.42,.84,1.407,1.82]){
      const ring = arc(x,10.126,.205,.189,20,0,Math.PI*2);
      rib(f,ring,.096,.079,m.trim,.067);
      edge(f,arc(x,10.126,.17,.151,20,0,Math.PI*2),.106,
        arc(x,10.126,.147,.128,20,0,Math.PI*2),.105,m.rust);
    }
    for(const h of [9.842,10.417]) box(f,0,h,.112,4.42,.072,.094,m.trim);
    cornice(f,0,10.44,.04,4.45,.185,.273,m.trim);
  }

  function mask(f: Face) {
    // Continuous sculpted face, with recessed eye sockets, a narrowing
    // chin and a raised nose. Keep the profile intact at oblique angles.
    box(f,0,-.51,.139,.937,.21,.39,m.stone);
    box(f,0,-.604,.165,.541,.168,.421,m.trim);
    box(f,0,.016,.152,1.01,.91,.33,m.stone);
    const face=new THREE.PlaneGeometry(1,1,16,16), p=face.attributes.position;
    const sq=(x:number)=>x*x;
    for(let i=0;i<p.count;i++) {
      const u=p.getX(i)*2,v=p.getY(i)*2;
      const y=.398*v-.052;
      const width=(.277+.036*v)*Math.sqrt(1-.79*v*v);
      const x=u*width;
      const brow=Math.exp(-sq((Math.abs(x)-.121)/.096));
      const nose=.082*Math.exp(-sq(x/.043)-sq((y+.052)/.115));
      const lower=.062*Math.exp(-sq(x/.069)-sq((y+.126)/.037));
      const contour=brow*(.026*Math.exp(-sq((y-.096)/.053))-.035*Math.exp(-sq((y-.023)/.043)));
      const z=.316+.213*Math.sqrt(1-.862*sq(u))*Math.sqrt(1-.708*sq(v))+nose+lower+contour;
      p.setXYZ(i,x,y,z);
    }
    onFace(g,f,face,m.trim);
    for(const s of both) {
      box(f,s*.348,-.06,.334,.173,.715,.124,m.trim);
      rib(f,[[s*.028,.299],[s*.088,.242],[s*.154,.221],[s*.246,.23]],.456,.029,relief);
      rib(f,[[s*.124,-.424],[s*.225,-.444],[s*.273,-.391],
        [s*.321,-.37],[s*.385,-.385],[s*.394,-.444],[s*.353,-.491],[s*.322,-.458]],.431,.049,m.trim);
      sweep(f,[[s*.422,.14,.399,.044],[s*.37,-.256,.41,.049],[s*.287,-.33,.416,.052],
        [s*.18,-.338,.415,.019]]);
      sweep(f,[[s*.051,.083,.516,.016],[s*.105,.109,.517,.022],[s*.184,.108,.486,.019],
        [s*.235,.088,.452,.011]]);
      oval(f,s*.124,.029,.48,.058,.023,.016,0,m.inset);
      rib(f,[[s*.058,.038],[s*.106,.056],[s*.142,.057],[s*.197,.04]],.502,.027,relief);
      rib(f,[[s*.073,.016],[s*.128,.002],[s*.186,.026]],.491,.022,m.stone);
      for(let i=0;i<3;i++)
        sweep(f,[[s*.264,.178-i*.063,.404,.023],[s*.337,.163-i*.068,.425,.045],
          [s*.426,.163-i*.068,.411,.03],[s*.492,.136-i*.061,.411,.014]],m.trim);
      oval(f,.343*s,-.412,.382,.064,.096,.063,0,m.trim,8);
      oval(f,s*.045,-.136,.571,.031,.019,.021,0,m.stone);
    }
    sweep(f,[[-.099,-.219,.496,.006],[-.038,-.208,.52,.018],[0,-.21,.525,.012],
      [.038,-.208,.52,.018],[.099,-.219,.496,.006]]);
    rib(f,[[-.091,-.226],[0,-.22],[.091,-.226]],.521,.013,m.inset,.007);
    oval(f,0,-.245,.513,.069,.017,.019);
    rib(f,[[-.164,-.352],[-.105,-.415],[0,-.467],[.105,-.415],[.164,-.352]],.396,.037,m.trim);
    rib(f,[[-.241,-.382],[-.139,-.471],[0,-.525],[.139,-.471],[.241,-.382]],.395,.041,m.trim);
    box(f,0,.425,.193,1.153,.283,.542,m.trim);
    for(const s of both) {
      box(f,s*.382,.425,.468,.19,.176,.032,m.stone);
      flat(f,s*.382,.425,.486,.128,.117,m.trim);
    }
    box(f,0,.525,.437,.094,.193,.17,m.trim);
    cornice(f,0,.563,-.015,1.255,.162,.523,m.trim);
  }
  function pendant(f: Face) {
    box(f,0,0,.09,1.126,.276,.198,m.stone);
    solid(f,[[-.486,-.173],[-.218,-.527],[0,-.624],[.218,-.527],[.486,-.173]],.016,.122,m.stone);
    box(f,0,.138,.102,1.298,.101,.269,m.trim);
    for(const s of both){
      box(f,s*.453,-.181,.105,.197,.188,.243,m.trim);
      rib(f,[[s*.416,-.166],[s*.256,-.371],[s*.054,-.535]],.149,.057,relief);
      oval(f,s*.117,.012,.222,.094,.095,.041);
      oval(f,s*.391,-.246,.221,.061,.082,.038);
      rib(f,[[s*.292,-.214],[s*.258,-.305],[s*.173,-.338],
        [s*.115,-.298],[s*.114,-.237],[s*.176,-.223]],.168,.048,m.trim);
      leaf(f,[s*.074,-.617],[s*.249,-.225],.143,.146);
    }
    oval(f,0,-.671,.025,.242,.251,.082,0,m.stone,8);
    scroll(f,0,-.717,.109,.217,1,m.trim);
    rib(f,[[-.166,-.656],[-.058,-.596],[.091,-.609],[.143,-.67]],.159,.045,relief);
    box(f,0,-.13,.124,1.059,.061,.252,m.trim);
  }
  function capital(f: Face, r: number) {
    const size=r*1.33;
    box(f,0,.09,0,3.24*r,.19*r,2.7*r,m.stone);
    box(f,0,-.154*r,1.221*r,2.204*r,.414*r,.566*r,m.stone);
    for(const s of both) {
      const eye=offset(f,.938*r*s,-.25*r,1.541*r);
      oval(eye,0,0,-.052*r,.396*r,.361*r,.115*r,0,m.stone,9);
      scroll(eye,0,0,.059*r,.322*r,s);
      oval(eye,0,0,.091*r,.083*r,.083*r,.09*r);
      rib(f,[[1.28*s*r,.146*r],[.73*s*r,.086*r],[0,.036*r]],1.483*r,.094*r,m.trim);
      leaf(f,[s*.206*r,-.16*r],[s*.611*r,.117*r],.168*r,1.514*r,m.trim);
    }
    for(const j of [-2,-1,0,1,2])
      oval(f,j*.247*r,-.293*r,1.51*r,.113*r,.133*r,.081*r,0,m.trim);
    oval(f,0,.012*r,1.494*r,.106*r,.163*r,.11*r,0,m.trim);
    box(f,0,.107*r,0,2*size,.15*r,2.89*r,m.trim);
  }
  return { spandrel, mask, pendant, capital, leaf, scroll };
}
