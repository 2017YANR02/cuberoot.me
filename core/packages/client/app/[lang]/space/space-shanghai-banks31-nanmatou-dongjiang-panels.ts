import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

// The distant backstops carry wide horizontal advertising panels. Retain
// that scale and colour rhythm, with golf and landscape motifs instead
// of trying to read or reproduce sponsors from a telephoto image.
export function backstop(p:Plot,[x,z]:Point,[u,v]:Point,level:number,index:number) {
  const w=Math.hypot(u-x,v-z),c=(u-x)/w,s=(v-z)/w;
  const local=(a:number,b:number,d:number):Vec3=>[x+a*c-d*s,level+b,z+a*s+d*c];
  const rect=(m:string,a:number,b:number,r:number,t:number,d:number)=>{
    p.quad(m,local(a,b,d),local(r,b,d),local(r,t,d),local(a,t,d));
  };
  const polar=(a:number,b:number,r:number,t:number,d:number)=>
    local(a+r*Math.cos(t),b+r*Math.sin(t),d);
  function ring(m:string,a:number,b:number,r:number,h:number,d:number) {
    for (let i=0;i<28;i++) {
      const j=i*Math.PI/14,k=(i+1)*Math.PI/14;
      p.quad(m,polar(a,b,r,j,d),polar(a,b,r,k,d),polar(a,b,r-h,k,d),polar(a,b,r-h,j,d));
    }
  }
  const base=['chalk','screen-green','chalk','red-type','chalk'][index%5];
  const ink=base==='chalk'?'screen-green':'chalk';
  p.stick(base,[x,z],[u,v],level+4.572,7.934,.19);
  p.stick('green-net-post',[x,z],[u,v],level+8.527,.247,.282);
  const g=index%3;
  if (g===0) {
    // A practice flag against thin concentric rings.
    const a=w*.5,b=4.76;
    for (let j=0;j<3;j++) ring(ink,a,b,2.413+.324*j,j===0?.245:.108,.123);
    rect(ink,a-.079,b-1.396,a+.079,b+1.497,.134);
    p.tri(ink,local(a,b+1.491,.152),local(a,b+.611,.152),local(a+1.524,b+.991,.152));
    rect(ink,a-.777,b-1.511,a+.777,b-1.367,.121);
    for (const end of [-1,1])
      for (let j=0;j<3;j++) {
        const k=a+end*(4.565+.704*j),dx=a-4.746-.653*j;
        if (dx>.242) rect(ink,k-.103,b-dx/3,k+.103,b+dx/3,.118);
      }
  } else {
    // Alternating fairway and low skyline bands, including a pin and
    // the shallow arc of a ball in flight.
    const skyline=g===1;
    const f=(t:number)=>2.14+(.58+.37*Math.sin(t*17))*Math.sin(t*8);
    for (let i=0;i<24;i++) {
      const j=i/24,k=(i+1)/24,a=.321+(w-.642)*j,b=.321+(w-.642)*k;
      if (skyline) rect(ink,a,.946,b-.06,2.667+.982*Math.sin(i*1.431)+.662*Math.cos(i*2.91),.131);
      else p.quad(ink,local(a,.951,.141),local(b,.951,.141),local(b,f(k),.141),local(a,f(j),.141));
      const arc=(t:number,d:number)=>local(1.238+(w-4)*t,4.056+3.137*Math.sin(t*2.37)+d,.163);
      p.quad(ink,arc(j,0),arc(k,0),arc(k,.107),arc(j,.107));
    }
    ring(ink,w-2.112,5.927,.377,.272,.176);
    rect(ink,1.096,4.022,1.343,6.624,.175);
    p.tri(ink,local(1.267,6.657,.214),local(1.267,5.712,.214),local(2.987,6.175,.214));
  }
}
