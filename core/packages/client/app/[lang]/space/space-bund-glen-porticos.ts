import * as THREE from 'three';
import { type Face, type Point } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { at, grade, pair, series, type GlenKit, type Mat } from './space-bund-glen-kit';
import { leadwork, stoneRail } from './space-bund-glen-windows';

export const portalWidth = (east:boolean) => east ? 5.67 : 5.826;

// Section radii and levels are derived from the restored porticoes, not the
// enclosed mid-century shopfront in early photographs of the radio station.
function turned(k:GlenKit, face:Face, x:number, d:number, section:Point[], m:Mat, n=16, spread=1) {
  const curve=section.map(([r,y])=>new THREE.Vector2(r,y));
  const shell=new THREE.LatheGeometry(curve,n);
  if(spread!==1) shell.scale(1,1,spread);
  k.g.add(shell,m,face(x,0,d));
}

function ionicCap(k:GlenKit, f:Face, x:number, d:number) {
  const {shaft,bead,shade,panel,roundel}=k;
  panel(f,x,4.065,.658,.126,d+.292,.569,shaft);
  panel(f,x,4.186,.726,.115,d+.327,.624,bead);
  panel(f,x,4.255,.788,.043,d+.348,.693,shaft);
  for(const s of pair) {
    const u=x+s*.287;
    k.g.beam(f(u,4.035,d-.266),f(u,4.035,d+.277),.237,shade,.237,true);
    roundel(f,u,4.035,.124,d+.303,shaft,20);
    roundel(f,u,4.035,.103,d+.312,shade,19);
    const spiral=(t:number):Point => {
      const r=.012+.0111*t;
      return [u+s*r*Math.cos(t),4.035+r*Math.sin(t)];
    };
    const helix=series(25,0,Math.PI*2.91).map(t=>f(...spiral(t),d+.325));
    for(let i=1;i<helix.length;i++) k.g.beam(helix[i-1],helix[i],.022,bead,.024);
    roundel(f,u,4.035,.022,d+.341,k.dressed,10);
  }
  for(let i=-3;i<=3;i++) roundel(f,x+i*.051,4.064,.023,d+.307,bead,7);
  panel(f,x,4.123,.512,.033,d+.331,.108,bead);
  for(let i=-3;i<=3;i++) panel(f,x+i*.055,3.991,.033,.044,d+.308,.061,shaft);
}

function order(k:GlenKit, f:Face, east:boolean) {
  const d=east ? .006 : -.129;
  for(const s of pair) {
    const x=s*(east ? 1.526 : 1.88);
    turned(k,f,x,d,[[.298,grade-.012],[.297,.296],[.276,.335],[.26,.395],[.235,3.744],[.224,3.871],
      [.243,3.886],[.247,3.923],[.212,3.938],[.254,4.022],[.285,4.041],[.286,4.1]],k.shaft,20);
    if(east) ionicCap(k,f,x,d);
    else {
      turned(k,f,x,d,[[.224,3.91],[.256,3.988],[.314,4.036],[.315,4.171]],k.bead);
      k.panel(f,x,4.198,.704,.143,.175,.63,k.shaft);
    }
  }
}

