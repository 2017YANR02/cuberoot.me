import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { onFace, planPoint, ribbon, type Plan } from './space-shanghai-block';
import { centre, count, sides, tau, wallFace, type Finish, type Hall } from './space-shanghai-bund-news-hall-kit';

// The small furnishings are scale and use estimates. Keep the path through
// the bronze doors clear and preserve the view across the river from the sill.
function readingChair(k:Hall,side:number) {
  const { m,g,box,drum,bar }=k;
  const chair=wallFace(2.43*side,2.855,side*.23),{slab}=k.frame(chair);
  slab(m.walnut,0,.216,.02,.758,.094,.704,.042);
  slab(m.hide,0,.309,.052,.76,.139,.721,.063);
  slab(m.hide,0,.409,.089,.698,.154,.692,.069);
  for(const u of sides) for(const v of sides) {
    const [x,,z]=chair(.276*u,0,.02+.248*v);
    drum(m.walnut,x,.109,z,.028,.208,.044,8);
    drum(m.bronze,x,.023,z,.034,.046,.033,8);
  }
  // Lofts of the bent upholstered shell taper into the arm rests. The end
  // caps are in the same radial planes as the first and last sections.
  const steps=20,a=2.023;
  const outline=(t:number):Plan=>{
    const drop=.277*Math.pow(Math.abs(t)/a,1.64);
    return [[.382,.245],[.421,.281],[.431,.396],[.461,.827-drop],
      [.448,.88-drop],[.423,.899-drop],[.367,.898-drop],
      [.328,.866-drop],[.316,.818-drop],[.286,.393],[.304,.274]];
  };
  const arc=(r:number,h:number,t:number)=>chair(Math.sin(t)*r,h,.039-Math.cos(t)*r);
  const bands=outline(0).map((_,j)=>count(steps+1).map(i=>{
    const t=a*(i*2/steps-1);
    return arc(...outline(t)[j],t);
  }));
  for(let j=0;j<bands.length;j++)ribbon(g,bands[j],bands[(j+1)%bands.length],m.hide);
  for(const s of sides){
    const edge=outline(s*a).map(([r,h])=>new THREE.Vector2(s*r,h));
    onFace(g,(x,y)=>arc(x*s,y,s*a),new THREE.ShapeGeometry(new THREE.Shape(edge)),m.hide);
  }
  for(const i of count(steps)) {
    const lip=(j:number)=>{
      const t=a*(j*2/steps-1);
      return arc(.431,outline(t)[5][1]-.002,t);
    };
    bar(m.walnut,lip(i),lip(i+1),.012);
  }
  for(const i of [-2,-1,0,1,2]) {
    const t=i*.449;
    const p=arc(.299,.702-.052*Math.abs(i),t);
    k.oval(m.walnut,...p,.018,.017,.018,0,6,4);
  }
  box(m.hide,...chair(0,.552,-.132),.51,.211,.149,.068,-side*.23,-.17);
}

function sideTable(k:Hall,side:number) {
  const {m,box,turn,ring,drum}=k;
  const x=side*1.593,z=2.871;
  turn(m.bronze,x,z,[[.191,.001],[.2,.024],[.181,.042],[.087,.067],[.048,.107],
    [.036,.146],[.036,.436],[.056,.481],[.149,.515]],16);
  drum(m.gold,x,.523,z,.277,.026,.277,24);
  drum(m.bianco,x,.553,z,.272,.041,.272,24);
  ring(m.bronze,x,.574,z,.255,.268,false,24);
  if(side===1) {
    box(m.wine,x,.589,z,.231,.028,.297,.007,.166);
    box(m.linen,x-.004,.602,z,.22,.015,.285,0,.166);
    box(m.wine,x,.613,z,.229,.009,.297,0,.166);
    box(m.gold,x,.619,z-.043,.118,.002,.012,0,.166);
    return;
  }
  drum(m.celadon,x,.583,z,.124,.019,.126,20);
  turn(m.bianco,x,z,[[.039,.59],[.052,.597],[.061,.632],[.068,.697],[.061,.697],
    [.056,.639],[.042,.604]],20);
  ring(m.gold,x,.698,z,.06,.069,false,20);
  ring(m.walnut,x,.686,z,0,.061,false,20);
  k.g.add(new THREE.TorusGeometry(.035,.006,5,12),m.celadon,[x-.078,.649,z]);
}

