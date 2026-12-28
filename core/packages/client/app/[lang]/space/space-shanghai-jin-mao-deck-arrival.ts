import type { Face } from './space-shanghai-block';
import { offset, radial, stoneTop, tau, tilt, type Deck } from './space-shanghai-jin-mao-deck-kit';

function car(k: Deck, f: Face) {
  const { m, box, rod, spot } = k;
  // The cabin is open on this level. The polished threshold is level
  // with the stone and does not interrupt the route into the gallery.
  box(m.basalt,f,[0,.043,-1.579],[2.822,.015,2.641]);
  box(m.slate,f,[0,2.701,-1.56],[2.85,.107,2.78]);
  box(m.plaster,f,[0,2.626,-1.558],[2.418,.052,2.282]);
  for (const side of [-1,1]) {
    for (let j=0;j<4;j++) {
      const z=-.637-j*.612;
      box(j%2 ? m.chestnut : m.steel,f,[1.369*side,1.349,z],[.076,2.578,.592]);
    }
    for (const h of [.165,2.345,2.492])
      box(m.copper,f,[1.315*side,h,-1.555],[.041,.037,2.564]);
    for (const z of [-.661,-1.519,-2.438])
      rod(m.chrome,f(1.336*side,.974,z),f(1.226*side,.974,z),.048,6);
    rod(m.chrome,f(1.23*side,.974,-.501),f(1.23*side,.974,-2.548),.066,8);
    for (const z of [-.82,-2.23])spot(f,.73*side,z,2.6,.104);
    box(m.amber,f,[side*1.226,2.607,-1.56],[.047,.039,2.29]);
    box(m.steel,f,[side*1.124,1.336,-.344],[.493,2.617,.142]);
    box(m.shadow,f,[side*1.072,1.26,-.423],[.191,.776,.041]);
    for(const y of [1.018,1.159,1.3]) k.cylinder(y===1.3?m.white:m.chrome,f,[side*1.072,y,-.452],.041,.041,.018,10,Math.PI/2);
  }
  box(m.chestnut,f,[0,1.353,-2.794],[2.705,2.636,.094]);
  box(m.slate,f,[0,1.564,-2.731],[2.419,1.462,.051]);
  for (const x of [-1.219,0,1.219])box(m.copper,f,[x,1.574,-2.698],[.033,1.489,.024]);
  for (const y of [.819,2.311])box(m.copper,f,[0,y,-2.696],[2.467,.034,.026]);
  for (const x of [-1.124,0,1.124])rod(m.chrome,f(x,.974,-2.727),f(x,.974,-2.594),.041,6);
  rod(m.chrome,f(-1.17,.974,-2.604),f(1.17,.974,-2.604),.061,8);
}

function portal(k: Deck, f: Face, open: boolean) {
  const { m,box } = k;
  for(const side of [-1,1]) {
    box(m.marble,f,[side*1.327,1.356,-.086],[.706,2.645,.371]);
    box(m.slate,f,[side*1.325,.143,.1],[.718,.211,.029]);
    box(m.copper,f,[side*.951,1.347,-.061],[.124,2.645,.462]);
    box(m.chrome,f,[side*.954,1.347,.167],[.059,2.645,.036]);
    box(m.shadow,f,[side*.86,1.317,-.206],[.078,2.602,.319]);
    if(!open) {
      box(m.steel,f,[side*.421,1.287,-.164],[.836,2.499,.124]);
      box(m.slate,f,[side*.412,1.273,-.097],[.708,2.295,.013]);
      box(m.copper,f,[side*.406,1.275,-.081],[.664,2.246,.021]);
    }
  }
  if (open) car(k,f);
  box(m.shadow,f,[0,2.621,-.153],[1.92,.249,.243]);
  box(m.copper,f,[0,2.579,.039],[1.921,.158,.273]);
  box(m.white,f,[0,2.504,.047],[1.537,.033,.054]);
  box(m.steel,f,[0,.044,-.072],[1.737,.023,.424]);
  for(let i=-2;i<=2;i++) box(m.slate,f,[0,.059,-.068+i*.069],[1.694,.008,.021]);
  box(m.slate,f,[0,2.942,.147],[.662,.336,.088]);
  box(m.belt,f,[0,2.942,.194],[.587,.276,.032]);
  k.label(f,'88',[.061,2.932,.219],.229,.146,m.amber);
  const tip = open ? -.13 : .13;
  const dir = open ? -1 : 1;
  k.members(m.white).triangle(f(-.166-.064*dir,2.946-tip/2,.214),f(-.166+.064*dir,2.946-tip/2,.214),f(-.167,2.946+tip/2,.214));
}