export function crest(k:GlenKit, f:Face, centre:number, y:number, z:number, size:number, medallion=false) {
  const {dressed,bead,shade,granite,panel,raised}=k;
  const framed:Face=(u,h,d=0)=>f(centre+size*u,y+h*size,z+d*size);
  const ts=series(21,.39,Math.PI-.39);
  const p=(r:number,t:number):Point=>[r*Math.cos(t),r*Math.sin(t)];
  const section: [number,number,Mat][] = [
    [1.66,-.24,shade],[1.66,.003,dressed],[1.609,.082,bead],[1.579,.114,bead],[1.514,.114,dressed],
    [1.474,.046,dressed],[1.389,-.012,granite],[1.176,-.016,shade],[1.161,-.124,shade],[1.094,-.138,dressed],
  ];
  for(let i=1;i<section.length;i++) {
    const [a,d]=section[i-1], [b,e,m]=section[i];
    k.surround(framed,ts.map(t=>p(a,t)),d,ts.map(t=>p(b,t)),e,m,false);
  }
  k.fill(framed,ts.map(t=>p(1.118,t)),-.144,granite);
  for(const t of series(7,.591,Math.PI-.591)) {
    raised(framed,[p(1.168,t-.069),p(1.361,t-.069),p(1.361,t+.069),p(1.168,t+.069)],-.067,.031,bead);
  }
  if (medallion) {
    k.roundel(framed,0,.416,.829,-.027,dressed,20);
    k.roundel(framed,0,.416,.713,.025,granite,20);
  } else {
    panel(framed,0,-.058,2.41,.781,-.093,.439,granite);
    for(const s of pair) {
      const x=s*1.631;
      panel(framed,x,.207,.93,.232,.068,.575,dressed);
      panel(framed,x,.412,1.184,.122,.129,.61,bead);
      panel(framed,x,-.179,.781,.494,-.034,.374,granite);
      k.fillet(framed,x,-.177,.435,.39,.003,.033,bead);
      k.fillet(framed,s*.952,-.171,.41,.369,-.018,.037,bead);
      panel(framed,s*.587,.144,.248,.84,-.043,.275,dressed);
      panel(framed,s*.465,.095,.117,.93,.009,.285,bead);
      panel(framed,s*.31,.123,.368,1.047,.047,.283,granite);
      panel(framed,s*.522,.174,.029,.976,.066,.149,bead);
      panel(framed,s*.441,.703,.231,.088,.057,.137,dressed);
      panel(framed,s*.58,.415,.122,.042,.112,.134,bead);
      panel(framed,s*.312,-.41,.31,.076,.087,.174,bead);
      panel(framed,x,-.414,.521,.063,.033,.219,dressed);
      panel(framed,x,-.45,.602,.058,.083,.315,bead);
      for(const u of [-.217,.217]) panel(framed,x+u,.047,.201,.09,.057,.159,bead);
    }
    panel(framed,0,-.493,1.053,.141,-.012,.32,dressed);
    panel(framed,0,-.563,.714,.077,.051,.314,bead);
    raised(framed,[[-.161,.54],[.161,.54],[.204,1.108],[-.204,1.108]],-.173,.13,bead);
    panel(framed,0,.052,.333,1.027,.081,.181,granite);
  }
}

function planter(k:GlenKit, f:Face, x:number) {
  const z=.462;
  turned(k,f,x,z,[[.317,grade-.007],[.314,.308],[.345,.326],[.357,.471],[.387,.484],[.391,.504],
    [.369,.526],[.407,.755],[.402,.814],[.428,.825],[.428,.886],[.389,.894],[.374,.813],[.012,.81]],k.joint,24,1.344);
  for(const y of [.484,.823]) turned(k,f,x,z,[[y*.108+.343,y],[y*.108+.343,y+.021]],k.metal,24,1.344);
  k.g.beam(f(x,.761,z),f(x-.068,2.699,z-.026),.091,k.joint,.086,true);
  const tiers = x>0 ? [[1.127,.774],[1.678,.643],[2.204,.541],[2.622,.573]]
    : [[1.106,.741],[1.542,.677],[2.088,.61],[2.611,.542]];
  for(const [i,[y,r]] of tiers.entries()) {
    const offset=(i%2===0 ? .079 : -.092)*Math.sign(x);
    // Four shelves of clipped foliage. Irregular, low tufts hide the joint
    // between the supporting branch and the older needles below each crown.
    for(let j=0;j<7;j++) {
      const alpha=j*Math.PI*2/7+i*.39+x*.461, pitch=Math.sin(3.6*alpha);
      const ux=x+offset+Math.cos(alpha)*r*(.54+.055*pitch), uz=z+Math.sin(alpha)*r*.237;
      const v=y+.091*Math.sin(alpha*3.5+i*.872);
      k.g.beam(f(x-.02,y-.216,z),f(ux,v,uz),.047,k.joint);
      const mass=new THREE.IcosahedronGeometry(1,1);
      // Disturb the lobe contour, preserving coincident vertices at seams.
      const p=mass.attributes.position;
      for(let a=0;a<p.count;a++) {
        const vx=p.getX(a), vy=p.getY(a), vz=p.getZ(a);
        const gap=.93+.133*Math.sin(vx*31.5+vy*43.7+vz*62.1+alpha*2);
        p.setXYZ(a,r*.286*vx*gap,(.12+.026*pitch)*vy*gap+.047*vz*pitch,r*.498*vz*gap);
      }
      k.g.add(mass,k.yew,f(ux,v,uz));
      const tip=new THREE.IcosahedronGeometry(1,0).scale(r*.18,.092,r*.39).rotateX(pitch*.118);
      k.g.add(tip,k.foliage,f(ux+.013,v+.093,uz));
      for(let n=0;n<5;n++) {
        const t=alpha+n*1.613;
        const a=ux+r*.385*Math.sin(t), b=uz+r*.19*Math.cos(t);
        const h=v+.067+.059*Math.sin(1.73*t);
        const sprig=new THREE.IcosahedronGeometry(1,0).scale(.064,.061,r*.156).rotateY(t*.537);
        k.g.add(sprig,n%2?k.yew:k.foliage,f(a,h,b));
        for(const q of pair) {
          const m=n%3?k.foliage:k.yew;
          k.tri(m,f(a-.076,h+.024,b+.019),f(a+.064,h-.024,b+.069),f(a+q*.091,h+.106,b+.044));
        }
      }
    }
  }
}

