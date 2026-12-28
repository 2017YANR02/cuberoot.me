import * as THREE from 'three';
import { localFace, panel, type Face } from './space-shanghai-block';
import { bridgeAngle, DEG, level, radial, type Arena } from './space-shanghai-expo-arena-kit';
import { deck, toe } from './space-shanghai-expo-arena-plaza';

// The shared Latin subset covers the two channel-letter signs. The high
// Chinese inscription includes several characters absent from that font.
// Its individual white neon strokes are laid out here on a 12-unit grid.
const strokes:Record<string,number[][]>={
  '梅':[[2.1,.4,2.1,11.7],[.2,3.5,4.1,3.5],[2,4,.1,8.5],[2,4.8,3.6,6.7],[5.8,.4,3.9,3.9],[5,1.9,11.8,1.9],[3.4,6.7,11.95,6.7],[5.9,3.6,10.5,3.6,9.95,11.2,8.7,11.5],[5.9,3.6,4.6,9.42,11.65,9.42],[7.1,4.3,8.4,5.9],[6.6,7.15,7.95,8.65]],
  '赛':[[5.3,.3,6.4,1.2],[.92,3.1,.92,1.6,11.05,1.6,11.05,3.06],[2.2,3.25,9.85,3.25],[2.52,4.74,9.5,4.74],[.48,6.16,11.58,6.16],[4.3,2.42,4.3,6.18,.31,8.64],[7.67,2.42,7.67,6.15,11.68,8.63],[3,10.28,3,7.67,9,7.67,9,10.11],[6.16,8.46,5.62,9.87,3.84,10.9,.88,11.59],[6.06,9.89,10.89,11.63]],
  '德':[[3.44,.5,.4,3.4],[3.44,3.43,.42,7.35],[2.19,5.2,2.19,11.6],[4.13,1.83,11.69,1.83],[7.9,.23,7.54,3.51],[4.6,5.91,4.6,3.52,11.1,3.52,11.1,5.91,4.6,5.91],[6.7,3.62,6.7,5.84],[8.95,3.62,8.95,5.84],[3.79,7.38,11.65,7.38],[4.7,8.52,3.72,10.94],[6.03,8.42,6.09,11.01,9.41,11.01,9.58,9.84],[7.25,8.07,8.55,9.48],[10.35,8.4,11.77,10.7]],
  '斯':[[.4,2.45,6.36,2.45],[2,.53,2,8.21],[4.93,.53,4.93,8.21],[2,4.33,4.94,4.33],[2,6.31,4.94,6.31],[.22,8.25,6.51,8.25],[2.57,9.06,.51,11.27],[4.28,9,5.53,10.46],[11.53,.67,7.68,1.99,7.59,7.52,6.51,11.42],[7.67,4.89,11.86,4.89],[10.21,4.97,10.21,11.63]],
  '-':[[2,6.16,10,6.16]],
  '奔':[[.63,2.45,11.41,2.45],[6,.33,5.86,2.19,4.04,4.57,.15,6.17],[6.3,2.37,8.25,4.51,11.86,5.88],[3.63,5.69,8.63,5.69],[6,4.27,6,7.89],[.5,8.24,11.5,8.24],[4.03,6.8,3.87,9.57,3.06,10.71,1.25,11.53],[8.41,6.72,8.41,11.65]],
  '驰':[[.68,1.74,4.4,1.74,3.85,5.96],[1.71,2.54,1.03,6.23,4.82,6.23,4.36,10.96,2.58,11.4],[.26,9.13,3.72,8.44],[5.04,5.83,11.12,3.18,10.9,7.45,10.05,7.7],[6.4,1.94,6.43,10.46,7.07,11.05,10.83,11.05,11.56,10.45,11.74,9.05],[8.66,.38,8.66,9.23]],
  '文':[[5.3,.37,6.59,2.21],[.3,3.15,11.65,3.15],[3,3.29,4.38,6.48,6.67,9.13,11.48,11.39],[9.16,3.33,8.04,6.25,5.56,9.08,.49,11.49]],
  '化':[[4.5,.48,2.91,3.76,.3,6.82],[2.98,3.68,2.98,11.61],[6.47,.71,6.47,10.23,7.26,10.92,10.42,10.92,11.29,10.16,11.61,8.15],[11.12,2.61,8.53,4.61,4.48,6.92]],
  '中':[[1.23,9.02,1.23,2.86,10.75,2.86,10.75,8.91],[1.25,7.88,10.75,7.88],[6,.26,6,11.86]],
  '心':[[2.25,4.4,.57,9.76],[3.91,3.91,3.91,10.19,4.64,10.99,8.19,10.99,8.94,10.57,9.22,8.44],[4.88,.87,7.72,3.78],[9.13,4.34,11.47,8.41]],
};
function neon(k:Arena,f:Face) {
  const inscription='梅赛德斯-奔驰文化中心';
  [...inscription].forEach((char,j)=>{
    const x=(j-(inscription.length-1)*.5)*2.67;
    for(const path of strokes[char]) {
      for(let i=2;i<path.length;i+=2) {
        const a=x+(path[i-2]-6)*.191,b=26.42-path[i-1]*.233;
        const c=x+(path[i]-6)*.191,d=26.42-path[i+1]*.233;
        const w=.084/Math.hypot(c-a,d-b),u=(c-a)*w,v=(d-b)*w;
        k.quad(k.m.white,f(a-v-u*.55,b+u-v*.55),f(a+v-u*.55,b-u-v*.55),
          f(c+v+u*.55,d-u+v*.55),f(c-v+u*.55,d+u+v*.55));
      }
    }
  });
}