function porcelain(k:Hall,x:number,y:number,z:number) {
  const {m,g,turn,ring,bar}=k;
  turn(m.celadon,x,z,[[.067,y],[.077,y+.019],[.066,y+.026],[.108,y+.087],
    [.122,y+.143],[.113,y+.196],[.06,y+.237],[.038,y+.265],
    [.043,y+.307],[.052,y+.32],[.041,y+.322],[.03,y+.302]],20);
  ring(m.gold,x,y+.022,z,.063,.078,false,20);
  ring(m.ink,x,y+.294,z,0,.034,false,16);
  for(const i of count(5)){
    const a=i*2.382,y1=y+.548+.126*Math.sin(4.661*i);
    const u=x+Math.cos(a)*.137,v=z+Math.sin(a)*.171;
    const b=x+.032*Math.cos(a),c=z+.032*Math.sin(a);
    bar(m.jade,[x,y+.293,z],[b,y+.385,c],.007);
    bar(m.jade,[b,y+.385,c],[u,y1,v],.006);
    for(const s of sides) {
      const point:[number,number,number]=[(b+u)/2,(y1+y+.385)/2,(c+v)/2];
      const q=new THREE.SphereGeometry(1,7,4).scale(.025,.071,.008).translate(0,.063,0);
      g.add(q.rotateZ(.892*s).rotateY(a),m.jade,point);
    }
    for(const j of count(5)) {
      const p=new THREE.SphereGeometry(1,7,4).scale(.025,.043,.011).translate(0,.03,0);
      g.add(p.rotateZ(.492+.29*Math.cos(j)).rotateY(a+j*tau/5),m.blossom,[u,y1,v]);
    }
    k.oval(m.gold,u,y1+.029,v,.016,.02,.016,0,6,3);
  }
}

function monogram(k:Hall,font:Font) {
  const letters='AIA';
  if([...letters].some(letter=>!font.data.glyphs[letter])) throw Error('Missing Bund 17 lettering');
  const relief=new THREE.ShapeGeometry(font.generateShapes(letters,1),2);
  relief.computeBoundingBox();
  const size=relief.boundingBox!.getSize(new THREE.Vector3());
  relief.center().scale(.391/size.x,.146/size.y,1);
  onFace(k.g,wallFace(-3.179,centre,-Math.PI/2),relief.translate(0,.648,0),k.m.gold);
}

function visitorDesk(k:Hall,font:Font) {
  const {m,turn,light,drum}=k;
  const front=wallFace(-3.70,centre,-Math.PI/2),{slab}=k.frame(front);
  const bow=(u:number)=>.47-.136*(u/1.482)**2;
  const edge=(u:number,t:number)=>planPoint(front,u,bow(u)+t);
  function slabCourse(mat:Finish,lo:number,hi:number,project:number) {
    const d=1.482+project, steps=16;
    const outline:Plan=count(steps+1).map(i=>edge(d*(i*2/steps-1),project));
    outline.push(planPoint(front,d,-.285-project),planPoint(front,-d,-.285-project));
    k.g.extrude({points:outline},lo,hi-lo,mat);
  }
  slabCourse(m.nero,0,.109,-.064);
  slabCourse(m.gold,.105,.138,-.023);
  slabCourse(m.walnut,.137,.978,0);
  slabCourse(m.bronze,.976,1.007,.024);
  slabCourse(m.bianco,1.006,1.069,.054);
  for(const i of count(31)) {
    const u=(i-15)*.095;
    if(Math.abs(u)<.39)continue;
    slab(i%5===0?m.bronze:m.ink,u,.558,bow(u)+.003,.009,.792,.013);
  }
  slab(m.bronze,0,.635,.476,.828,.411,.037);
  slab(m.nero,0,.635,.495,.787,.371,.031);
  monogram(k,font);
  // Low graphite monitor, folded blotter, folio and pen at the desk.
  slab(m.ink,-.14,1.084,-.057,.277,.028,.141,.01);
  slab(m.ink,-.14,1.176,-.038,.056,.184,.031);
  slab(m.ink,-.14,1.346,-.041,.478,.281,.045,.014);
  slab(m.slate,-.14,1.348,-.065,.452,.25,.004);
  slab(m.iron,-.14,1.342,-.011,.154,.049,.018);
  slab(m.wine,.553,1.074,.174,.484,.011,.308);
  for(const s of sides) {
    slab(m.bianco,.552+s*.092,1.084,.166,.179,.014,.246,.005);
    for(const i of count(6)) slab(m.slate,.552+s*.092,1.092,.103+.022*i,.116,.001,.002);
  }
  k.bar(m.bronze,front(.791,1.085,.097),front(.792,1.085,.243),.01,true);
  const [x,,z]=front(1.128,0,.061);
  turn(m.bronze,x,z,[[.102,1.069],[.109,1.085],[.102,1.098],[.055,1.122],
    [.015,1.148],[.015,1.398],[.064,1.419]],14);
  turn(m.opal,x,z,[[.161,1.347],[.163,1.386],[.131,1.456],
    [.068,1.503],[.025,1.506]],20);
  drum(m.gold,x,1.345,z,.165,.021,.165,20);
  drum(m.bronze,x,1.507,z,.032,.029,.032,10);
  light(x,1.278,z,.148);
  porcelain(k,...front(-1.052,1.069,.056));
}

export function joinery(k:Hall,font:Font) {
  visitorDesk(k,font);
  for(const sign of sides) {
    readingChair(k,sign);
    sideTable(k,sign);
  }
}
