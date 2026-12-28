import { corners, front, sides, type Face, type Lot, type Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { fill, sheet } from './space-shanghai-west-art-centre-kit';
import type { MangoKit } from './space-shanghai-xuhui26-mango-box';
import { boxBearing, boxOrigin } from './space-shanghai-xuhui26-mango-box-plan';

// The podiums west of C share the original surveyed walls. Fit their
// storefronts to each actual edge rather than dropping three boxes over
// the angled lanes. Bay spacing and tenancies are not surveyed.
// https://www.archdaily.cn/cn/978620/shang-hai-mang-guo-yan-chang-bei-nuo
const wings = [1160634224, 1160634220, 863990741];
const c=Math.cos(boxBearing), s=Math.sin(boxBearing);
function local([x,z]:Point):Point {
  const u=x-boxOrigin[0], v=z-boxOrigin[1];
  return [u*c+v*s,v*c-u*s];
}

// These shops are viewed through glass. Trace the first room against
// its floor, ceiling, side and rear bounds, without an extra render target.
// Coordinates in metres are continuous across adjacent panes.
export function shopfront(panes: Members) {
  const m=panes.material, base=m.onBeforeCompile;
  m.onBeforeCompile=(shader,renderer)=>{
    base.call(m,shader,renderer);
    shader.vertexShader='varying vec2 shopUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nshopUV=uv;');
    shader.fragmentShader='varying vec2 shopUV;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 n=normal * mat3(viewMatrix);
      vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
      float facing=clamp(dot(n,eye),.005,1.);
      vec3 ray=vec3(dot(eye,vec3(-n.z,0.,n.x)),-eye.y,facing);
      const vec3 room=vec3(6.2,4.16,4.88);
      float bayId=floor(shopUV.x/room.x+.5);
      vec3 origin=vec3(shopUV.x+(0.5-bayId)*room.x,clamp(shopUV.y,0.,room.y),0.);
      vec3 toWall=mix(origin,room-origin,step(vec3(0.),ray)) / max(abs(ray),vec3(.0001));
      float travel=min(toWall.z,min(toWall.x,toWall.y));
      vec3 at=origin+ray*travel;
      bool sideWall=toWall.x<toWall.z;
      float u=sideWall?at.z:at.x;
      float seed=fract(bayId*.373+1.45);
      float aa=clamp(fwidth(u)+fwidth(at.y),.008,.18);
      vec3 wood=mix(vec3(.135,.079,.045),vec3(.265,.213,.158),seed);
      vec3 interior=wood*(sideWall?.53:.86);
      float lining=1.-smoothstep(0.,aa+.018,abs(mod(u,.735)-.368));
      float fringe=min(at.y,4.16-at.y);
      if(toWall.y<=min(toWall.x,toWall.z)) {
        vec2 lum=abs(mod(at.xz,vec2(1.55,1.22))-vec2(.775,.61));
        float light=1.-smoothstep(-aa,aa,max(lum.x-.317,lum.y-.047));
        float pool=exp(-.42*dot(at.xz-vec2(3.1,3.4),at.xz-vec2(3.1,3.4)));
        interior=ray.y>0.?vec3(.057,.048,.041)+light*vec3(1.82,1.35,.79):
          vec3(.28,.235,.196)*(.63-.47*at.z/room.z+.37*pool);
      } else {
        float h=at.y;
        float dx=abs(u-3.1);
        vec3 gold=vec3(.848,.545,.285);
        interior*=.86-.23*lining;
        interior+=gold*exp(-6.*abs(h-3.77))*.78;
        if(!sideWall && abs(bayId)<.5) {
          // Broad reception wall, two shadow gaps and a backlit stone slab.
          float frame=max(dx-1.81,abs(h-1.93)-1.27);
          interior+=gold*.26*exp(-9.*abs(frame));
          float depthGlow=exp(-.31*dx*dx);
          float grain=.058*sin(7.*u+h*2.4+1.32*sin(3.5*h+u*3.1));
          interior=mix(interior,vec3(.302,.279,.238)*(.95+grain+.62*depthGlow),
              1.-smoothstep(-aa,aa,frame));
        } else if(!sideWall && seed>.45) {
          // Discrete shelves with alternating filled and empty recesses.
          float slot=abs(mod(u,1.55)-.775);
          float edge=max(slot-.66,abs(h-1.77)-1.46);
          float row=mod(h-.33,.713);
          float tag=fract(floor(u/.364)*.715+floor((h-.33)/.713)*.237+seed);
          vec3 trim=.21*wood+gold*exp(-11.*(.713-row))*.37;
          float item=max(abs(mod(u,.364)-.182)-.109,row-(.132+.301*tag));
          trim=mix(trim,mix(vec3(.08,.12,.115),vec3(.38,.235,.117),tag),
            (1.-smoothstep(-aa,aa,item))*step(.24,tag));
          interior=mix(interior,trim,1.-smoothstep(-aa,aa,edge));
        } else if(!sideWall) {
          // Staggered gallery panels and pools of warm downlight.
          float spot=abs(mod(u,2.066)-1.033);
          float poster=max(spot-.58,abs(h-1.81)-.833);
          vec3 ink=mix(vec3(.091,.198,.207),vec3(.593,.198,.091),step(.5,fract(floor(u/2.066)*.37+seed)));
          interior=mix(interior,ink*(.7+.41*smoothstep(.4,2.3,h+spot)),1.-smoothstep(-aa,aa,poster));
          interior+=gold*.18*exp(-spot*spot*(1.4+h))*(.43+h*.18);
        }
        interior*=.52+.48*smoothstep(0.,.341,fringe);
      }
      // A counter or display case in front of the rear wall moves at a
      // different rate during a walk past the window.
      float shelfZ=abs(bayId)<.5?2.69:1.84+seed;
      vec2 counter=origin.xy+ray.xy*(shelfZ/facing);
      float edge=max(abs(counter.x-3.1)-1.64,counter.y-(.912+.18*seed));
      float border=clamp(fwidth(edge),.005,.17);
      float panel=(1.-smoothstep(-border,border,edge))*step(shelfZ,at.z);
      vec3 plinth=mix(wood*.47,vec3(.43,.339,.247),step(.83+.18*seed,counter.y));
      interior=mix(interior,plinth+vec3(.26,.169,.083)*exp(-12.*abs(.113-counter.y)),panel);
      totalEmissiveRadiance+=interior*(.51+.37*cityNight)*(.69+.31*seed)*smoothstep(.04,.73,facing);
      `);
  };
  m.customProgramCacheKey=()=> 'mangoo-retail-interior-v1';
  return panes;
}

function entrance(m:MangoKit,f:Face,u:number) {
  fill(m.edge,u-1.51,u+1.51,2.91,3.17,.037,.103,f);
  for(const offset of [-1.427,0,1.427])
    fill(m.edge,u+offset-.034,u+offset+.034,.02,2.93,.04,.101,f);
  for(const sign of [-1,1]) {
    const x=u+sign*.201;
    m.steel.strut(f(x,.783,.133),f(x,1.637,.133),.037,7);
    for(const y of [.81,1.61]) m.steel.strut(f(x,y,.041),f(x,y,.133),.033,7);
    fill(m.steel,u+sign*.714-.655,u+sign*.714+.655,.023,.15,.04,.071,f);
  }
  fill(m.back,u-2.94,u+2.94,3.34,3.497,.04,1.87,f);
  fill(m.steel,u-2.96,u+2.96,3.482,3.527,1.842,1.89,f);
  fill(m.amber,u-2.71,u+2.71,3.321,3.34,1.67,1.704,f);
  for(const offset of [-2.47,2.47])
    m.edge.strut(f(u+offset,4.58,.098),f(u+offset,3.48,1.676),.054,6);
}

function row(m:MangoKit,f:Face,len:number,wing:number) {
  const l=-len/2, r=len/2;
  const bays=2*Math.max(2,Math.round(len/3.06)), pitch=len/bays;
  fill(m.edge,l,r,-.077,.095,-.046,.098,f);
  fill(m.back,l,r,4.026,4.9,-.065,.221,f);
  fill(m.steel,l,r,4.142,4.54,.205,.266,f);
  fill(m.edge,l,r,11.707,12.235,-.064,.273,f);
  fill(m.steel,l,r,12.21,12.268,-.17,.296,f);
  for(let j=0;j<bays;j++) {
    const a=l+j*pitch, b=a+pitch;
    m.shop.quad(f(b,.091,.037),f(b,4.064,.037),f(a,4.064,.037),f(a,.091,.037),b,.091,a,4.064);
    if(Math.abs(a)>pitch*1.41) {
      fill(m.back,a-.032,a+.032,.079,4.027,.03,.109,f);
      if ((j+wing)%5===1) fill(m.steel,a-.111,a+.111,.04,4.139,.109,.15,f);
    }
    const lit=(Math.floor(j/2)+wing*3)%7;
    sheet(m.glass[lit===1 ? 3 : lit===3 ? 2 : 0],f,a,b,4.89,11.73,.038);
    fill(m.back,a,b,8.06,8.255,.034,.103,f);
    const depth=wing===1?.193:.45;
    fill(m.steel,a-.063,a+.064,4.68,12.286,-.017,depth,f);
    fill(m.edge,a-.085,a+.087,4.69,12.281,depth,depth+.048,f);
    if ((j+wing)%4===2) fill(m.amber,a+.174,b-.184,4.003,4.03,.154,.182,f);
  }
  fill(m.steel,r-.063,r+.066,4.7,12.268,-.02,.259,f);
  entrance(m,f,0);
}

export function courtShops(m:MangoKit,lots:Lot) {
  for (const [i,id] of wings.entries()) {
    const plot=lots.get('way/'+id);
    if (!plot || plot.height!==12 || (plot.minHeight??0)!==0) continue;
    const ring=corners(plot.points.slice(0,-1).map(local));
    if (ring.length!==4 || ring.some(([x,z])=>x> -31 || x< -149 || Math.abs(z)>16.5)) continue;
    sides(ring,(a,b,_index,length)=>row(m,front(a,b),length,i));
  }
}
