import * as THREE from 'three';
import { localFace, ribbon, type Face, type Plan } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { arc, arch, circle, landing, pair, pavement, pi, rect, seq, shift, street, type Club, type Mat } from './space-bund-shanghai-club-kit';
import { casement, cut, drapery, garland, keyStone, rosette, scroll } from './space-bund-shanghai-club-craft';
import { basement, courses } from './space-bund-shanghai-club-front';

const gateAxis = 4.133, doorHalf = 1.55, mouth = 1.681, spring = 4.098;
const door = arch(0,mouth,.17,spring,mouth,22);

function crest(k: Club, f: Face, x: number, y: number, z: number, w: number, mat: Mat, cast = false) {
  // The openwork overlapping W and A on the triangular pane.
  const stroke = (a: number, b: number, c: number, d: number, sw: number) => {
    const offset = sw*w;
    const path: Plan = [[x+w*a,y+w*b],[x+w*c,y+w*d],[x+w*c+offset,y+w*d],[x+w*a+offset,y+w*b]];
    if (cast) k.slab(f,path,z,z-.012,mat);
    else k.skin(f,path,z,mat);
  };
  stroke(-.5,.328,-.145,-.323,.078);
  stroke(-.103,.328,.252,-.323,.076);
  stroke(-.093,-.303,.246,.328,.037);
  stroke(.27,-.297,.605,.328,.041);
  stroke(-.356,.328,-.032,-.276,.028);
  stroke(.032,.328,.371,-.281,.027);
  k.box(f,x+.138*w,y+.036*w,z-.003,.279*w,.033*w,.009,mat);
}

function oculus(k: Club, s: number) {
  const { m, fillet, box, opening, print } = k;
  const f = shift(street,s*gateAxis);
  const r = .627, y = 6.046;
  opening(f,circle(0,y,r),0,-.41,m.reveal,m.lit);
  for (const d of pair) {
    const span = Math.sqrt(r*r-.221**2)*2;
    box(f,d*.221,y,-.391,.036,span,.052,m.iron);
    box(f,0,y+d*.221,-.384,span,.037,.047,m.iron);
    rosette(k,f,d*.971,y-.047,.154,.167);
    garland(k,f,[d*.942,y+.075],[d*.876,y-.488],.137,.07,.187);
  }
  k.slab(f,circle(0,y,.826),.092,-.028,m.ivory,[circle(0,y,r)]);
  fillet(f,arc(0,y,.902,.916,16),.164,.131,.179,m.ivory);
  fillet(f,arc(0,y,.843,.847,16),.197,.041,.112,m.rim);
  keyStone(k,f,0,y+.568,.08,.573,.893);
  box(f,0,4.934,.044,1.261,.422,.137,m.ivory);
  box(f,0,4.942,.109,1.111,.338,.057,m.ashlar);
  for (const dy of pair) box(f,0,4.943+dy*.211,.127,1.064,.046,.064,m.rim);
  print(f,s<0 ? '1864':'1910',0,4.958,.129,.631,.206,m.rim,.052);
}

function grille(k: Club, f: Face, width: number, bottom: number, top: number, trim: boolean) {
  const { m, box, fillet, gem } = k;
  const h = top-bottom, w = width/2, y = bottom+.66;
  const count = trim ? 10:7;
  for (const x of [-w,w]) box(f,x,bottom+h/2,0,.066,h,.066,m.iron);
  for (const level of [bottom+.081,y-.116,y+.12,top-.423,top-.093])
    box(f,0,level,.019,width,.046,.061,m.iron);
  for (let i=1; i<count; i++) {
    const u = (i/count-.5)*width;
    box(f,u,bottom+h/2,.008,.028,h-.086,.024,m.iron);
    if (trim) {
      gem(f,u,y+.646,.024,.082,.352,.076,m.bronze);
      gem(f,u,y+.853,.023,.089,.143,.078,m.iron);
      gem(f,u,y,.047,.126,.138,.061,m.bronze);
    }
  }
  for (const i of [-1,1]) {
    const x = i*w*.5;
    fillet(f,arc(x,top-.258,w*.503,.139,12,0,pi*2),.049,.032,.019,m.bronze);
    garland(k,f,[i*w*.779,top-.405],[i*w*.779,top-1.38],.043,.15,.144,m.gilt);
    if (trim) fillet(f,arc(i*(w-.06),top-.044,.174,.169,10,0,pi),.072,.035,.037,m.iron);
  }
}