export function arrival(k: Deck) {
  const { m, box } = k;
  const f=radial(tilt+tau*5/8,13.899);
  for(const side of [-1,1]) {
    box(m.marble,f,[side*3.458,1.998,-1.491],[.197,3.957,3.247]);
    box(m.basalt,f,[side*3.461,.149,-1.49],[.236,.228,3.287]);
    box(m.copper,f,[side*3.578,1.402,-.306],[.052,2.625,.067]);
    portal(k,offset(f,side*1.68,0),side>0);
  }
  box(m.marble,f,[0,1.309,-3.031],[6.742,2.551,.193]);
  box(m.basalt,f,[0,.134,-3.133],[6.746,.2,.093]);
  box(m.marble,f,[0,3.329,-1.401],[6.721,1.381,3.061]);
  box(m.steel,f,[0,2.662,.141],[6.72,.041,.042]);
  box(m.chestnut,f,[0,3.656,.113],[7.113,.53,.189]);
  box(m.copper,f,[0,3.356,.143],[7.17,.078,.188]);
  box(m.amber,f,[0,3.296,.209],[7.053,.047,.079]);
  box(m.shadow,f,[0,3.985,-.493],[7.31,.203,1.747]);
  for(let j=-3;j<=3;j++)k.spot(f,j,.302,3.881,.076);
  // Both lift doors share one stainless return control and a floor marker.
  box(m.steel,f,[0,1.292,.137],[.237,.922,.091]);
  box(m.shadow,f,[0,1.327,.191],[.131,.636,.037]);
  for (const y of [1.19,1.426])k.cylinder(m.chrome,f,[0,y,.217],.047,.047,.023,12,Math.PI/2);
  for (const s of [-1,1]) {
    box(m.slate,f,[s*3.098,1.67,.132],[.39,.635,.071]);
    box(m.cream,f,[s*3.098,1.671,.174],[.325,.571,.016]);
    for(let i=0;i<6;i++)box(i===0?m.vermilion:m.slate,f,[s*3.098,1.835-i*.063,.188],[i===0?.167:.261,.021,.011]);
  }
}

function binoculars(k: Deck, f: Face) {
  const { m, box, cylinder, rod }=k;
  const base=stoneTop;
  // Twin sight tubes, pivot, handle and coin return, with an inclined
  // axis. The long end points outward and slightly below the horizon.
  cylinder(m.slate,f,[0,base+.04,0],.326,.293,.08);
  cylinder(m.steel,f,[0,base+.096,0],.291,.138,.06);
  cylinder(m.chrome,f,[0,.594,0],.087,.074,.915,12);
  for (const h of [.242,.882])cylinder(m.shadow,f,[0,h,0],.108,.104,.076,12);
  cylinder(m.slate,f,[0,1.071,0],.12,.138,.214,12);
  box(m.shadow,f,[0,1.031,-.105],[.198,.269,.127]);
  box(m.steel,f,[0,1.038,-.178],[.149,.215,.023]);
  box(m.belt,f,[0,1.088,-.193],[.076,.014,.013]);
  box(m.slate,f,[0,.976,-.206],[.087,.037,.052]);
  box(m.slate,f,[0,1.215,0],[.346,.085,.14]);
  for(const s of [-1,1]) {
    box(m.steel,f,[s*.157,1.308,0],[.036,.247,.121]);
    rod(m.shadow,f(s*.069,1.428,0),f(s*.194,1.428,0),.079,8);
    rod(m.chrome,f(s*.178,1.422,-.054),f(s*.178,1.38,-.147),.034,6);
    rod(m.belt,f(s*.178,1.38,-.14),f(s*.178,1.249,-.193),.049,8);
    const tube=(d:number,r:number,h:number,mat:typeof m.slate) =>
      cylinder(mat,f,[s*.067,1.439-.21*d,d],r,r,h,10,Math.PI/2+.207);
    tube(.028,.064,.293,m.steel);
    tube(.171,.071,.067,m.slate);
    tube(.206,.056,.009,m.blue);
    tube(-.151,.046,.112,m.shadow);
    tube(-.184,.052,.063,m.belt);
    tube(-.217,.035,.012,m.chrome);
    tube(-.224,.025,.006,m.blue);
  }
}

export function optics(k: Deck) {
  for(const [j,x] of [[0,-3.608],[0,2.454],[1,3.727],[2,-3.594],[2,3.614],
    [3,-4.061],[3,-1.823],[3,2.99],[3,5.019]]) {
    const f=radial(tilt+j*tau/4,24.258);
    binoculars(k,offset(f,x,0));
  }
}
