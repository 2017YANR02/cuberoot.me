import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Reception } from './space-shanghai-banks31-jiangnan-jumen-kit';
import { palace, porticoArc, porticoRadius, romanAxis, sillHeight, sillRadius, sillSpan } from './space-shanghai-banks31-jiangnan-jumen-plan';
import { curvedSign, signs } from './space-shanghai-banks31-jiangnan-kit';

// The freestanding portico has four complete shafts. The pairs of
// engaged columns have capitals and plinths broken by the wall.
// https://16102703.s21i.faiusr.com/2/ABUIABACGAAgn-K8kAYo7Ovn8gIwwB448BY.jpg
export function column(k:Reception,f:Face,x:number,d:number,y:number,h:number,r:number,full=false) {
  const {box,stone,ivory,light}=k;
  const at=(v:number)=>f(x,v,d);
  const width=2.78*r,plinth=y+1.871*r;
  const high=h-2.518*r;
  box(ivory,x,y+.183*r,d,width,.366*r,width,f);
  box(stone,x,y+.963*r,d,width*.886,1.333*r,width*.886,f);
  box(ivory,x,y+1.671*r,d,width,.397*r,width,f);
  for(const s of signs) {
    box(ivory,x+s*.911*r,y+.997*r,d+1.257*r,.148*r,1.041*r,.111*r,f);
    box(ivory,x,y+(.998+s*.476)*r,d+1.259*r,1.858*r,.12*r,.118*r,f);
  }
  const n=full?14:9;
  ivory.strut(at(plinth),at(plinth+.416*r),2.342*r,n);
  ivory.strut(at(plinth+.401*r),at(high+.054),2*r,n);
  ivory.strut(at(high),at(high+.286*r),2.236*r,n);
  stone.strut(at(high+.272*r),at(h-.432*r),2.041*r,n);
  // Tapered leaves and an overhanging abacus define each capital even
  // when the more delicate inner folds disappear against the sky.
  const count=full?12:8;
  for(let j=0;j<count;j++) {
    function petal(i:number,v:number,t:number):Vec3 {
      const a=i*2*Math.PI/count;
      return f(x+t*r*Math.sin(a),high+v*r,d+t*r*Math.cos(a));
    }
    const a=petal(j,.251,1.034),b=petal(j-.491,1.268,1.143);
    const c=petal(j,1.972,1.472),e=petal(j+.491,1.268,1.143);
    const mid=petal(j,1.382,1.343);
    ivory.triangle(mid,a,e);
    ivory.triangle(mid,e,c);
    ivory.triangle(mid,c,b);
    ivory.triangle(mid,b,a);
  }
  box(ivory,x,h-.283*r,d,3.017*r,.582*r,3.017*r,f);
  if(full) {
    box(light,x,y+1.981*r,d+1.129*r,.798*r,.065,r*.239,f);
    box(light,x,h-.645*r,d+1.163*r,.676*r,.071,r*.317,f);
  }
}

export const fascia=14.621;
function inscription(k:Reception,font:Font) {
  const r=porticoRadius+.56;
  const place:Face=(x,y,v=0)=>romanAxis((r+v)*Math.sin(x/r),fascia+.993+y,(r+v)*Math.cos(x/r));
  for(const s of signs)curvedSign(k.dark,place,font,s<0?'拉':'伊',s*.802,0,.846,.899);
  // The city subset has no 阿 or 甸. Place their strokes individually
  // along the same circular fascia as the middle two characters.
  function brush(c:number,...lines:number[][]) {
    for(const line of lines) {
      const points:Vec3[]=[];
      for(let i=0;i<line.length;i+=2)points.push(place(c+.091*line[i],.091*line[i+1],.021));
      k.dark.chain(points,.074);
    }
  }
  brush(-2.407,[-4,-5,-4,4,-1.62,4,-2.931,.869,-1.84,-.45,-1.696,-1.9,-2.31,-2.43,-3.497,-2.43],
    [-1.116,3.86,5,3.86],[3.656,3.86,3.656,-4.358,1.928,-4.101],[-.696,-2.357,-.696,1.42,1.441,1.42,1.441,-2.25],[-.69,-1.723,1.44,-1.723]);
  brush(2.407,[-1.751,4.86,-3.021,2.456,-4.848,.61],[-2.413,3.067,4.384,3.067,4.037,-3.422,3.682,-4.237,1.901,-4.237],
    [-2.556,-3.676,-2.556,1.319,1.962,1.319,1.962,-3.37],[-.347,1.298,-.347,-2.965],[-2.556,-.849,1.962,-.849],[-2.549,-2.967,1.962,-2.967]);
}

