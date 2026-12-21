import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry } from './space-shanghai-geometry';
import { front, length, lettering, onFace, panel, wordmark, type Face, type Plan } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';

type SignKit=Record<'steel'|'shadow'|'lamps'|'ink'|'red',THREE.Material>;

// Use tangent planes to the individual facets, not a board passing through
// the glass. The west and east banks of the river see different signs.
export function ifcSigns(g:CityGeometry,font:Font,north:boolean,ring:Plan,kit:SignKit) {
  const {steel,shadow,lamps,ink,red}=kit;
  const signs=north ? [[6,248.04,19.22],[2,245.58,18.82]]:[[5,233.74,23.07],[1,230.99,17.192]];
  for(const [i,y,desired] of signs){
    const a=ring[i],b=ring[(i+1)%ring.length],face=front(b,a);
    const w=Math.min(length(a,b)-.414,desired),h=north?4.748:4.86;
    for(const u of [-.443,-.233,0,.233,.443]){
      panel(g,face,[.187,h+.647,.424],[w*u,y,.413],steel);
    }
    panel(g,face,[w+.204,h+.216,.396],[0,y,.754],shadow);
    panel(g,face,[w,h,.217],[0,y,.952],lamps);
    if(north){
      const u=-w*.379;
      const step=h*.725;
      panel(g,face,[step,step,.085],[u,y,1.085],red);
      const curve=new THREE.Shape();
      curve.moveTo(.89,.267);
      curve.bezierCurveTo(.34,.631,.441,.898,.674,1.);
      curve.lineTo(.263,1.);
      curve.bezierCurveTo(-.144,.727,.177,.483,.447,.343);
      curve.bezierCurveTo(.758,.157,.594,.058,.456,0.);
      curve.lineTo(.751,0.);
      curve.bezierCurveTo(.864,.044,.925,.182,.89,.267);
      const icon=new THREE.ExtrudeGeometry(curve,{depth:.062,bevelEnabled:false,curveSegments:6});
      icon.translate(-.5,-.5,0).scale(step*.962,step*.951,1).translate(u,y,1.133);
      onFace(g,face,icon,lamps);
      for(const [index,s] of [[1,-1],[2,1]]){
        wordmark(g,face,font,labels.shkpIcon[index],[u+s*step*.315,y+s*step*.308,1.144],.54,.666,lamps);
      }
      lettering(g,face,font,labels.shkp,[w*.109,y,1.162],w*.746,2.72,ink,.154);
    } else {
      const h0=h*.741,at=w*.32;
      bankSymbol(g,face,at,y,1.119,h0,red);
      bankName(g,face,-w*.154,y,w*.586,h0*.887,ink);
    }
  }
}

function bankSymbol(g:CityGeometry,face:Face,u:number,y:number,d:number,h:number,m:THREE.Material) {
  // Four red fields around the two white triangles in the hexagonal mark.
  for(const s of [-1,1])for(const side of [true,false]){
    const shape=new THREE.Shape();
    if(side){shape.moveTo(s,-.001);shape.lineTo(s*.5,-.5);shape.lineTo(s*.5,.5);}
    else {shape.moveTo(0,0);shape.lineTo(-.5,s*.5);shape.lineTo(.5,s*.5);}
    shape.closePath();
    const f=new THREE.ExtrudeGeometry(shape,{depth:.094,bevelEnabled:false});
    onFace(g,face,f.scale(h,h,1).translate(u,y,d),m);
  }
}