function letters(k:Arena,face:Face,text:string,width:number,y:number,height:number,depth=0) {
  // Lights are flush faces on the letter frames. Each glyph sits on its
  // own tangent, so no cap is pulled through the curved carrier panel.
  const {font}=k;
  for(const ch of text) if(!font.data.glyphs[ch]) throw Error('Missing Expo Arena sign glyph: '+ch);
  const norm=font.data.resolution;
  const advances=[...text].map(c=>font.data.glyphs[c].ha/norm+.043);
  const total=advances.reduce((s,t)=>s+t,0)-.043;
  const box=new THREE.Box2().setFromPoints(font.generateShapes(text,1).flatMap(s=>s.getPoints(3)));
  let left=-total/2;
  [...text].forEach((ch,i)=>{
    const w=advances[i]-.043;
    const x=width*(left+w/2)/total;
    left+=advances[i];
    if(ch===' ') return;
    const geo=new THREE.ShapeGeometry(font.generateShapes(ch,1),2);
    geo.translate(-w/2,-(box.min.y+box.max.y)*.5,0);
    geo.scale(width/total,height/(box.max.y-box.min.y),1);
    const a=face(x-.01,y),b=face(x+.01,y);
    const angle=Math.atan2(b[2]-a[2],b[0]-a[0]),offset=face(x,y,.111);
    geo.rotateY(-angle);
    if(depth) {
      // The lawn inscription stands free of the building. Turn the
      // boundary edges of the white caps into dark metal letter returns.
      const edges=new Map<number,[number,number]>();
      const p=geo.getAttribute('position'),index=geo.getIndex()!;
      for(let j=0;j<index.count;j+=3) for(let c=0;c<3;c++) {
        const u=index.getX(j+c),v=index.getX(j+(c+1)%3);
        const id=Math.min(u,v)*p.count+Math.max(u,v);
        if(!edges.delete(id)) edges.set(id,[u,v]);
      }
      const r=(i:number,d=0):[number,number,number]=>[
        p.getX(i)+offset[0]+d*Math.sin(angle),p.getY(i)+offset[1],p.getZ(i)+offset[2]-d*Math.cos(angle),
      ];
      for(const [u,v] of edges.values()) k.quad(k.m.graphite,r(u),r(v),r(v,depth),r(u,depth));
    }
    k.g.add(geo,k.m.white,offset);
  });
}

export function arenaSigns(k:Arena) {
  const {m,rim,quad,beam}=k;
  const brand='Mercedes-Benz Arena';
  for(const angle of [250,78]) {
    const length=angle===250?30.91:35.61;
    const f:Face=(u,y,d=0)=>rim(angle-u/k.radius(angle)/DEG,y,.138-d);
    for(let j=-12;j<12;j++) {
      const a=j*length/24,b=(j+1)*length/24;
      quad(m.black,f(a,23.31,-.174),f(b,23.31,-.174),f(b,26.68,-.174),f(a,26.68,-.174));
    }
    if(angle===250) neon(k,f);
    else letters(k,f,brand,34.82,25.03,2.937);
  }
  const lawn:Face=(u,y,d=0)=>{
    const a=236-u/66/DEG;
    return radial(a,deck(a)+3.63+d,y);
  };
  letters(k,lawn,brand,20.02,7.2,1.914,.243);
  for(let i=-5;i<5;i++) {
    beam(m.graphite,lawn(i*2,6.226),lawn((i+1)*2,6.226),.127);
    const a=236-i*2/66/DEG;
    const base=level.concourse-3.63*(level.concourse-level.floor)/(toe(a)-deck(a));
    beam(m.graphite,lawn(i*2,base-.115),lawn(i*2,6.25),.113);
  }
  for(const a of [78,208]) {
    const face:Face=(u,y,d=0)=>{
      const angle=a-u/deck(a)/DEG;
      return radial(angle,deck(angle)+d+.065,y);
    };
    letters(k,face,'入口',2.42,4.511,1.036);
  }
  letters(k,localFace(54.5,9.74,0),'6F',.937,9.794,.472);
  const upper:Face=(u,y,d=0)=>rim(bridgeAngle-u/86/DEG,y,15-d);
  letters(k,upper,'5F',1.079,27.827,.512);
  // Freestanding pylons distinguish the public entrances at street level.
  for(const [angle,id] of [[78,'1'],[102,'2'],[249,'5']] as const) {
    const [x,,z]=radial(angle+5,angle===249?84:94,0);
    const f=localFace(x,z,(angle-90)*DEG);
    panel(k.g,f,[1.16,4.21,.22],[0,level.floor+2.105,0],m.graphite);
    panel(k.g,f,[.97,.125,.047],[0,2.61,.135],m.ice);
    letters(k,(u,y,d=0)=>f(u,y,d+.06),id,.864,3.574,.983);
  }
}