function doorLeaf(k:GlenKit,f:Face,x:number,w:number,m:Mat,transom=false,clear=false) {
  const {panel,rect,fillet,wood,bronze,iron}=k;
  if (!clear) panel(f,x,1.438,w,2.414,.039,.104,m);
  for(const s of pair) panel(f,x+s*(w/2-.057),1.438,.112,2.412,.113,.087,wood);
  panel(f,x,.424,w-.198,.372,.121,.103,wood);
  fillet(f,x,.431,w-.258,.264,.137,.018,bronze);
  for(const s of pair) panel(f,x+s*(w/2-.068),1.452,.026,2.216,.127,.046,bronze);
  panel(f,x,2.484,w-.199,.284,.115,.096,wood);
  fillet(f,x,1.484,w-.226,1.747,.121,.029,bronze);
  leadwork(k,f,x,.632,w-.287,1.698,0,3,8,.076,.019,iron);
  for(const s of pair) {
    rect(f,x+s*(w/2-.195),1.476,.016,1.658,.096,bronze);
    rect(f,x,1.476+s*.773,w-.369,.017,.099,bronze);
    for(const t of pair) {
      const u=x+s*(w/2-.191), h=1.476+t*.777;
      k.raised(f,[[u-.041,h],[u,h-.061],[u+.041,h],[u,h+.061]],.077,.109,bronze);
    }
  }
  if(!transom) {
    for(const s of pair) panel(f,x+s*(w/2-.072),1.402,.033,.263,.171,.074,bronze);
    for(const s of pair) rect(f,x,1.387+s*.042,w-.091,.029,.175,bronze);
  }
}

function turnstile(k:GlenKit,f:Face) {
  const {wood,bronze,bead,iron,brass,panel,rect}=k;
  const turn=at(f,0,-1.381);
  turned(k,turn,0,0,[[.96,.247],[.96,.266],[.87,.266],[.87,.247]],iron,28);
  turned(k,turn,0,0,[[.868,.254],[.868,.263],[.018,.263]],bead,28);
  k.g.beam(turn(0,.257),turn(0,2.74),.106,bronze,.112,true);
  // Both bronze leaves turn about the same spindle. Their positive local
  // normals face the street, even when the left leaf is seen from the north.
  for(const s of pair) {
    const t=s*Math.PI*.154;
    const leaf: Face=(x,y,z=0)=>turn(x*Math.cos(t)-z*Math.sin(t),y,x*Math.sin(t)+z*Math.cos(t));
    doorLeaf(k,leaf,s*.451,.829,k.glass[1]);
    const stile=at(leaf,s*.764);
    for(const i of [-1,0,1]) panel(stile,i*.023,1.428,.012,1.52,.125,.031,bronze);
  }
  for(const s of pair) {
    const x=s*.815;
    panel(f,x,1.575,.231,2.706,-.538,.956,wood);
    panel(f,x,.467,.254,.435,-.512,.333,bronze);
    panel(f,x,2.362,.237,.124,-.484,.177,bronze);
    panel(f,x,2.564,.292,.176,-.476,.174,bronze);
    for(const dx of [-.068,0,.068]) rect(f,x+dx,1.495,.019,1.53,-.517,bronze);
    for(const dx of [-.061,0,.061]) panel(f,x+dx,2.748,.036,.142,-.491,.076,bronze);
  }
  panel(f,0,2.675,1.445,.468,-.598,1.04,wood);
  k.fillet(f,0,2.656,1.354,.306,-.562,.037,bronze);
  k.inscription(f,labels.bundShanghaiClearingHouse,0,2.666,-.548,.943,.134,brass);
  panel(f,0,2.92,1.943,.122,-.463,1.187,wood);
  for(const u of series(18,-.889,.889)) panel(f,u,2.847,.048,.068,-.482,.09,bronze);
  for(const u of [-.55,-.283,.283,.55]) k.roundel(f,u,2.933,.051,-.443,bronze,9);
  panel(f,0,3.023,2.001,.071,-.409,1.252,bronze);
}

