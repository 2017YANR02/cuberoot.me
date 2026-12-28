import { DoubleSide, ExtrudeGeometry, Mesh } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, lettering, localFace, removeCollinearCaps, type Face, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import type { Finish } from './space-xuhui-finishes';
import { bearing, plaza } from './space-xuhui-survey';

// West Bund Art Center A. Each 6 m bay is measured from the centre of the
// original 120 m workshop. The east porch occupies the rest of way/307455604.
export const west=localFace(-60,0,Math.PI/2);
export const east=localFace(60,0,-Math.PI/2);
export const axis=localFace(0,0,0);
export const upper=5.7;
export const spans:[north:number,south:number][]=[[-27,-3],[-3,27]];

export function hallKit(lots:Lot,material:MaterialFactory,font:Font) {
  const site=block('West Bund Art Center A',[-4005.95,9359.825],lots,material);
  const batches:Members[]=[];
  function make(name:string,rgb:number,metal:number,rough:number,light:number,shader?:Finish) {
    const m=site.finish(name,rgb,metal,rough,light);
    if(shader)m.userData.spaceShaderKey='xuhui-'+shader+'-v1';
    if(shader==='clear'||shader==='curtain'){
      m.side=DoubleSide;
      m.transparent=true;
      m.depthWrite=false;
      m.opacity=shader==='clear'?.175:.61;
    }
    if(shader==='expanded')m.side=DoubleSide;
    const batch=new Members(site.g,m);
    batches.push(batch);
    return batch;
  }
  const p={
    frame:make('retained frame',0xbeb9ad,.043,.795,.032,'concrete'),
    wall:make('old factory render',0xb3b5b2,.021,.858,.051),
    curb:make('granite plinth',0x797d79,.089,.715,.011,'pavers'),
    floor:make('honed floor',0xa6a59d,.127,.396,.046,'concrete'),
    apron:make('forecourt flags',0xb5b5ad,.069,.761,.018,'pavers'),
    roof:make('zinc roof',0x8f9a9d,.529,.438,.014,'lid'),
    underside:make('ceiling lining',0xe1e1d9,.22,.543,.067),
    chords:make('workshop trusses',0xdddcd2,.341,.465,.052),
    steel:make('steel lattice',0x555f63,.564,.419,.031),
    rail:make('brushed rail',0xb3babb,.692,.256,.061),
    shadow:make('portal channels',0x272f33,.454,.373,.018),
    mesh:make('screen',0x777f7d,.566,.371,.014,'expanded'),
    pane:make('low iron glass',0x99b6c0,.117,.171,.009,'clear'),
    tint:make('factory clerestory',0x708c98,.207,.234,.06,'curtain'),
    chalk:make('exhibition walls',0xf1efe9,.019,.81,.107),
    oak:make('oak bleachers',0xbf9466,.027,.48,.051,'wood'),
    walnut:make('dark ash',0x714f38,.056,.55,.03,'wood'),
    linen:make('linen',0xb4ac96,.026,.89,.035),
    enamel:make('red enamel',0xc83128,.235,.392,.065),
    woodSample:make('pale ash',0xd9bd94,.034,.481,.063,'wood'),
    leaf:make('leaf',0x426040,.021,.797,.026),
    sage:make('young leaf',0x779053,.019,.752,.037),
    light:make('gallery spots',0xfff5df,.05,.33,2.37),
    honey:make('warm strips',0xffd29e,.085,.289,1.48),
    exit:make('door marker',0x78cbaa,.024,.531,.84),
  };
  p.leaf.material.side=p.sage.material.side=DoubleSide;
  function letters(at:Face,line:string,u:number,y:number,out:number,width:number,height:number,batch:Members) {
    lettering(site.g,at,font,line,[u,y,out],width,height,batch.material,.052);
  }
  // The big red letters in the photographs are seats, with a broad upper
  // surface at chair height. Use the original embedded sign font for both
  // the flat inscription and the furniture; neither needs a new texture.
  function words() {
    function word(text:string,width:number,height:number,depth:number){
      const g=new ExtrudeGeometry(font.generateShapes(text,1),{depth,curveSegments:3,bevelEnabled:false});
      g.computeBoundingBox();
      const {min,max}=g.boundingBox!;
      g.translate(-(min.x+max.x)/2,-(min.y+max.y)/2,0);
      g.scale(width/(max.x-min.x),height/(max.y-min.y),1);
      removeCollinearCaps(g);
      return g;
    }
    site.g.add(word('WEST BUND ART CENTER',19.62,1.267,.151).rotateY(Math.PI/2),p.underside.material,[66.205,5.312,1.102]);
    for(const [text,x,w] of [['WEST',-1.447,14.15],['BUND',-18.323,13.72]] as const){
      const seat=word(text,w,4.095,.454);
      seat.rotateX(-Math.PI/2).rotateY(Math.PI);
      site.g.add(seat,p.enamel.material,[x,-.012,7.451]);
    }
  }
  function finish() {
    for(const m of batches)m.flush();
    const group=site.group();
    for(const part of group.children)if(part instanceof Mesh) {
      part.geometry.translate(-3.35,plaza-group.position.y,0).rotateY(-bearing);
      // Glyph cap slivers can change their facet normal slightly when the
      // door sign is moved 66 m in single precision. Recompute them after
      // that move on the expanded, unindexed batches only.
      if(part.material===p.underside.material||part.material===p.enamel.material){
        part.geometry.computeVertexNormals();
      }
      part.geometry.computeBoundingSphere();
      if(part.material.transparent)part.castShadow=false;
    }
    return group;
  }
  return {...p,letters,words,finish};
}
export type Hall=ReturnType<typeof hallKit>;

