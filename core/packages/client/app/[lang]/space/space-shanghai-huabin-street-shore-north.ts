import { between, length, type Point } from './space-shanghai-block';
import { avenuePavement } from './space-shanghai-huabin-street-avenue-road';
import type { GradeCorner } from './space-shanghai-huabin-street-grade';
import { northGround, northLandingKey, northWall, type BankSurface } from './space-shanghai-huabin-street-shore-north-plan';
import { shoreOrigin } from './space-shanghai-huabin-street-shore-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export function bankRail(p:Plot,wall:GradeCorner[][],end=false) {
  p.surface('facing','concrete',0xb2a591,.042,.846,.012);
  p.surface('cap','concrete',0xc1b8a6,.025,.818,.017);
  p.paint('rail',0x4b5359,.432,.519,.019);
  p.paint('wire',0x82888c,.57,.485,.011);
  p.paint('hand',0x624c43,.125,.74,.022);
  const at=([[x,z],y]:GradeCorner,h:number):Vec3=>[x,y+h,z];
  const base=([[x,z]]:GradeCorner):Vec3=>[x,-1.237,z];
  const axis=([a,b]:GradeCorner[]):Point=>between(a[0],b[0],.5);
  for(let i=1;i<wall.length;i++){
    const u=wall[i-1],v=wall[i],[a,b]=u,[c,d]=v;
    const last=end&&i+1===wall.length;
    p.quad('facing',base(a),at(a,.034),at(c,.034),base(c));
    p.quad('facing',base(d),at(d,.034),at(b,.034),base(b));
    p.quad('cap',at(a,.034),at(a,.149),at(c,.149),at(c,.034));
    p.quad('cap',at(d,.034),at(d,.149),at(b,.149),at(b,.034));
    p.quad('cap',at(a,.149),at(b,.149),at(d,.149),at(c,.149));
    const q=axis(u),r=axis(v),steps=Math.max(1,Math.round(length(q,r)/2.218));
    const angle=-Math.atan2(r[0]-q[0],r[1]-q[1]);
    const post=(t:number,h:number):Vec3=>at([between(q,r,t),a[1]+(c[1]-a[1])*t],h);
    for(let j=0;j<steps+(last?1:0);j++){
      const t=j/steps;
      p.box('rail',...post(t,.688),.113,1.108,.076,angle);
      p.box('rail',...post(t,.189),.221,.083,.189,angle);
      p.box('wire',...post(t,1.227),.159,.066,.124,angle);
    }
    for(const h of [.298,.509,.72,.931,1.142])p.beam('wire',post(0,h),post(1,h),.023);
    p.beam('hand',post(0,1.284),post(1,1.284),.112,4,.079);
    if(last)p.quad('facing',base(c),at(c,.149),at(d,.149),base(d));
  }
}

export function bankPaving(p:Plot,surfaces:BankSurface[],spacing=4.218) {
  avenuePavement(p);
  p.surface('grass','turf',0x738848,.014,.957,.01);
  p.surface('paving','pavers',0xe3cdb8,.027,.861,.029);
  p.surface('run','asphalt',0xc38473,.019,.906,.027);
  const plants=new Plants(p);
  for(const {finish,face} of surfaces) {
    p.tri(finish,...face);
    if(finish!=='grass')continue;
    const [a,b,c]=face;
    const area=.5*Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]));
    for(let i=0;i<area/spacing;i++){
      const r=Math.sqrt(p.random()),s=p.random();
      const at=(k:number)=>a[k]*(1-r)+b[k]*r*s+c[k]*r*(1-s);
      plants.tuft(i%5?leaf.blade:leaf.silver,at(0),at(1),at(2),.82,.234+.213*p.random());
    }
  }
  plants.flush();
}

export const huabinLongtengNorthLanding:ShanghaiSite={
  key:northLandingKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...shoreOrigin,'North approach from the Huangpu');
    bankPaving(p,northGround);
    bankRail(p,northWall,true);
    return p.finish();
  },
};