function sideEntry(k: Club, s: number) {
  const { m, box, opening, turn, print } = k;
  const f = shift(street,s*gateAxis);
  const cut = rect(0,2.11,.17,3.399);
  opening(f,cut,0,-.91,m.reveal);
  k.skin(f,cut,-.91,m.tile,[],{ x:0, y:3.218, span:1.231, reach:-.998 });
  box(f,0,3.276,-.565,.344,.247,.388,m.bronze);
  box(f,0,3.134,-.565,.233,.097,.273,m.light);
  for (const d of pair) {
    const x = d*1.031;
    k.skin(f,rect(d*.293,.414,1.286,2.579),-.889,m.lit);
    k.strip(f,d*.293,2.012,-.857,.422,.055,.043,m.oak,false);
    turn(f,x,.027,[[.198,.142],[.205,.331],[.177,.411],[.152,2.989],[.169,3.011],
      [.179,3.099],[.221,3.141],[.218,3.232]],m.shaft,14);
    box(f,x,3.257,.021,.533,.106,.519,m.base);
  }
  grille(k,shift(f,0,-.269),1.885,.218,3.185,true);
  box(f,0,3.397,.066,2.803,.143,.474,m.rim);
  box(f,0,3.546,.023,2.519,.171,.272,m.ivory);
  keyStone(k,f,0,3.152,.096,.512,.672);
  const plaque = shift(street,2.296*s);
  box(plaque,0,2.468,.042,.523,.598,.102,m.gilt);
  box(plaque,0,2.468,.097,.494,.568,.024,m.tile);
  crest(k,plaque,-.015,2.627,.124,.166,m.rim);
  print(plaque,'WALDORF',0,2.495,.115,.342,.047,m.ivory);
  print(plaque,'ASTORIA',0,2.423,.115,.319,.048,m.ivory);
  print(plaque,'SHANGHAI ON THE BUND',0,2.321,.115,.429,.027,m.ivory);
  print(plaque,labels.bundWaldorf,0,2.264,.115,.425,.033,m.ivory);
}