function bankName(g:CityGeometry,face:Face,u:number,y:number,w:number,h:number,m:THREE.Material) {
  // Serif capitals on the historical illuminated panel. Keep the counters
  // open so that they pick up the same light as the rest of the panel.
  const symbol=(i:number,shape:THREE.Shape)=>{
    const geo=new THREE.ExtrudeGeometry(shape,{depth:.114,bevelEnabled:false,curveSegments:7});
    onFace(g,face,geo.scale(w*.238,h,1).translate(u+w*(i-2)*.25,y-h/2,1.13),m);
  };
  const H=new THREE.Shape();
  H.moveTo(0,0);
  for(const [x,y] of [[.417,0],[.417,.044],[.29,.059],[.29,.479],[.709,.479],[.709,.06],[.59,.04],[.59,0],
    [1,0],[1,.04],[.888,.06],[.888,.94],[1,.964],[1,1],[.58,1],[.58,.964],[.709,.94],[.709,.549],
    [.29,.549],[.29,.94],[.414,.964],[.414,1],[0,1],[0,.964],[.112,.94],[.112,.059],[0,.04]])H.lineTo(x,y);
  H.closePath();
  symbol(0,H);
  const S=new THREE.Shape();
  S.moveTo(.121,.328);S.lineTo(.168,.328);
  S.bezierCurveTo(.283,-.135,.968,.063,.656,.335);
  S.bezierCurveTo(.5,.486,.089,.538,.126,.778);
  S.bezierCurveTo(.172,1.098,.565,.988,.752,.941);
  S.lineTo(.814,.991);S.lineTo(.822,.693);S.lineTo(.788,.693);
  S.bezierCurveTo(.664,1.018,.191,1.007,.306,.789);
  S.bezierCurveTo(.396,.627,.934,.549,.899,.26);
  S.bezierCurveTo(.866,-.007,.55,-.051,.232,.039);
  S.lineTo(.141,.001);S.closePath();symbol(1,S);
  const B=new THREE.Shape();
  B.moveTo(.027,0);B.lineTo(.54,0);
  B.bezierCurveTo(1.047,-.015,1.087,.428,.705,.505);
  B.bezierCurveTo(1.023,.645,.953,1,.52,1);
  B.lineTo(.023,1);B.lineTo(.023,.966);B.lineTo(.153,.934);B.lineTo(.153,.066);B.lineTo(.027,.033);B.closePath();
  for(const [v,h] of [[.063,.406],[.54,.398]]){
    const loop=new THREE.Path();
    loop.moveTo(.338,v);loop.lineTo(.338,v+h);loop.bezierCurveTo(.861,v+h+.058,.851,v-.056,.338,v);
    B.holes.push(loop);
  }
  symbol(2,B);
  const C=new THREE.Shape();
  C.moveTo(.901,.663);C.lineTo(.865,.663);C.bezierCurveTo(.743,1.078,.214,1.01,.214,.481);
  C.bezierCurveTo(.214,-.011,.651,-.041,.871,.186);C.lineTo(.922,.134);
  C.bezierCurveTo(.55,-.157,.011,.025,.011,.49);
  C.bezierCurveTo(.011,.946,.465,1.112,.802,.944);
  C.lineTo(.881,.999);C.closePath();symbol(3,C);
}

// The lower-case mall mark sits on the glass, and on the short obelisk
// beside the descending stair. Its long f and the two tails share an axis.
export function mallMark(g:CityGeometry,face:Face,font:Font,y:number,d:number,h:number,
  type:THREE.Material,accent:THREE.Material) {
  const mark:Face=(x,v,z=0)=>face((x-2.45)*h,y+(v-.42)*h,d+z);
  const faceOf=(shape:THREE.Shape,m:THREE.Material,depth=0)=>{
    const geo=new THREE.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:false,curveSegments:10});
    onFace(g,mark,geo.translate(0,0,depth),m);
  };
  const letter=new THREE.Shape();
  letter.moveTo(.351,-.265);
  letter.bezierCurveTo(.724,-.031,.461,.902,1.387,1.219);
  letter.bezierCurveTo(1.591,1.293,1.727,1.156,1.582,1.036);
  letter.bezierCurveTo(1.051,1.27,1.049,.429,.754,.025);
  letter.bezierCurveTo(.596,-.214,.452,-.274,.351,-.265);
  faceOf(letter,type);
  const i=new THREE.Shape();
  i.moveTo(.316,.592);i.lineTo(.482,.592);i.lineTo(.262,0);i.lineTo(.08,0);i.closePath();
  faceOf(i,type);
  const point=new THREE.Shape();
  point.absellipse(.467,.784,.102,.081,0,2*Math.PI,false,.57);
  faceOf(point,type);
  const c=new THREE.Shape();
  c.moveTo(1.857,.613);
  c.bezierCurveTo(1.691,.926,1.067,.53,1.055,.173);
  c.bezierCurveTo(1.042,-.076,1.519,-.13,1.808,.233);
  c.bezierCurveTo(1.417,-.043,1.145,.08,1.468,.472);
  c.bezierCurveTo(1.643,.668,1.771,.654,1.857,.613);
  faceOf(c,type);
  const comet=new THREE.Shape();
  comet.moveTo(-.32,.224);
  comet.bezierCurveTo(.16,.542,1.176,.896,2.269,.776);
  comet.bezierCurveTo(1.593,.774,.439,.579,-.32,.224);
  faceOf(comet,accent,.096);
  wordmark(g,face,font,labels.ifcMall,[.954*h,y-.087*h,d],2.615*h,.576*h,type,{depth:.092,weight:.003});
}
