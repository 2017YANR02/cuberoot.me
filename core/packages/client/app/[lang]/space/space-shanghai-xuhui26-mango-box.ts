import { ExtrudeGeometry, IcosahedronGeometry, Shape } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, onFace, wordmark, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { plantMaterial, tree } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import { fill, sheet } from './space-shanghai-west-art-centre-kit';
import { courtShops, shopfront } from './space-shanghai-xuhui26-mango-court';
import { beds, boxBearing, boxHalf as h, boxOrigin, northCore, southCore, type BoxPlan } from './space-shanghai-xuhui26-mango-box-plan';
import type { Vec3 } from './space-state';
import type { Finish } from './space-xuhui-finishes';

// Benoy, Media Centre C. Zhang Qianxi's east elevation and west oblique,
// ground floor and public gallery plans. The core spacing, individual corner
// cuts and curtain-wall sections are fits to those views, in metres.
// https://www.gooood.cn/shanghai-mangoohub-china-by-benoy.htm
const lift = 13, roof = 40, rows = 18, rise = (roof-lift)/rows;
const pi = Math.PI;
const facades = [localFace(h,0,-pi/2), localFace(0,-h,pi), localFace(-h,0,pi/2), localFace(0,h,0)];
// Southeast, northeast, northwest, southwest. The west facet climbs much
// higher. The horizontal shelves terminate individually along the cut.
const cuts = [[5.43,4], [6.14,2], [3.46,3], [8.31,11]];
const trim = (i:number,row:number) => cuts[i][0] * Math.max(0, 1-row/cuts[i][1]);
const lo = (i:number,row:number) => -h + trim(i,row);
const hi = (i:number,row:number) => h - trim((i+1)%4,row);