function portal(k: Club) {
  const { m, box, opening, slab, fillet } = k;
  const throat = arch(0,doorHalf,.17,spring,doorHalf,22);
  const ring = (path: Plan, z: number) => [...path,path[0]].map(([x,y])=>street(x,y,z));
  ribbon(k.g,ring(throat,-.224),ring(door,0),m.ivory);
  opening(street,throat,-.224,-2.476,m.ashlar);
  const cutStone = (r:number,i:number,extra:number) => pi*i/9+extra/r;
  for (const i of seq(9)) {
    const edge = (r:number) => arc(0,spring,r,r,3,cutStone(r,i,.009),cutStone(r,i+1,-.009));
    const path = [...edge(mouth),...edge(mouth+.412).reverse()];
    slab(street,path,.067,-.107,m.ashlar);
  }
  keyStone(k,street,0,spring+doorHalf-.019,.081,.966,1.749);
  for (const s of pair) {
    const x = 2.126*s;
    box(street,x,7.037,.09,1.055,1.664,.244,m.ivory);
    box(street,x,7.748,.199,1.203,.196,.34,m.rim);
    box(street,x,6.215,.156,1.093,.106,.347,m.rim);
    box(street,x,7.268,.249,.314,.711,.15,m.rim);
    for (const d of pair) {
      scroll(k,street,x+d*.293,7.694,.449,.214,d,m.ivory);
      garland(k,street,[x+d*.431,7.634],[x+d*.439,6.377],.297,.024,.221);
    }
    garland(k,street,[s*.271,7.827],[s*1.691,7.666],.296,.358,.442);
    const leaf = [[s*.24,5.663],[s*.397,7.301],[s*.28,7.404],[s*.13,5.663]] as Plan;
    slab(street,leaf,.347,.198,m.rim);
  }
  box(street,0,7.787,.256,1.071,.452,.629,m.ivory);
  for (const i of [-2,-1,0,1,2]) {
    const x = i*.187;
    fillet(street,arc(x,7.813,.078,.227,7,pi,2*pi),.629,.062,.115,m.rim);
  }
  garland(k,street,[-.727,7.672],[.727,7.672],.512,.429,.53);
  rosette(k,street,0,7.278,.609,.184);

  // Five shallow outside risers to a glazed pair, then the carpeted flight
  // inside. The gates fold flat against the sides under the barrel vault.
  box(street,0,.124,-1.312,3.184,.187,2.716,m.marble);
  const inlay: Face = (x,t,z=0) => [x,.225+z,-t];
  for (const x of [-1.146,0,1.146]) {
    k.skin(inlay,[[x-.177,.229],[x+.177,.229],[x,.373]],0,m.tile);
    k.skin(inlay,[[x-.092,.534],[x+.092,.534],[x,.442]],0,m.tile);
  }
  for (const i of seq(5)) {
    const y = pavement+(landing-pavement)*(i+1)/5;
    const z = -.61-i*.29;
    const w = i<4 ? 2.783:3.139;
    box(street,0,y-.122,z-.146,w,.244,.307,m.marble);
    box(street,0,y-.025,z,w-.028,.048,.055,m.rim);
  }
  box(street,0,landing-.105,-2.826,3.241,.21,1.515,m.marble);
  for (const s of pair) {
    grille(k,localFace(s*1.481,-.912,s*pi/2),1.365,.239,3.671,false);
    for (const y of [.538,3.328]) box(street,s*1.524,y,-.271,.168,.089,.199,m.bronze);
    for (const x of [s*.733,s*1.469]) box(street,x,2.302,-2.453,.083,2.668,.139,m.oak);
  }
  const window = { x:0,w:3.102,lo:3.517,hi:5.647,rise:doorHalf };
  casement(k,street,window,-2.484,.088,m.lit,4,2,[],.088);
  box(street,0,3.502,-2.448,3.11,.21,.203,m.oak);
  box(street,0,3.384,-2.432,3.067,.052,.253,m.bronze);
  // Turn only the two central leaves inward, about the old fixed stiles.
  // Their handles and the meeting stile move with the glass, leaving the
  // top landing clear of both the threshold and the first carpeted tread.
  for (const s of pair) {
    const opened = localFace(s*.728,-2.48,s*pi/2);
    const outer: Face = (u,y,d=0) => street(u,y,d-2.48);
    for (const f of [outer,opened]) {
      const x = f===outer ? s*1.092:-s*.364;
      k.skin(f,rect(x,.728,1.013,3.396),0,m.glass);
      box(f,x,1.154,.002,.734,.305,.093,m.oak);
      box(f,x,1.151,.066,.617,.219,.055,m.bronze);
      box(f,x,1.151,.101,.535,.152,.031,m.oak);
      box(f,x,3.343,.029,.728,.074,.091,m.oak);
      const handle = f===outer ? s*1.138:-s*.595;
      box(f,handle,2.115,.169,.039,.813,.058,m.gilt);
      for (const h of [1.744,2.487]) box(f,handle,h,.107,.044,.048,.15,m.bronze);
    }
    box(opened,-s*.706,2.218,.049,.047,2.418,.13,m.oak);
  }
  // Glazed octagonal lantern hangs behind the canopy truss.
  const z = -1.219;
  k.round(street,0,z,4.769,5.665,.038,m.bronze);
  k.round(street,0,z,3.998,4.81,.257,m.canopy,.257,8);
  k.round(street,0,z,4.109,4.758,.042,m.gilt,.036,6);
  for (const y of [3.938,4.107,4.763]) k.round(street,0,z,y,y+.052,.29,m.iron,.29,8);
  for (const i of seq(8)) {
    const ang = i*pi/4;
    box(street,.258*Math.cos(ang),4.397,z+.258*Math.sin(ang),.026,.809,.025,m.iron);
    if (i%2) {
      const dx=.144*Math.cos(ang), dz=.144*Math.sin(ang);
      box(street,dx,4.369,z+dz,.018,.528,.017,m.gilt);
      for (const y of [4.288,4.618]) k.gem(street,dx,y,z+dz,.112,.211,.112,m.light);
    }
  }
}