// Rectangular extrusions in any of the wall frames. Coordinates are metres
// along, up and out. Sloping faces use a sheared frame at their own datum.
export function fill(m:Members,left:number,right:number,low:number,high:number,back:number,front:number,at:Face=axis) {
  const a=at(left,low,back), b=at(right,low,back), c=at(right,low,front), d=at(left,low,front);
  const A=at(left,high,back), B=at(right,high,back), C=at(right,high,front), D=at(left,high,front);
  const w=right-left, h=high-low, t=front-back;
  m.quad(a,b,c,d,0,0,t,w);
  m.quad(A,D,C,B,0,0,w,t);
  m.quad(a,A,B,b,0,0,w,h);
  m.quad(c,C,D,d,0,0,w,h);
  m.quad(b,B,C,c,0,0,t,h);
  m.quad(d,D,A,a,0,0,t,h);
}

export function sheet(m:Members,at:Face,left:number,right:number,low:number,high:number,out:number) {
  m.quad(at(right,low,out),at(right,high,out),at(left,high,out),at(left,low,out),left,low,right,high);
}

export function grid(p:Hall,at:Face,l:number,r:number,b:number,t:number,n:number,k:number,d:number,opaque=false) {
  const frame=opaque?p.steel:p.shadow;
  sheet(opaque?p.tint:p.pane,at,l,r,b,t,d);
  for(let i=0;i<=n;i++){
    const x=l+(r-l)*i/n;
    fill(frame,x-.032,x+.032,b-.021,t+.021,d-.073,d+.034,at);
  }
  for(let i=0;i<=k;i++){
    const y=b+(t-b)*i/k;
    fill(frame,l-.018,r+.018,y-.031,y+.031,d-.051,d+.041,at);
  }
}

// The opaque base is also the support for the glass. Only the thin cap
// follows its edge. The pickets keep the handrail and floor connected.
export function guard(p:Hall,at:Face,l:number,r:number,datum:number,d=0) {
  fill(p.steel,l,r,datum-.018,datum+.105,d-.064,d+.064,at);
  const n=Math.max(1,Math.ceil((r-l)/1.8));
  for(let i=0;i<n;i++){
    const a=l+(r-l)*i/n,b=l+(r-l)*(i+1)/n;
    sheet(p.pane,at,a+.012,b-.012,datum+.081,datum+1.053,d);
  }
  const posts=Math.ceil(n/2);
  for(let i=0;i<=posts;i++){
    const x=l+(r-l)*i/posts;
    fill(p.rail,x-.022,x+.022,datum+.057,datum+1.071,d-.034,d+.034,at);
  }
  fill(p.rail,l,r,datum+1.044,datum+1.093,d-.041,d+.041,at);
}

// Linear source inset between the two downturned edges of its channel.
export function strip(p:Hall,at:Face,u:number,y:number,d:number,length:number,warm=false) {
  fill(p.steel,u-length/2,u+length/2,y+.017,y+.111,d-.092,d+.092,at);
  fill(warm?p.honey:p.light,u-length/2+.034,u+length/2-.034,y,y+.025,d-.071,d+.071,at);
}
