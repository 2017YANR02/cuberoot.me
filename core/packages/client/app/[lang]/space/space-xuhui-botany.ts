import type { Plot } from './space-xuhui-plot';
import type { Vec3 } from './space-state';
import { Sheet } from './space-xuhui-sheet';
import { tau } from './space-xuhui-kit';
import { mix, polar, polar3 } from './space-xuhui-survey';

// Row-major tile numbers in design/space/scripts/xuhui-botany.mjs. The two
// verbena cuts have very different coverage and are layered in the meadow.
export const leaf={
  plane:0,camphor:1,willow:2,lime:3,privet:4,spiraea:5,panicle:6,blade:7,
  verbena:8,purple:9,nemophila:10,poppy:11,poppies:12,silver:13,gold:14,pink:15,
} as const;
export type Species='plane'|'camphor'|'willow'|'lime';
type Layer='tree'|'shrub'|'reed'|'flower';

const unit=(x:number,y:number,z:number):Vec3=>{
  const l=Math.hypot(x,y,z)||1;
  return [x/l,y/l,z/l];
};
export class Plants {
  private sheets=new Map<Layer,Sheet>();
  constructor(private p:Plot) {}
  private sheet(layer:Layer) {
    let batch=this.sheets.get(layer);
    if(!batch){
      this.p.surface('botany-'+layer,layer,0xffffff,0,.93,.004,true);
      batch=new Sheet(this.p,'botany-'+layer);
      this.sheets.set(layer,batch);
    }
    return batch;
  }
  flush() {for(const b of this.sheets.values())b.flush();}

  // An oriented spray, anchored on the actual soil or a twig. Lean is
  // measured in metres. The normals wrap up and out of the tuft so that
  // lighting stays coherent as a person passes through its shadow.
  spray(tile:number,layer:Layer,x:number,y:number,z:number,w:number,h:number,a:number,lean:number,
        roll=0,normal?:Vec3) {
    const c=Math.cos(a),s=Math.sin(a);
    const dx=w*.5*c,dz=w*.5*s;
    const ax=x-s*lean,az=z+c*lean;
    const dip=roll*w*.5;
    const u0=(tile%4+.008)/4,u1=(tile%4+.992)/4;
    const v0=(Math.floor(tile/4)+.008)/4,v1=(Math.floor(tile/4)+.992)/4;
    const [u,v]=this.p.random()>.5?[u0,u1]:[u1,u0];
    const [nx,ny,nz]=normal??[-.37*s,.56,c*.37];
    const a0=unit(nx-.34*c,ny-.282,nz-.34*s),b0=unit(nx+.34*c,ny-.282,nz+.34*s);
    const a1=unit(nx-.456*c,ny+.373,nz-.456*s),b1=unit(nx+.456*c,ny+.373,nz+.456*s);
    this.sheet(layer).quad(
      [x-dx,y,z-dz],[x+dx,y,z+dz],[ax+dx,y+h+dip,az+dz],[ax-dx,y+h-dip,az-dz],
      a0,b0,b1,a1,[u,v1],[v,v1],[v,v0],[u,v0]);
  }
  tuft(tile:number,x:number,y:number,z:number,w:number,h:number,cards=3,splay=.287){
    const a=this.p.random()*tau;
    const layer=tile===leaf.privet||tile===leaf.spiraea?'shrub':
      tile===leaf.panicle||tile===leaf.blade||tile===leaf.silver?'reed':'flower';
    for(let j=0;j<cards;j++){
      const t=a+(cards===2?Math.PI*.5*j:tau*j/cards)+.19*this.p.random();
      const r=w*(.031+this.p.random()*.083);
      const [u,v]=polar(x,z,r,-t);
      this.spray(tile,layer,u,y-(.087+.079*this.p.random())*h,v,
        w*(.851+.32*this.p.random()),h*(.96+.21*this.p.random()),t,
        (.447+.71*this.p.random())*splay*w,(this.p.random()-.5)*.392);
    }
  }
  bush(x:number,y:number,z:number,r:number,h:number,light=false){
    const tile=light?leaf.spiraea:leaf.privet;
    const n=Math.max(5,Math.ceil(r*6.1));
    for(let i=0;i<n;i++){
      const t=tau*i/n;
      const [u,v]=polar(x,z,r*.425,t);
      this.spray(tile,'shrub',u,y-.1*h,v,1.42*r,h*(.942+this.p.random()*.137),-t,r*.36,this.p.random()*.18-.09);
    }
    this.tuft(tile,x,y,z,r*1.56,h*1.102,3,.269);
  }

