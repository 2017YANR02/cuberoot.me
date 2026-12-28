import { cornice, doorOffset, doorRadius, halfX, halfZ, pair, pi, type Frame, type Gallery } from './space-shanghai-bund-28-gallery-kit';

export function coffer(k:Gallery,f:Frame,u:number,v:number,d:number,w:number,h:number) {
  const {teak,shade,carving}=k.m;
  // A raised bevel around a field set back from the rails.
  f.bevel(carving,u,v,d,w,h,.014,.017);
  f.bevel(shade,u,v,d+.017,w-.028,h-.028,.02,-.013);
  f.wall(teak,u,v,d+.004,w-.068,h-.068);
}

export function dado(k:Gallery,f:Frame,l:number,r:number,full=false) {
  const {m}=k;
  const w=r-l, u=(l+r)/2, top=full?cornice:1.365;
  if(w<.01)return;
  f.wall(m.teak,u,top/2,0,w,top,.4);
  for (const [h,height,d,depth] of [[.082,.164,.031,.074],[.174,.033,.027,.084],[.876,.038,.017,.053]]) {
    f.box(m.shade,u,h,d,w,height,depth,true);
  }
  if(!full) {
    f.box(m.shade,u,1.323,.018,w,.086,.055,true);
    f.box(m.carving,u,1.368,.026,w,.025,.072,true);
    f.box(m.teak,u,1.391,.042,w,.035,.089,true);
  }
  const n=Math.max(1,Math.round(w/(full ? .574:.442))), pitch=w/n;
  if (pitch<.177)return;
  for (let i=0;i<n;i++) {
    const x=l+(i+.5)*pitch;
    coffer(k,f,x,.521,.003,pitch-.053,.58);
    if(!full)coffer(k,f,x,1.099,.003,pitch-.053,.31);
    else for(const y of [1.269,1.985,2.701])coffer(k,f,x,y,.003,pitch-.08,.62);
  }
}

export function topRail(k:Gallery,f:Frame,width:number) {
  const {m}=k;
  for(const [i,[h,y,d]] of [[3.063,.033,.052],[3.159,.16,.045],[3.254,.042,.079],
    [3.294,.048,.108],[3.341,.052,.157],[3.375,.027,.181]].entries()){
    f.box(i%2?m.teak:m.shade,0,h,d/2-.003,width,y,d,true);
  }
  const n=Math.floor(width/.156);
  for(let i=1;i<n;i++) for(const sign of pair) {
    f.wall(m.shade,-width/2+width*i/n+sign*.015,3.155,.047,.009,.105);
  }
}

export function casing(k:Gallery,f:Frame,r=doorRadius,high=2.372) {
  const {m}=k;
  for (const s of pair) {
    f.box(m.shade,s*(r+.064),high/2,.035,.137,high,.08,true);
    f.box(m.teak,s*(r+.071),high/2,.066,.098,high,.054,true);
    f.box(m.carving,s*(r+.028),high/2,.094,.022,high,.023,true);
    f.box(m.shade,s*(r+.12),high/2,.083,.032,high,.046,true);
    f.box(m.shade,s*(r+.071),.122,.064,.164,.244,.137,true);
  }
  const width=r*2+.282;
  for(const [i,[h,t,w,d]] of [[.047,.096,width,.103],[.102,.032,width+.024,.128],
    [.175,.12,width+.036,.102],[.243,.022,width+.058,.144],[.279,.063,width+.095,.163]].entries()) {
    f.box(i%2?m.carving:m.teak,0,high+h,d/2-.003,w,t,d,true);
  }
  for(let i=-11;i<=11;i++)f.wall(m.shade,i*width/24,high+.173,.105,.019,.089);
}

export function leaf(k:Gallery,f:Frame,r:number,handle:number,back=false) {
  const {m}=k;
  const h=2.353;
  f.box(m.teak,0,.011+h/2,0,2*r,h,.063);
  function front(t:Frame,side:number) {
    for(const s of pair) for(const [y,height] of [[.507,.664],[1.322,.56],[1.946,.536]]) {
      coffer(k,t,s*r*.455,y,.033,r*.752,height);
    }
    const u=side*(r-.084);
    t.box(m.bronze,u,.956,.047,.064,.237,.027,true);
    t.tube(m.brass,[[u,.96,.057],[u,.96,.108],[u-side*.124,.96,.115]],[.023,.022,.014],7);
    t.wall(m.lead,u,.878,.062,.012,.027);
  }
  front(f,handle);
  if(back)front(f.at(0,0,0,pi),-handle);
}

// West wall in the annual report, with doors to either side of the chimney breast.
export function westPartition(k:Gallery) {
  const {frame,m}=k;
  const f=frame(-halfX,0,0,-pi/2);
  const r=doorRadius, h=2.372;
  const far=doorOffset+r,near=doorOffset-r;
  for (const [l,v] of [[-halfZ,-far],[-near,near],[far,halfZ]]) dado(k,f,l,v,true);
  for (const s of pair) {
    const cut=f.at(s*doorOffset,0,0);
    cut.wall(m.teak,0,(h+cornice)/2,0,2*r,cornice-h);
    for (const side of pair){
      cut.box(m.shade,side*(r+.024),h/2,-.15,.049,h,.30);
      for (const y of [2.158,1.13,.219])cut.spin(m.brass,side*(r-.008),y,-.027,
        [[.014,-.067],[.017,-.064],[.017,.063],[.014,.067]],7);
      coffer(k,cut,.251*side,2.867,.003,.404,.311);
    }
    cut.box(m.teak,0,h+.028,-.15,r*2,.056,.3);
    cut.flat(m.marble,0,.002,-.15,r*2,.3);
    cut.flat(m.brass,0,.0036,.003,r*2,.022);
    casing(k,cut);
    const hinge=cut.at(s*(r-.041),0,-.029,-s*1.46);
    leaf(k,hinge.at(-s*(r-.044),0,0),r-.049,-s,true);
  }
  topRail(k,f,halfZ*2);
}