// Embossed stainless steel underneath the suspended gallery. The pattern
// is stable in building space and fades out below its projected pixel pitch.
function hammeredPlate(plate: Members) {
  const m=plate.material, light=m.onBeforeCompile;
  m.onBeforeCompile=(shader,renderer)=>{
    light.call(m,shader,renderer);
    shader.vertexShader = 'varying vec3 platePos;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nplatePos=position;');
    shader.fragmentShader = 'varying vec3 platePos;\n' + shader.fragmentShader.replace(
      '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec2 p = mat2(1.,.23,-.32,.96) * (platePos.xz+vec2(.63,-.27)*platePos.y);
      vec2 jitter=sin(6.2*p.yx+1.35*sin(3.6*p.xy));
      vec2 d=cos(18.4*p+2.7*jitter)+.42*sin(24.5*p.yx+1.6*jitter.yx);
      float keep=1.-smoothstep(.038,.21,length(fwidth(p)));
      vec3 ripple=mat3(viewMatrix)*vec3(d.x,.35*jitter.y,d.y);
      normal=normalize(normal+.118*ripple*keep);
      `);
  };
  m.customProgramCacheKey=()=> 'mangoo-ripple-plate-v1';
  return plate;
}

function kit(lots:Lot, factory:MaterialFactory, name:string) {
  const site = block('Mangoo Hub Media Centre C ' + name, boxOrigin, lots, factory);
  const batches:Members[] = [];
  function metal(role:string, color:number, spec:number, rough:number, emit:number, finish?:Finish) {
    const m = site.finish(role,color,spec,rough,emit);
    if (finish) m.userData.spaceShaderKey = 'xuhui-' + finish + '-v1';
    const batch = new Members(site.g,m);
    batches.push(batch);
    return batch;
  }
  const glass = [
    metal('vision panels',0x406388,.46,.178,.044,'glazing'),
    metal('silk backed panels',0x365470,.42,.21,.025,'glazing'),
    metal('cool bays',0x769aa8,.377,.18,.462,'glazing'),
    metal('lit bays',0xa59579,.38,.2,.724,'glazing'),
  ];
  return {
    glass, g:site.g,
    back:metal('reglets',0x1f2e39,.38,.34,.03),
    wedge:hammeredPlate(metal('embossed corner plates',0xc3cdd0,.41,.235,.185)),
    lining:metal('recessed lobbies',0x263a44,.37,.26,.099,'glazing'),
    edge:metal('anodised noses',0x596d7a,.59,.27,.07,'aluminium'),
    steel:metal('champagne frames',0xb7bdbc,.51,.34,.084,'steel'),
    wall:metal('core enamel',0xe2e5e2,.21,.42,.132,'enamel'),
    white:metal('channel letters',0xf2f7ff,.23,.25,1.31),
    amber:metal('entry lights',0xffd09c,.19,.25,2.12),
    stone:metal('granite setts',0xa8a29a,.047,.68,.063,'pavers'),
    shop:shopfront(metal('shopfront glass',0x1f3239,.31,.173,.029)),
    leaves:plantMaterial(site.finish('plane foliage',0xffefd2,.018,.805,.012)),
    bark:metal('tree bark',0x624830,.024,.78,.046,'bark'),
    greens:[metal('boxwood',0x75902a,.021,.87,.059,'shrub'),metal('new growth',0x8ca843,.016,.83,.064,'shrub')],
    finish() {
      for (const b of batches) b.flush();
      const group = site.group();
      group.rotation.y = -boxBearing;
      return group;
    },
  };
}
type Kit = ReturnType<typeof kit>;
export type MangoKit = Kit;

// Clip in (u,height) space. Keeping the true intersection in a partly cut
// panel avoids leftover slivers of blue across the mirrored corner triangle.
function glazing(m:Kit, i:number) {
  const f = facades[i], next = facades[(i+1)%4];
  const bays = 11, pitch = 2*h/bays;
  for (let row=0;row<rows;row++) {
    const y = lift+row*rise;
    const L=lo(i,row), R=hi(i,row), A=lo(i,row+1), B=hi(i,row+1);
    for (let j=0;j<bays;j++) {
      const l=-h+j*pitch, r=l+pitch;
      if (A>=r || B<=l) continue;
      const edges: Vec3[]=[];
      if (L<r && R>l) edges.push(f(Math.max(L,l),y), f(Math.min(R,r),y));
      if (B>R && R<r && r<B) edges.push(f(r,y+rise*(r-R)/(B-R)));
      if (B>R && R<l && l<B) edges.splice(0,0,f(l,y+rise*(l-R)/(B-R)));
      edges.push(f(Math.min(B,r),y+rise), f(Math.max(A,l),y+rise));
      if (L>A && A<l && l<L) edges.push(f(l,y+rise*(L-l)/(L-A)));
      if (L>A && A<r && r<L) edges.splice(0,0,f(r,y+rise*(L-r)/(L-A)));
      const suite = Math.floor((j+row%2)*.47);
      const room = Math.abs(Math.sin(29.2*i+suite*7.22+Math.floor(row/3)*19.27));
      const index = row%3===2 ? 1 : room>.927 ? 3 : room>.8 ? 2 : 0;
      for (let k=2; k<edges.length; k++) {
        const tri = [edges[0],edges[k-1],edges[k]];
        const uv = tri.map(([x,v,z]) => [(i%2 ? x : z),v]);
        m.glass[index].triangle(tri[0],tri[1],tri[2],uv[0][0],uv[0][1],uv[1][0],uv[1][1],uv[2][0],uv[2][1]);
      }
    }
    // Each shelf has an actual underside. The edge and the slit beneath it
    // remain visible in profile, both from the road and from the skywalk.
    fill(m.back,A,B,y+rise-.139,y+rise,-.1,.33,f);
    if (L>A) {
      const a=f(L,y), b=facades[(i+3)%4](hi((i+3)%4,row),y);
      const c=f(A,y+rise), d=facades[(i+3)%4](hi((i+3)%4,row+1),y+rise);
      if (A>-h) m.wedge.quad(b,a,c,d,0,y,L+h,y+rise);
      else m.wedge.triangle(b,a,c,0,y,L+h,y,L+h,y+rise);
    }
  }
  // Clipped octagon, seen from both below and above.
  const a=f(lo(i,0),lift), b=f(hi(i,0),lift), c=next(lo((i+1)%4,0),lift);
  m.wedge.triangle([0,lift,0],b,a,0,0,b[0],b[2],a[0],a[2]);
  m.wedge.triangle([0,lift,0],c,b,0,0,c[0],c[2],b[0],b[2]);
}

function ribs(m:Kit,i:number) {
  const f=facades[i];
  for (let j=1;j<11;j++) {
    const u=-h+2*h*j/11;
    const [a,r]=cuts[u<0?i:(i+1)%4];
    const bottom=lift+rise*r*Math.max(0,1-(h-Math.abs(u))/a);
    fill(m.back,u-.028,u+.028,bottom+.016,roof-.05,-.027,.05,f);
  }
  for (let row=1;row<=rows;row++) {
    const y=lift+row*rise;
    const l=lo(i,row)+.008, r=hi(i,row)-.008;
    fill(m.edge,l,r,y-.109,y+.003,.307,.411,f);
    fill(m.steel,l,r,y-.042,y-.006,.41,.432,f);
    if (row%3===0 && row<rows) fill(m.back,l+.05,r-.05,y+.016,y+.226,0,.031,f);
  }
  const [width,count]=cuts[i], previous=facades[(i+3)%4];
  const tip=f(-h,lift+rise*count);
  const bottom = f(-h+width,lift), opposite=previous(h-width,lift);
  m.edge.chain([bottom,tip,opposite,bottom],.077);
  for (let j=1;j<count;j++) {
    m.edge.strut(f(lo(i,j),lift+rise*j),previous(hi((i+3)%4,j),lift+rise*j),.025);
  }
  if (count<rows) m.edge.strut(tip,f(-h,roof),.148);
}

// Two folded white channels around the centre diamond, on a dark return.
function emblem(m:Kit,f:Face,u:number,y:number,w:number,d:number) {
  // A folded channel has a fixed return depth even at the tall end of C.
  // Extrude along the facade normal so no black stroke can pierce its face.
  const right:Point[]=[[0,.234],[.18,.364],[.405,.193],[.405,-.185],[.284,-.28],
    [.284,.135],[.237,.171],[.237,-.121],[.126,-.203],[.126,.139],[0,.047]];
  const outline:Point[]=[...right,...right.slice(1,-1).reverse().map(([x,h]):Point=>[-x,h])];
  const diamond:Point[]=[[0,-.033],[.092,-.109],[0,-.185],[-.092,-.109]];
  for (const shape of [outline,diamond]) {
    for (const [batch,scale,front,depth] of [[m.back,1.046,0,.142],[m.white,1,.141,.063]] as const) {
      const profile=new Shape();
      shape.forEach(([x,h],i)=>{
        if(i===0) profile.moveTo(x*w*scale,h*w*scale);
        else profile.lineTo(x*w*scale,h*w*scale);
      });
      profile.closePath();
      const geometry=new ExtrudeGeometry(profile,{depth,bevelEnabled:false});
      onFace(m.g,f,geometry.translate(u,y,d+front),batch.material);
    }
  }
}

function lobby(m:Kit,[l,n,r,s]:BoxPlan) {
  fill(m.lining,l,r,-.37,lift-.01,n,s);
  const sides:[Face,number][]=[
    [localFace(r,s,-pi/2),s-n], [localFace(r,n,pi),r-l],
    [localFace(l,n,pi/2),s-n], [localFace(l,s,0),r-l],
  ];
  for (const [i,[f,w]] of sides.entries()) {
    const count=Math.round(w/1.56), pitch=w/count;
    for (let j=0;j<count;j++) {
      const u=j*pitch;
      fill(m.steel,u-.026,u+.026,-.15,lift-.01,-.01,.074,f);
      if (i===0 || i===2) {
        for(let k=0;k<4;k++) {
          sheet(m.wall,f,u+.025,u+pitch-.025,3.27*k+.01,3.27*k+3.242,.044);
        }
      } else if(j%5===1 || j%5===2) {
        sheet(m.glass[2],f,u+.012,u+pitch-.012,2.86,5.13,.011);
      }
    }
    for (const y of [.14,2.82,5.21,8.69,11.22]) fill(m.edge,0,w,y-.035,y+.035,.035,.096,f);
  }
}

function entry(m:Kit, font:Font) {
  const f=localFace(8.99,0,-pi/2);
  // Elevated public link between the two concrete cores. The clear space
  // under the deck stays open all the way from the avenue to the court.
  fill(m.edge,-5.17,5.95,5.09,5.35,-18.36,.41,f);
  fill(m.lining,-5.03,5.82,5.35,6.52,-.07,.038,f);
  for(let i=0;i<=8;i++) {
    const u = -4.96+i*1.338;
    fill(m.steel,u-.025,u+.025,5.31,6.55,.025,.099,f);
  }
  fill(m.steel,-5.04,5.84,6.50,6.56,.025,.117,f);
  for(const v of [-4.52,4.97]) {
    fill(m.amber,v-.033,v+.033,5.055,5.092,-18.12,-.03,f);
  }
  for (let j=0;j<9;j++) {
    const x=-8.43+j*2.11;
    fill(m.back,x-.095,x+.095,5.036,5.092,-3.97,3.64);
    for (const z of [-3.63,-1.27,1.12,3.26])
      fill(m.amber,x-.057,x+.057,5.022,5.04,z-.094,z+.094);
  }
  for (let j=0;j<12;j++) {
    const l=-14.86+j*1.25;
    if (l < -4.95) {
      sheet(m.lining,f,l,l+1.238,.02,5.04,.143);
      fill(m.edge,l,l+.044,0,5.04,.1,.24,f);
    }
  }
  // The paired glass leaves, top closers, reveals and flanking stone nibs.
  for(const x of [-7.225,-5.948]) {
    fill(m.back,x-.632,x+.632,.022,2.94,.15,.227,f);
    sheet(m.glass[0],f,x-.58,x+.58,.093,2.857,.236);
    const lock=x<-6.5 ? x+.445 : x-.445;
    m.steel.strut(f(lock,.86,.35),f(lock,1.55,.35),.044,8);
    for(const y of [.876,1.536]) m.steel.strut(f(lock,y,.238),f(lock,y,.35),.043,8);
    fill(m.steel,x-.21,x+.21,2.88,2.966,.22,.3,f);
  }
  fill(m.back,-14.89,-5.02,5.025,5.163,.085,.69,f);
  fill(m.amber,-14.57,-5.19,5.001,5.031,.57,.62,f);
  emblem(m,f,-13.16,3.44,2.86,.455);
  wordmark(m.g,f,font,'MICITY',[-8.566,3.89,.365],5.73,.793,m.white.material,{depth:.12,slant:.124});
  wordmark(m.g,f,font,'STATION',[-8.566,3.13,.368],5.61,.345,m.white.material,{depth:.075,spacing:.22});
  // A narrow reveal between the paving and each wall carries the guide LEDs.
  for (const z of [northCore[3]+.087,southCore[1]-.087]) {
    for(let i=0;i<7;i++) {
      const x=-9+i*2.72;
      fill(m.amber,x-.284,x+.284,-.05,.049,z-.023,z+.023);
    }
  }
}

function forecourt(shell:Kit, close:Kit) {
  fill(shell.stone,-32.1,34,-.37,-.054,-20.3,20.3);
  const foliage=shell.leaves, shade=foliage.onBeforeCompile;
  foliage.onBeforeCompile=(shader,renderer)=>{
    shade.call(foliage,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(.31-.27*cityNight);');
  };
  foliage.customProgramCacheKey=()=> 'mangoo-street-trees-v1';
  for (const z of [-5.54,4.71]) {
    fill(close.back,-21.75,33.81,-.072,-.044,z-.071,z+.071);
    for (const d of [-.058,0,.058])
      fill(close.steel,-21.75,33.81,-.047,-.038,z+d-.009,z+d+.009);
  }
  for (let i=0;i<beds.length;i++) {
    const [l,n,r,s]=beds[i], long=s-n>r-l;
    const length=long?s-n:r-l, width=long?r-l:s-n;
    const point=(t:number,offset=0):Point=>long?[(l+r)/2+offset,n+t*length]:[l+t*length,(n+s)/2+offset];
    fill(shell.back,l,r,-.075,.167,n,s);
    fill(close.bark,l+.082,r-.082,.164,.186,n+.082,s-.082);
    for (const z of [n,s-.063]) fill(close.edge,l,r,.168,.201,z,z+.063);
    for (const x of [l,r-.063]) fill(close.edge,x,x+.063,.168,.201,n+.063,s-.063);
    const count=Math.round(length/4.98);
    for (let k=0;k<count;k++) {
      const [x,z]=point((k+.5)/count);
      const height=(i<2 ? 4.52 : 7.54) + .87*Math.cos(2.2*k+4.2*i);
      tree(shell.g,[x,.17,z],height,height*.287,shell.bark.material,shell.leaves);
      for (let a=0;a<3;a++) {
        const u=Math.sin(2*pi*a/3+i), v=Math.cos(2*pi*a/3+i);
        close.bark.strut([x+.65*u,.19,z+.65*v],[x+.068*u,1.95,z+.068*v],.05,5);
      }
      fill(close.back,x-.11,x+.11,1.84,1.944,z-.11,z+.11);
    }
    const tufts=Math.ceil(length/.66);
    for (let j=0;j<tufts;j++) for (let k=0;k<3;k++) {
      const seed=Math.sin(i*11+j*42.3+k*87.3);
      const [x,z]=point((j+.5)/tufts,(k-1)*width*.284+.03*seed);
      const shape=new IcosahedronGeometry(1,1);
      shape.rotateY(seed*3);
      shape.scale(.448,.247+.061*seed,.418);
      close.g.add(shape,close.greens[seed>.52?1:0].material,[x,.314,z]);
    }
  }
}

export function mediaCentre(lots: Lot, material: MaterialFactory, font: Font) {
  const shell = kit(lots,material,'shell'), close=kit(lots,material,'detail');
  for(let i=0;i<4;i++) { glazing(shell,i); ribs(close,i); }
  fill(shell.back,-h,h,roof,roof+.022,-h,h);
  fill(shell.edge,-7.22,6.82,roof+.018,roof+1.74,-6.9,6.4);
  for(let i=0;i<6;i++) {
    const y=roof+.19+i*.265;
    fill(close.back,-7.29,6.894,y,y+.115,6.39,6.5);
    fill(close.back,6.794,6.906,y,y+.115,-6.9,6.45);
  }
  lobby(shell,northCore);
  lobby(shell,southCore);
  forecourt(shell,close);
  courtShops(close,lots);
  emblem(shell,facades[0],-11.23,37.89,4.74,.658);
  entry(close,font);
  return { shell:shell.finish(), detail:close.finish() };
}