  // A small planting bed has a low edge, a middle layer and a few taller
  // stems. Callers place the bed only after checking their own path or
  // hardscape clearance, so the helper can remain geometry-only.
  layeredBed(x:number,y:number,z:number,w:number,h:number,accent=false){
    const low=accent?leaf.blade:leaf.silver;
    const middle=accent?leaf.privet:leaf.panicle;
    const flower=accent?leaf.pink:leaf.verbena;
    const count=Math.max(3,Math.ceil(w*2.35));
    for(let i=0;i<count;i++){
      const a=tau*i/count+this.p.random()*.37;
      const r=w*(.12+.61*this.p.random());
      const [u,v]=polar(x,z,r,a);
      this.tuft(low,u,y+.006*this.p.random(),v,w*(.19+.19*this.p.random()),
        h*(.22+.16*this.p.random()),2,.18);
      if(i%2===0)this.tuft(middle,u,y+.012*this.p.random(),v,w*(.24+.23*this.p.random()),
        h*(.43+.18*this.p.random()),2,.23);
    }
    this.tuft(flower,x,y+.018,z,w*(.43+.18*this.p.random()),h*(.72+.21*this.p.random()),2,.17);
  }

  // Repeated branch forks are real, tapered shafts. Only the final twigs
  // and leaves are cutouts. Upper sprays also face the aerial camera.
  tree(species:Species,x:number,y:number,z:number,h:number,r:number,stakes=false,hero=false) {
    const p=this.p,tile=leaf[species];
    const rng=(min:number,max:number)=>mix(min,max,p.random());
    const willow=species==='willow',plane=species==='plane';
    const diameter=h*rng(.026,.042)*(plane?1.15:1);
    const foot:Vec3=[x,y-.073,z];
    const fork=polar3(x,z,h*rng(.012,.047),rng(0,tau),y+h*rng(.256,.332));
    const base:Vec3=[mix(x,fork[0],.46),mix(y,fork[1],.45),mix(z,fork[2],.394)];
    p.taper('bark-ridge',foot,base,diameter*1.24,diameter*.884,hero?9:7);
    p.taper('bark-ridge',base,fork,diameter*.897,diameter*.706,hero?9:7);
    if(hero||stakes){
      for(let i=0;i<5;i++){
        const pt=polar3(x,z,diameter*rng(1.09,2.1),i*2.4,y-.027);
        p.taper('bark-ridge',[x,y+diameter*.93,z],pt,diameter*.53,.069,5);
      }
    }
    const stem=polar3(fork[0],fork[2],r*.18,rng(0,tau),y+h*rng(.493,.57));
    const high=polar3(stem[0],stem[2],r*.33,rng(0,tau),y+h*.798);
    p.taper('bark-ridge',fork,stem,diameter*.723,diameter*.426,7);
    p.taper('bark-ridge',stem,high,diameter*.445,diameter*.158,6);
    const lateral=hero?11:8;
    const initial=tau*p.random();
    for(let j=0;j<lateral;j++) {
      const t=initial+j*2.39996+rng(-.29,.29);
      const f=j/lateral;
      const lo=j<lateral*.5?fork:stem,hi=j<lateral*.5?stem:high;
      const s=(j%(lateral*.5))/lateral*rng(.64,1.22);
      const from:Vec3=[mix(lo[0],hi[0],s),mix(lo[1],hi[1],s),mix(lo[2],hi[2],s)];
      const a=polar3(x,z,r*rng(.24,.43),t,y+h*(.429+.29*f+rng(-.038,.028)));
      const b=polar3(x,z,r*rng(.577,.821)*(1-f*.214),t+rng(-.291,.23),y+h*(.535+.281*f+rng(-.061,.093)));
      const d=diameter*rng(.265,.465)*(1-.45*f);
      p.taper('bark-ridge',from,a,d,d*.637,hero?6:5);
      p.taper('bark-ridge',a,b,d*.693,d*.272,hero?5:4);
      for(const side of [-1,1]){
        const k=t+side*rng(.488,1.445);
        const [u,v]=polar(b[0],b[2],r*rng(.115,.351),k);
        const edge:Vec3=[u,b[1]+h*rng(.029,.121),v];
        if(hero||side===1)p.taper('bark-ridge',side===1?a:b,edge,d*.448,d*.096,4);
        const size=r*rng(.592,1.039);
        const N=hero?4:3;
        for(let l=0;l<N;l++){
          const yaw=-k+tau*l/N+rng(-.54,.54);
          const normal=unit((u-x)/r,.232+(edge[1]-y-h*.55)/h*2.21,(v-z)/r);
          const start=rng(.12,.674);
          const bx=mix(b[0],u,start),bz=mix(b[2],v,start);
          const by=mix(b[1],edge[1],start)-size*(willow?.391:.179);
          this.spray(tile,'tree',bx,by,bz,size*rng(.961,1.312),size*rng(.613,willow?1.26:1.054),
            yaw,rng(.109,.696)*size,rng(-.49,.49),normal);
        }
      }
      if(hero||j%2===0){
        // Sideways leaves close the canopy overhead without flattening
        // it into a dark solid when seen from the pavement.
        this.spray(tile,'tree',a[0],a[1]+r*.181,a[2],r*.978,r*rng(.36,.683),-t,r*.628,rng(-.277,.277),unit(Math.sin(t),1,Math.cos(t)));
        this.spray(tile,'tree',a[0],a[1]+r*.064,a[2],r*.762,r*rng(.56,.843),-t+1.64,r*.19,rng(-.341,.341),unit(Math.sin(t),.359,Math.cos(t)));
      }
    }
    for(let j=0;j<7;j++){
      const t=initial+tau*j/7;
      this.spray(tile,'tree',high[0],high[1]-r*.28,high[2],r*1.168,h*rng(.245,.333),t,r*rng(.29,.79),rng(-.33,.33),[0,1,0]);
    }
    if(stakes)this.brace(foot,base,fork,h);
  }

  private brace(foot:Vec3,base:Vec3,fork:Vec3,h:number){
    const p=this.p;
    const [x,yy,z]=foot,y=yy+.073;
    const a=p.random()*.666;
    const t=Math.min(.82,Math.max(.17,(y+2.03-base[1])/(fork[1]-base[1])));
    const u=mix(base[0],fork[0],t),v=mix(base[2],fork[2],t),level=mix(base[1],fork[1],t);
    const d=Math.min(1.311,h*.157);
    const bottom:Vec3[]=[],top:Vec3[]=[];
    for(let i=0;i<4;i++) {
      const angle=a+i*tau/4;
      const b=polar3(x,z,d,angle,y-.047);
      const e=polar3(u,v,.129,angle,level+.156);
      p.taper('plank',b,e,.078,.061,6);
      top.push(polar3(u,v,.174,angle,level+.021));
      bottom.push(polar3(x,z,d*.937,angle,y+.192));
      p.taper('ink',b,polar3(x,z,d*.927,angle,y+.174),.089,.082,6);
    }
    for(let j=0;j<4;j++){
      p.beam('rope',top[j],top[(j+1)%4],.063,5);
      p.beam('plank',bottom[j],bottom[(j+1)%4],.048);
    }
  }
}