function clock(k:GlenKit,f:Face) {
  k.roundel(f,0,3.446,.412,-1.234,k.iron,32);
  k.roundel(f,0,3.446,.369,-1.209,k.bead,32);
  for(const t of series(13,0,2*Math.PI).slice(0,12)) {
    k.g.beam(f(.299*Math.cos(t),3.446+.299*Math.sin(t),-1.191),f(.352*Math.cos(t),3.446+.352*Math.sin(t),-1.191),.018,k.iron);
  }
  k.g.beam(f(0,3.446,-1.184),f(-.123,3.641,-1.184),.024,k.iron);
  k.g.beam(f(0,3.446,-1.165),f(.082,3.174,-1.165),.019,k.iron);
  k.roundel(f,0,3.446,.035,-1.143,k.brass,9);
}

// Above the clock two rings flank a blank tablet. The paired fluted blocks
// sit on the axis of the Tuscan columns, directly below the name fascia.
function clockFrieze(k:GlenKit,f:Face) {
  const {granite,dressed,bead,shade,panel,roundel,fillet}=k;
  panel(f,0,4.53,6.961,.504,.16,.484,dressed);
  panel(f,0,4.292,5.874,.082,.229,.344,bead);
  panel(f,0,4.367,5.849,.043,.204,.302,granite);
  fillet(f,0,4.569,2.303,.342,.209,.038,bead);
  panel(f,0,4.571,2.178,.227,.18,.089,granite);
  for(const s of pair) {
    for(const x of [1.449,2.506]) {
      roundel(f,s*x,4.546,.184,.194,shade,18);
      roundel(f,s*x,4.546,.167,.221,bead,18);
      roundel(f,s*x,4.546,.132,.234,granite,18);
    }
    for(const x of [1.908,2.872]) {
      const u=x*s;
      panel(f,u,4.504,.424,.529,.241,.261,dressed);
      for(const i of [-1,0,1]) {
        panel(f,u+i*.126,4.513,.079,.423,.284,.089,bead);
        panel(f,u+i*.126,4.256,.062,.101,.302,.116,granite);
      }
      panel(f,u,4.313,.437,.061,.332,.335,bead);
      panel(f,u,4.756,.51,.082,.321,.268,granite);
    }
    // Folded stone brackets to either side of the recessed sign band.
    const u=3.508*s;
    k.raised(f,[[u-.139,4.278],[u+.139,4.278],[u+.247,4.801],[u-.247,4.801]],.061,.252,dressed);
    for(const dx of [-.157,0,.157]) {
      k.g.beam(f(u+dx*.541,4.313,.25),f(u+dx,4.686,.383),.082,bead,.121);
    }
    panel(f,u,4.772,.558,.136,.431,.432,granite);
    panel(f,u,4.891,.729,.084,.457,.457,bead);
    panel(f,u,5.128,.686,.423,.391,.391,dressed);
    fillet(f,u,5.129,.596,.37,.425,.045,bead);
    panel(f,u,5.36,.771,.081,.459,.466,bead);
  }
}

