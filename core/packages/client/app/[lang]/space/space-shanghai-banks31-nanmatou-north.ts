import { yard } from './space-shanghai-banks31-jiangnan-kit';
import { nanpuRamp, type NanpuRamp } from './space-shanghai-banks31-nanmatou-grade';
import type { Face, Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const anchor:Point=[451,5180];
const unit=(p:Point,q:Point):Point=>{
  const dx=q[0]-p[0],dz=q[1]-p[1],d=Math.hypot(dx,dz);
  return [dx/d,dz/d];
};

// Both cross sections use the same stations, elevations and pier centres
// as the CPU road index. Cross the service street in a single clear span.
export function raisedNorth(lane:NanpuRamp['lane']):ShanghaiSite {
  const {raised:key,ride}=lane;
  return {key,ways:[],build(lots,material,_font,roads) {
    const ramp=nanpuRamp(roads,lane);
    if(!ramp)throw Error('Unexpected Nanpu north greenway '+lane.way);
    const {rows,next,previous,endFill}=ramp;
    const k=yard(key,anchor,lots,material);
    const {box,paint}=k;
    const track=paint('aggregate',ride?0x303a41:0x9d4336,.025,.91,.084);
    const concrete=paint('abutment',0xb8b6ab,.02,.84,.021);
    const granite=paint('sill',0xc6bfb3,.05,.79,0);
    const enamel=paint('edge',0xe2dccc,.09,.54,.147);
    const iron=paint('support',0x42494c,.34,.55,0);
    const cap=paint('rail',0x814934,.11,.61,.119);
    const light=paint('downlight',0xffdfac,.03,.4,1.37);
    const tangents=rows.slice(1).map(({p},i)=>unit(rows[i].p,p));
    // Centreline spacing tightens to 1.930 m at the hairpin. Bring
    // the inner edges in gradually, leaving daylight between the rails.
    const trim=(at:number)=>.162*Math.max(0,Math.min(1,(at-22)/32,(84-at)/15));
    const inside=ride?1:-1;
    for(let i=0;i<tangents.length;i++) {
      const a=rows[i],b=rows[i+1],len=b.at-a.at;
      const [dx,dz]=tangents[i],x=a.p[0]-anchor[0],z=a.p[1]-anchor[1];
      const offset=([u,v]:Point)=>(u*dz-v*dx)/(1+u*dx+v*dz);
      const head=offset(tangents[i-1]??unit(previous,a.p));
      const tail=offset(tangents[i+1]??unit(b.p,next));
      const face:Face=(u,y,v=0)=>{
        const t=u/len,inner=v*inside>.35?inside:0;
        const l=v-inner*trim(a.at),r=v-inner*trim(b.at);
        const d=u+(1-t)*head*l+t*tail*r,w=l+(r-l)*t;
        return [x+dx*d-dz*w,a.y+.65+(b.y-a.y)*t+y,z+dz*d+dx*w];
      };
      // Use shared mitred cross sections. Cap only the true abutment
      // and the exposed end of each continuous member at the toe.
      const span=(m:typeof track,v:number,w:number,top:number,low:number,endLow=low,close=false)=>{
        const l=v-w/2,r=v+w/2;
        const p=face(0,low,l),q=face(0,top,l),e=face(len,top,l),s=face(len,endLow,l);
        const f=face(0,low,r),g=face(0,top,r),h=face(len,top,r),j=face(len,endLow,r);
        m.quad(p,q,e,s);
        m.quad(j,h,g,f);
        if(top!==0)m.quad(q,g,h,e);
        m.quad(f,p,s,j);
        if(!i)m.quad(f,g,q,p);
        if(close)m.quad(s,e,h,j);
      };
      const full=b.at<=endFill;
      const depth=full?b.y+1.063:b.depth;
      span(full?concrete:granite,0,1.979,0,-a.depth,-depth,full&&b.at===endFill);
      const line=(m:typeof track,v:number,w:number,y:number)=>{
        const l=v-w/2,r=v+w/2;
        m.quad(face(0,y,l),face(0,y,r),face(len,y,r),face(len,y,l));
      };
      line(track,0,1.94,.024);
      for(const side of [-1,1]) {
        line(enamel,side*.813,.066,.036);
        span(granite,side*.969,.178,.137,-.106);
        span(iron,side*.998,.118,-.121,-.245);
        span(concrete,side*1.013,.088,-.271,-.467);
        span(iron,side*.951,.061,.437,.389);
        span(iron,side*.971,.073,.841,.76);
        span(cap,side*.968,.112,1.162,1.09);
        const bays=Math.ceil(len/1.67);
        for(let j=0;j<bays;j++) {
          const u=j*len/bays;
          box(iron,u,.615,side*.967,.071,1.018,.073,face);
          box(enamel,u,.185,side*.97,.126,.087,.104,face);
        }
        if(len>.87) {
          box(light,.209,-.265,side*1.031,.291,.048,.053,face);
          box(light,.214,.372,side*.931,.288,.041,.082,face);
        }
      }
      if(!full && len>1.55) {
        const bottom=-(a.depth+b.depth)*.5;
        box(iron,len*.5,bottom+.024,0,.091,.075,1.968,face);
      }
      if(a.support) {
        const seat=a.y+.65-a.depth;
        k.foundation(granite,x,.21,z,1.056,1.056);
        box(iron,x,.235,z,1.037,.076,1.037);
        box(concrete,x,(seat+.045)*.5,z,.806,seat-.372,.806);
        box(iron,x,seat-.242,z,.828,.089,.828);
        box(granite,x,seat-.134,z,1.041,.171,1.043);
        box(iron,x,seat-.041,z,.88,.128,.88);
      }
    }
    return k.axes([0,0],[1,0]).build();
  }};
}