// The 1916 canopy profile restored by SIADR. The two roof surfaces intersect
// at inclined valleys rather than passing through a solid rectangular awning.
function canopy(k: Club) {
  const { m, g, box, beam } = k;
  const h = 3.527, span = 6.754, reach = 3.298, ridge = 4.931, half = 2.247;
  const side = (t:number) => h+1.075*(1-t);
  const valley = (t:number) => half*(1-(side(t)-h)/(ridge-h));
  const edge = (s:number,t:number) => street(s*valley(t),side(t),t*reach);
  for (const s of pair) {
    const a = edge(s,0), b = edge(s,1);
    ribbon(g,[a,b],[street(s*span,side(0),0),street(s*span,h,reach)],m.canopy);
    ribbon(g,[street(0,ridge,0),street(0,ridge,reach)],[a,b],m.canopy);
    const f = localFace(s*span,0,-s*pi/2);
    k.skin(f,[[0,h],[0,side(0)],[-s*reach,h]],-.021,m.canopy);
    beam(street,[s*span,h,0],[s*span,h,reach],.129,m.iron,.148);
    beam(street,[s*span,side(0),0],[s*span,h,reach],.073,m.iron);
    beam(street,[s*span,side(0),0],[s*span,h-.089,0],.087,m.iron);
    beam(street,[s*span,side(.06),.195],[s*span,h,1.127],.049,m.iron);
    beam(street,[s*span,h,1.373],[s*span,side(1.373/reach),1.373],.047,m.iron);
    g.beam(a,b,.093,m.iron);
    for (const i of seq(9)) {
      const t = i/9;
      beam(street,edge(s,t),[s*span,side(t),t*reach],i ? .033:.081,m.bronze);
    }
    for (const i of [0,1,2]) {
      const x = s*(2.57+i*1.963);
      const x0 = s*(2.153+i*2.037);
      beam(street,[x0,side(0),.013],[x,h,reach],.048,m.iron);
      if (i===1) continue;
      const anchor = i===0 ? .222:.04;
      beam(street,[x0,6.706,anchor],[x,h,reach],.046,m.iron);
      beam(street,[x0,6.706,anchor],[x0+(x-x0)*.22,6.006,anchor+(reach-anchor)*.22],.067,m.bronze);
      k.gem(street,x0,6.706,anchor,.176,.192,.171,m.gilt);
      box(street,x,h+.059,reach-.094,.129,.168,.239,m.iron);
    }
    for (const t of [0,.35,.68,1]) beam(street,[0,ridge,t*reach],edge(s,t),.069,m.iron);
    const lamp = edge(s,.35);
    box(street,lamp[0],lamp[1]+.078,lamp[2],.18,.163,.197,m.iron);
    box(street,lamp[0],lamp[1]-.014,lamp[2],.127,.049,.136,m.light);
    const truss = shift(street,0,reach);
    box(truss,s*(span+half)/2,h-.038,0,span-half,.179,.161,m.iron);
    box(truss,s*.549,h+.505,.017,.042,1.033,.063,m.bronze);
    const bracket = localFace(s*span,0,-s*pi/2);
    beam(bracket,[0,3.055,0],[-s*.899,3.449,0],.068,m.bronze);
    box(bracket,0,3.237,0,.133,.628,.095,m.iron);
    scroll(k,bracket,-s*.186,3.292,.039,.109,s,m.iron);
  }
  const face = shift(street,0,reach);
  k.skin(face,[[-half,h],[half,h],[0,ridge]],0,m.canopy);
  crest(k,face,-.066,4.023,.01,.721,m.bronze,true);
  box(face,0,h-.043,.017,2*half,.116,.153,m.iron);
  box(street,0,ridge,reach/2,.109,.082,reach+.074,m.iron);
  const truss = shift(street,0,2.334);
  box(truss,0,h-.043,0,2*span,.07,.086,m.iron);
  box(truss,0,h+.209,0,2*span,.056,.063,m.bronze);
  for (const i of seq(40)) {
    const node = (j:number) => truss(span*(j/20-1),h+(j%2?.209:-.043),0);
    g.beam(node(i),node(i+1),.039,m.iron);
  }
}

function topiary(k: Club, x: number) {
  const { m, g, round } = k;
  const z = .486;
  k.turn(street,x,z,[[.204,.196],[.253,.228],[.311,.691],[.329,.715],[.314,.746],[.271,.747]],m.iron,14);
  round(street,x,z,.698,.734,.292,m.tile);
  round(street,x,z,.739,1.745,.042,m.oak,.031);
  for (const [y,rad,hh,n] of [[.803,.291,.157,49],[1.78,.357,.308,116]]) {
    const bush = new THREE.IcosahedronGeometry(1,2);
    const p = bush.getAttribute('position');
    for (let i=0; i<p.count; i++) {
      const a = p.getX(i), b = p.getY(i), c = p.getZ(i);
      const scale = .987+.068*Math.cos(13*a+4*c+x)*Math.sin(7*b-3*c);
      p.setXYZ(i,a*scale,b*scale,c*scale);
    }
    g.add(bush.scale(rad,hh,rad),m.leaf,[x,y,z]);
    // Alternate the pointed leaves along a spherical spiral over the clipped
    // crown. The root of each leaf starts just inside the continuous hull.
    for (const i of seq(n)) {
      const a=2.399963*i+x, h=(i+.5)*2/n-1, r=Math.sqrt(1-h*h);
      const c=Math.cos(a), s=Math.sin(a);
      const tip=(reach:number,across:number,lift:number) => street(
        x+rad*r*s*reach+c*across-h*s*lift, y+hh*h*reach+r*lift,
        z+rad*r*c*reach-s*across-h*c*lift);
      const lean=.027*Math.cos(i*3.171), d=.033+.008*Math.sin(a*1.86);
      ribbon(g,[tip(1.084,lean,.056),tip(1.024,d,0)],
        [tip(1.021,-d,0),tip(.872,-lean,-.048)],m.leaf);
    }
  }
}

