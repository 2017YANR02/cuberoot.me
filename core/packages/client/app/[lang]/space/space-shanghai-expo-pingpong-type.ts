import * as THREE from 'three';
import type { Face, Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { tau, type Museum, type Skin } from './space-shanghai-expo-pingpong-kit';

// The shared skyline typeface has no 乒, 乓, 联 or 门. Draw these four pieces
// of raised metalwork directly in the same em square as the cast characters.
const base: Plan = [
  [.10,.25],[.10,.335],[.225,.335],[.225,.866],[.752,.972],[.803,.896],
  [.316,.798],[.316,.674],[.872,.674],[.872,.592],[.712,.592],[.712,.335],
  [.949,.335],[.949,.25],
];
const strokes: Record<string,Plan[]> = {
  '乒': [base, [[.34,.239],[.424,.185],[.148,.007],[.082,.067]]],
  '乓': [base, [[.573,.181],[.648,.24],[.934,.077],[.871,.004]]],
  '门': [
    [[.119,.912],[.186,.965],[.31,.816],[.238,.764]],
    [[.092,.758],[.185,.758],[.185,.014],[.092,.014]],
    [[.36,.889],[.898,.889],[.898,.079],[.853,.02],[.666,.02],[.64,.111],[.789,.111],[.803,.125],[.803,.805],[.36,.805]],
  ],
  '联': [
    [[.035,.896],[.433,.896],[.433,.826],[.395,.826],[.395,.276],[.44,.285],[.44,.215],[.395,.204],[.395,.013],[.321,.013],[.321,.19],[.044,.129],[.028,.209],[.096,.221],[.096,.826],[.035,.826]],
    [[.436,.71],[.941,.71],[.941,.636],[.731,.636],[.72,.463],[.98,.463],[.98,.389],[.75,.389],[.823,.22],[.979,.087],[.925,.018],[.772,.155],[.681,.322],[.617,.176],[.474,.016],[.414,.078],[.548,.222],[.628,.389],[.438,.389],[.438,.463],[.644,.463],[.652,.636],[.436,.636]],
    [[.48,.925],[.545,.963],[.649,.773],[.58,.735]],
    [[.743,.76],[.811,.729],[.918,.936],[.846,.963]],
  ],
};

function engraving(s:Museum,f:Face,token:string,at:Vec3,w:number,h:number,mat:Skin) {
  const [x,y,z]=at;
  const point=([u,v]:[number,number])=>f(x+(u-.5)*w,y+(v-.5)*h,z);
  strokes[token].forEach((loop,i)=>{
    const pts=loop.map(p=>new THREE.Vector2(...p)), holes: THREE.Vector2[][]=[];
    if((token==='乒'||token==='乓')&&!i) holes.push([[.316,.335],[.63,.335],[.63,.592],[.316,.592]].map(([u,v])=>new THREE.Vector2(u,v)));
    if(token==='联'&&!i) {
      for(const v of [.655,.467,.269]) holes.push([[.166,v],[.321,v],[.321,v+.11],[.166,v+.11]].map(([u,t])=>new THREE.Vector2(u,t)));
    }
    const vertices=[...pts,...holes.flat()].map(p=>point([p.x,p.y]));
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(pts,holes))s.tri(mat,vertices[a],vertices[b],vertices[c]);
  });
}

export function sign(s:Museum,f:Face,text:string,at:Vec3,w:number,h:number,mat:Skin) {
  const {font}=s;
  const chars=[...text];
  const widths=chars.map(c=>{
    if(strokes[c])return 1.389;
    const glyph=font.data.glyphs[c];
    if(!glyph)throw Error('Missing letter on museum sign: '+c);
    return glyph.ha/font.data.resolution;
  });
  const scale=w/widths.reduce((v,u)=>v+u,0);
  let x=at[0]-.5*w;
  for(let i=0;i<chars.length;i++) {
    const c=chars[i], advance=widths[i]*scale;
    if(strokes[c])engraving(s,f,c,[x+advance/2,at[1],at[2]],advance*.919,h,mat);
    else if(c!==' ') {
      const geo=new THREE.ShapeGeometry(font.generateShapes(c,1),2);
      const k=h/(c.charCodeAt(0)>127?1.27:1);
      const p=geo.getAttribute('position'), index=geo.index!;
      const pts:Vec3[]=Array.from({length:p.count},(_,j)=>f(x+p.getX(j)*scale,at[1]+(p.getY(j)-.5)*k,at[2]));
      for(let j=0;j<index.count;j+=3) {
        const a=pts[index.getX(j)], b=pts[index.getX(j+1)], d=pts[index.getX(j+2)];
        const area=Math.abs((b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1]))+
          Math.abs((b[2]-a[2])*(d[1]-a[1])-(d[2]-a[2])*(b[1]-a[1]));
        if(area>1e-8)s.tri(mat,a,b,d);
      }
      geo.dispose();
    }
    x+=advance;
  }
}

export function museumMarks(s:Museum,f:Face,u:number,y:number,h:number,z:number,ink?:Skin) {
  const {m,tri,quad}=s;
  const blue=ink??m.blue, green=ink??m.green;
  const p=(x:number,v:number,d=0)=>f(u+h*x,y+h*v,z+h*d);
  const curve=(t:number,r:number)=>p(-.765+.416*r*Math.cos(t),.12+.272*r*Math.sin(t)+.133*r*Math.cos(t));
  for(let j=0;j<28;j++) {
    const a=tau*j/28, b=tau*(j+1)/28;
    quad(blue,curve(a,1),curve(b,1),curve(b,.817),curve(a,.817));
  }
  tri(blue,p(-.433,.381),p(-.304,.54),p(-.36,.291));
  tri(blue,p(-.731,.168),p(-.585,.162),p(-.548,.275));
  quad(blue,p(-.987,.044),p(-.823,.202),p(-.778,.158),p(-.95,-.008));
  quad(blue,p(-.821,.202),p(-.677,.017),p(-.722,-.027),p(-.863,.153));
  const spot=(a:number)=>p(1.151+.081*Math.cos(a),.267+.081*Math.sin(a));
  for(let i=0;i<12;i++)tri(green,p(1.151,.267),spot(i*tau/12),spot((i+1)*tau/12));
  sign(s,f,'ITTF',[u+.721*h,y+.082*h,z],.832*h,.294*h,green);
  for(let i=0;i<13;i++) {
    const wave=(t:number,d:number)=>p(.73+.243*Math.sin(t*5.3)+d,.53-t*.456,.021);
    quad(green,wave(i/13,0),wave((i+1)/13,0),wave((i+1)/13,.072),wave(i/13,.072));
  }
  for(const x of [-.76,.76]) {
    s.plane(x<0?blue:green,f,u+h*x,y-.233*h,z,.948*h,.051*h);
    sign(s,f,'Museum',[u+h*x,y-.37*h,z],.598*h,.135*h,x<0?blue:green);
  }
}

export function nameplate(s:Museum,f:Face,y:number,z:number,w:number,mat:Skin) {
  sign(s,f,'国际乒乓球联合会博物馆',[0,y+w*.095,z],w,.075*w,mat);
  sign(s,f,'International Table Tennis Federation Museum',[0,y+w*.03,z],w*.952,.032*w,mat);
  sign(s,f,'中国乒乓球博物馆',[0,y-w*.059,z],w*.79,.081*w,mat);
  sign(s,f,'China Table Tennis Museum',[0,y-w*.12,z],w*.603,.032*w,mat);
}