export function portico(k:Reception,font:Font) {
  const {box,ivory,stone,dark,light,door,gold,arched}=k;
  const f=romanAxis;
  const center=palace.z, radius=porticoRadius;
  for(const a of porticoArc) {
    const g=localFace(palace.l-radius*Math.cos(a),center+radius*Math.sin(a),Math.PI/2-a);
    column(k,g,0,0,sillHeight,fascia,.581,true);
  }
  const point=(a:number,r:number,v:number)=>f(r*Math.sin(a),v,r*Math.cos(a));
  // Turn the stepped cornice around a half drum, including a solid
  // soffit and an independent row of turned balusters at the parapet.
  const n=sillSpan;
  for(let i=0;i<n;i++) {
    const a=Math.PI*(i/n-.5),b=a+Math.PI/n;
    const p=(r:number,v:number)=>point(a,r,v),q=(r:number,v:number)=>point(b,r,v);
    const lower=sillRadius;
    ivory.triangle(f(0,sillHeight,-.004),p(lower,sillHeight),q(lower,sillHeight));
    stone.quad(p(lower,-.412),q(lower,-.412),q(lower,sillHeight),p(lower,sillHeight));
    const inner=radius+.414,top=fascia+2.519;
    ivory.triangle(f(0,fascia,-.013),q(inner,fascia),p(inner,fascia));
    stone.triangle(f(0,top,-.013),p(inner,top),q(inner,top));
    let r=inner,v=fascia;
    for(const [dr,h] of [[.611,.155],[.633,.371],[.451,.439],[.447,1.714],
      [.634,1.761],[.642,1.981],[.924,2.024],[.917,2.273],[.416,2.49],[.414,2.519]]) {
      const u=radius+dr,y=fascia+h;
      ivory.quad(p(r,v),q(r,v),q(u,y),p(u,y));
      r=u;v=y;
    }
    light.quad(p(radius+.656,fascia+1.775),q(radius+.656,fascia+1.775),
      q(radius+.656,fascia+1.856),p(radius+.656,fascia+1.856));
    const mid=(a+b)/2;
    const arc=localFace(palace.l-r*Math.cos(mid),center+r*Math.sin(mid),Math.PI/2-mid);
    box(ivory,0,fascia+1.937,.309,.266,.226,.396,arc);
    box(stone,0,top+.323,-.075,i%10===0?.597:.148,.736,.258,arc);
    box(ivory,0,top+.729,-.07,.63,.168,.424,arc);
  }
  // A carved centre panel and a glazed pair of bronze doors are visible
  // through the two front shafts from the road.
  door(f,0,.079,3.229,3.897);
  box(ivory,0,5.232,.147,5.019,1.812,.347,f);
  for(const s of signs) {
    box(stone,s*2.282,3.103,.226,.396,5.863,.498,f);
    box(ivory,s*2.288,5.904,.291,.819,.383,.682,f);
    gold.strut(f(s*.272,4.784,.343),f(s*.907,5.543,.386),.122);
  }
  arched(f,stone,0,6.134,5.296,2.791,.166);
  for(const y of [6.106,6.422])box(ivory,0,y,.226,5.659,.147,.529,f);
  dark.strut(f(0,9.226,3.38),f(0,fascia+.028,3.38),.071,6);
  inscription(k,font);
  for(let j=-4;j<=4;j++) {
    const a=.286*j,b=.286*(j+1);
    const end=(u:number)=>f(.67*Math.sin(u),5.181+.79*Math.cos(u),.463);
    ivory.triangle(f(0,4.887,.453),end(b),end(a));
    gold.strut(f(0,4.874,.466),end(a),.041);
  }
  const lamp=localFace(palace.l-3.38,center,0);
  for(const [y,r,h] of [[8.051,.189,.232],[8.287,.389,.196],[9.258,.46,.235],[9.479,.216,.251]])
    dark.strut(lamp(0,y-h/2),lamp(0,y+h/2),r*2,8);
  light.strut(lamp(0,8.369),lamp(0,9.188),.663,8);
  for(const s of signs)for(const t of signs)
    dark.strut(lamp(.24*s,8.331,.24*t),lamp(.24*s,9.171,.24*t),.062);
}