export function entrance(k:GlenKit,f:Face,east:boolean) {
  const {granite,shade,dressed,shaft,bead,bronze,wood,stoneFloor,iron,lobby,brass,rect,panel,quad}=k;
  const w=portalWidth(east);
  const doorDepth=1.58;
  // Two open recesses, with separate floor, soffit and jamb returns.
  quad(stoneFloor,f(-w/2,.241,.027),f(w/2,.241,.027),f(w/2,.241,-doorDepth),f(-w/2,.241,-doorDepth));
  quad(shade,f(-w/2,4.26,-doorDepth),f(w/2,4.26,-doorDepth),f(w/2,4.26,.24),f(-w/2,4.26,.24));
  panel(f,0,.158,w+.193,.154,east ? .79 : .115,east ? .854 : .17,stoneFloor);
  for(const s of pair) {
    const x=s*w/2;
    // Each inward-facing reveal turns towards the centre of the vestibule.
    const side:Face=(u,y,d=0)=>f(x-s*d,y,-.767+s*u);
    k.lampWall(side,0,2.238,1.638,4.062,[0,3.772],granite);
    panel(side,0,.394,1.568,.306,.032,.067,shade);
    k.fillet(side,0,2.232,1.129,2.956,.041,.059,dressed);
    panel(side,0,3.801,1.58,.072,.073,.091,bead);
    panel(side,0,3.827,.175,.224,.107,.122,iron);
    k.g.beam(side(0,3.825,.056),side(0,3.846,.295),.054,k.metal);
    k.g.beam(side(0,3.885,.288),side(0,3.738,.218),.154,k.metal,.146);
    k.g.beam(side(0,3.738,.218),side(0,3.715,.207),.122,k.lamp,.119);
    const j=x+s*.257;
    panel(f,j,2.201,.522,4.13,.136,.238,granite);
    if (east) {
      ionicCap(k,f,j,-.047);
      k.fillet(f,j,3.649,.396,.405,.174,.039,bead);
      panel(f,j,3.647,.226,.248,.183,.084,shaft);
    } else {
      // The stone courses return across the broader southern door piers.
      for (const h of series(8,1.169,4.01)) {
        k.raised(f,[[j-.253,h-.19],[j+.253,h-.19],[j+.253,h+.181],[j-.253,h+.181]],.123,.157,granite);
      }
      panel(f,j,.615,.526,.795,.173,.19,granite);
      panel(f,j,4.188,.716,.15,.221,.249,bead);
    }
    panel(f,s*1.312,1.493,.157,2.49,-1.28,.281,wood);
    panel(f,s*2.627,1.493,.174,2.49,-1.314,.244,wood);
    doorLeaf(k,at(f,0,-1.424),s*1.982,1.105,lobby,true,!east);
  }
  order(k,f,east);
  const plaqueX=-w/2-.26;
  panel(f,plaqueX,3.006,.387,.259,.187,.059,brass);
  k.inscription(f,east ? '28':'2',plaqueX,3.04,.201,east ? .171 : .072,.099,iron);
  k.inscription(f,east?labels.bundZhongshan:labels.bundBeijing,plaqueX,2.948,.204,.257,.045,iron);
  // The south portico opens into bund28Hall. Keep the clock, grille and side casements.
  if (east) rect(f,0,2.145,w,4.25,-doorDepth,k.joint);
  panel(f,0,2.755,5.529,.132,-1.258,.285,wood);
  if (east) rect(f,0,3.504,5.301,1.345,-1.386,lobby);
  for(const x of series(13,-2.441,2.441)) {
    for(const s of pair) rect(f,x,3.501+s*.456,.09,.114,-1.377,bronze);
  }
  leadwork(k,f,0,2.828,5.301,1.345,0,26,6,-1.352,.03,iron);
  for(const x of [-2.676,-1.338,1.338,2.676]) panel(f,x,3.476,.104,1.399,-1.284,.179,wood);
  panel(f,0,4.211,5.553,.092,-1.267,.207,wood);
  k.g.beam(f(0,4.26,-.457),f(0,4.024,-.457),.052,iron);
  turned(k,f,0,-.457,[[.025,3.692],[.119,3.782],[.146,3.974],[.056,4.029]],k.lamp,8);
  for(const h of [3.791,3.966]) turned(k,f,0,-.457,[[.144,h],[.146,h+.028]],bronze,8);

  if(east) {
    turnstile(k,f);
    for(const s of pair) {
      planter(k,f,s*4.05);
      for(const x of [1.071,2.384]) {
        k.g.beam(f(s*x,.241,-.192),f(s*x,1.143,-.192),.031,iron);
        k.g.beam(f(s*x,1.143,-.192),f(s*x,1.143,-1.225),.029,iron);
      }
    }
    panel(f,0,4.514,7.115,.494,.306,.535,granite);
    panel(f,0,4.271,7.16,.061,.354,.572,dressed);
    crest(k,f,0,4.51,.497,.936);
    for(const s of pair) {
      stoneRail(k,f,s*2.348,5.634,2,.327);
      panel(f,s*2.693,4.912,2.241,.181,.409,.45,dressed);
      panel(f,s*2.693,5.041,2.296,.085,.468,.499,bead);
      for(const x of [1.84,2.335,2.83,3.325,3.82,4.315,4.81]) {
        panel(f,x*s,4.794,.201,.118,.369,.26,bead);
      }
      panel(f,s*3.398,5.531,.551,.451,.272,.279,dressed);
      k.fillet(f,s*3.398,5.587,.416,.353,.304,.042,bead);
    }
  } else {
    clock(k,f);
    clockFrieze(k,f);
    panel(f,0,4.873,6.512,.078,.415,.596,bead);
    panel(f,0,5.126,6.499,.413,.378,.473,granite);
    k.inscription(f,labels.bundClearingHouseCompany,0,5.123,.398,4.323,.29,bronze,.033);
    panel(f,0,5.352,6.567,.069,.421,.543,bead);
    stoneRail(k,f,0,5.746,5,.311,.83);
    for(const s of pair) {
      panel(f,2.629*s,5.729,.983,.681,.278,.321,dressed);
      k.fillet(f,2.629*s,5.741,.784,.472,.312,.052,bead);
    }
  }
}