export function streetLevel(k: Club) {
  const { m, box, print, skin } = k;
  const holes: Plan[] = [door];
  const jamb = 2.985;
  for (const s of pair) {
    const x = s*8.266;
    const window = { x,w:1.609,lo:3.61,hi:7.036 };
    const apertures = [circle(s*gateAxis,6.046,.627),rect(s*gateAxis,2.11,.17,3.399),
      rect(x,1.625,.655,2.154),cut(window)];
    holes.push(...apertures);
    skin(street,rect(s*(11.02+jamb)/2,11.02-jamb,-.21,7.997),0,m.ashlar,apertures,
      { x,y:-.826,span:5.874,reach:1.266 });
    basement(k,shift(street,x),1.625,true);
    casement(k,street,window,0,.251,m.glass,4,5,[],.035);
    drapery(k,street,window,-.465,s+4,false,s<0);
    box(street,x,5.223,-.086,1.616,.167,.354,m.ivory);
    keyStone(k,street,x,7.038,.019,1.109,.795);
    oculus(k,s);
    sideEntry(k,s);
    topiary(k,2.376*s);
    const pipe = 10.731*s;
    k.round(street,pipe,.151,.228,7.622,.072,m.bronze,.072,10);
    for (const h of [.453,2.114,4.43,6.818])
      k.round(street,pipe,.151,h,h+.071,.097,m.iron,.097,10);
    k.round(street,pipe,.151,7.247,7.671,.11,m.iron,.192,8);
    box(street,pipe,7.686,.104,.474,.088,.377,m.bronze);
    for (const [l,r] of [[mouth+.003,gateAxis-1.062],[gateAxis+1.062,11.012]]) {
      box(street,s*(l+r)/2,.273,.028,r-l,.642,.177,m.base);
    }
  }
  skin(street,rect(0,jamb*2,-.21,7.997),0,m.ashlar,[door],
    { x:0,y:4.863,span:2.42,reach:1.022 });
  courses(k,street,22.04,holes,[1.351,2.129,2.896,3.673,4.462,5.243,6.018,6.801,7.581]);
  box(street,0,7.884,.046,22.029,.13,.314,m.ivory);
  box(street,0,8.0125,.047,22.029,.127,.438,m.rim);
  portal(k);
  canopy(k);
  const mat: Face = (x,y,z=0) => [x,pavement+.019+z,.338-y];
  box(mat,0,0,-.016,3.046,1.082,.036,m.tile);
  crest(k,mat,-.022,.285,.011,.364,m.base);
  print(mat,'WALDORF ASTORIA',0,.053,.008,1.852,.129,m.ivory);
  print(mat,'SHANGHAI ON THE BUND',0,-.105,.008,1.637,.083,m.base);
  print(mat,labels.bundWaldorf,0,-.277,.008,1.721,.108,m.ivory);
  const number = shift(street,-17.664);
  box(number,0,2.383,.046,.481,.361,.068,m.bronze);
  box(number,0,2.383,.081,.454,.34,.018,m.rim);
  print(number,labels.bundZhongshan,0,2.495,.099,.361,.052,m.iron);
  print(number,'2',0,2.352,.099,.137,.183,m.iron);
  const heritage = shift(street,6.844);
  box(heritage,0,2.233,.047,.874,.581,.096,m.bronze);
  box(heritage,0,2.233,.101,.848,.559,.026,m.base);
  print(heritage,labels.bundNationalHeritage,0,2.391,.118,.489,.035,m.iron);
  print(heritage,labels.bundHeritage,0,2.307,.118,.248,.024,m.iron);
  print(heritage,labels.bundShanghaiClub+'大楼',0,2.246,.118,.529,.061,m.iron);
  print(heritage,'The former Shanghai Club',0,2.182,.118,.431,.027,m.iron);
  print(heritage,labels.bundZhongshan+'2号',0,2.112,.118,.247,.028,m.iron);
  for (const dx of pair) for (const dy of pair)
    k.gem(heritage,dx*.36,2.234+dy*.218,.119,.028,.031,.018,m.bronze);
}
