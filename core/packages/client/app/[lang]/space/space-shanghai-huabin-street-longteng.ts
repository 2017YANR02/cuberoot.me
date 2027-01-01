import { block, counterclockwise, front, length, sides, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { box } from './space-shanghai-huangpu-street-kit';
import { huabinLongtengHeights } from './space-shanghai-huabin-street-longteng-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { offsetPoint } from './space-shanghai-plan-path';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// The corner facing the bridge is a quarter circle with a white central
// pier and two differently angled rows of glazing. Keep the original OSM
// plan at the foot, then ease the upper floors back over the stone base.
const arcBays=10;
function roundCorner(ring:Plan):Plan {
  const i=ring.reduce((k,[x,z],i)=>x-z>ring[k][0]-ring[k][1]?i:k,0);
  const a=ring[(i+3)%4],b=ring[i],c=ring[(i+1)%4],d=ring[(i+2)%4];
  const arc:Plan=[];
  for(let j=0;j<=arcBays;j++) {
    const t=j*Math.PI/(2*arcBays),u=7.18*(1-Math.sin(t))/length(a,b),v=7.18*(1-Math.cos(t))/length(b,c);
    arc.push([b[0]+u*(a[0]-b[0])+v*(c[0]-b[0]),b[1]+u*(a[1]-b[1])+v*(c[1]-b[1])]);
  }
  return [a,...arc,c,d];
}
function cornice(plan:Plan,out:number):Plan {
  const joint=[plan[plan.length-1],...plan,plan[0]];
  return plan.map((_,i)=>offsetPoint(joint,i+1,-out));
}

export const huabinLongtengBend: ShanghaiSite = {
  key:'huabinLongtengBend',ways:[1303420404,1303420405],
  build(lots,material) {
    const {g,outline,finish,group}=block('Longteng Avenue south bridgehead',[-4735,12153],lots,material);
    const clay=new Members(g,exteriorFinish(finish('Sand brick',0xbca98e,.026,.842,.026),'brick'));
    const stone=new Members(g,finish('Buff window heads',0xd5c6ae,.055,.78,.032));
    const white=new Members(g,finish('Ivory piers',0xece5d8,.04,.786,.048));
    const slate=new Members(g,finish('Graphite base',0x5c5955,.074,.73,.025));
    const dark=new Members(g,finish('Window reveals',0x413f3b,.213,.51,.022));
    const rail=new Members(g,finish('Aluminium',0xacadb0,.481,.387,.037));
    const glazing=new Members(g,curtain(finish('Balcony glazing',0x6e899c,.32,.228,.001),'apartment'));
    const door=new Members(g,curtain(finish('Entry glazing',0x516672,.29,.254,.001),'entrance'));
    const slab=(m:Members,p:Plan,y:number,h:number)=>g.extrude({points:p},y,h,m.material);

    function bay(f:Face,x:number,lo:number,hi:number,w:number,depth:number,panes:number,j:number,i:number) {
      const l=x-w/2,r=x+w/2,y=(hi+lo)/2,m=i%4===2 ? dark : rail;
      // Return both jambs and the underside on the projecting bays.
      box(clay,f,x,y,depth/2-.011,w+.147,hi-lo+.149,depth);
      sheet(dark,f,lo-.067,hi+.067,l-.065,r+.065,depth);
      sheet(glazing,f,lo,hi,l,r,depth+.019,j*6,i,j*6+panes,i+1);
      const split=lo+(hi-lo)*(panes>2 ? .29 : .667);
      sheet(m,f,split-.019,split+.019,l,r,depth+.041);
      for(let k=1;k<panes;k++) {
        const u=l+w*k/panes;
        sheet(m,f,lo,hi,u-.025,u+.025,depth+.048);
      }
      box(stone,f,x,lo-.131,depth/2+.012,w+.265,.148,depth+.203);
      sheet(slate,f,lo-.114,lo-.058,l-.124,r+.124,depth+.123);
    }

    function apartment(way:number,tower:boolean) {
      const raw=counterclockwise(outline(way)),plan=tower ? raw : roundCorner(raw);
      const h=huabinLongtengHeights[way],levels=tower ? 11 : 6;
      const base=tower ? .465 : .648, corn=h-(tower?1.63:.994),pitch=(corn-base)/levels;
      slab(slate,raw,-.237,base+.238);
      slab(clay,plan,base,corn-base+.228);
      const outer=cornice(plan,.284);
      slab(stone,outer,corn+.222,.181);
      slab(slate,cornice(plan,.083),corn+.397,.085);
      slab(clay,cornice(plan,-.174),corn+.478,.289);
      slab(stone,cornice(plan,-.033),corn+.762,.153);
      if(tower) {
        const f=front(plan[0],plan[1]);
        box(clay,f,0,h-.421,-6.92,10.53,.804,6.31);
        box(stone,f,0,h-.061,-6.92,10.88,.122,6.53);
      } else {
        // Continuous rounded sills terminate on the straight parts of
        // the facade. The entrance floor has the wider projecting head.
        const arc=plan.slice(1,arcBays+2);
        for(let i=1;i<=levels;i++) {
          const y=base+i*pitch-.137;
          const a=cornice(plan,i===1 ? .593 : .364).slice(1,arcBays+2);
          const inside=cornice(plan,-.053).slice(1,arcBays+2).reverse();
          slab(stone,[...a,...inside],y-(i===1?.376:.137),i===1?.435:.196);
        }
        const mid=arcBays/2,axis=front(arc[mid-1],arc[mid+1]);
        box(white,axis,0,(h+base)/2,.352,1.02,h-base,.819);
        box(slate,axis,0,1.18,.366,1.104,1.534,.853);
      }

      sides(plan,(a,b,k,w)=>{
        const f=front(a,b);
        if(!tower&&k>0&&k<=arcBays) {
          // Tangent glass strips follow the curve with a continuous
          // transom, leaving a single mullion between adjacent panes.
          for(let i=0;i<levels;i++) {
            const y=base+pitch*i+.367,top=y+pitch-.736;
            sheet(glazing,f,y,top,-w/2-.021,w/2+.021,.19,k,i,k+1,i+1);
            sheet(rail,f,y+.683,y+.724,-w/2-.026,w/2+.026,.212);
            box(rail,f,-w/2,y+(top-y)/2,.111,.062,top-y,.238);
          }
          return;
        }
        const n=f(0,0,1),o=f(0,0),east=n[0]-o[0],south=n[2]-o[2];
        const short=tower&&w<23,main=tower ? south>0&&!short : east>.8||south>.8;
        const count=short ? 3 : Math.max(3,Math.round(w/(main ? 4.45 : 4.01)));
        box(stone,f,0,corn-.117,.098,w,.282,.214);
        if(tower)for(const i of [1,levels-3,levels-2])box(stone,f,0,base+i*pitch,.065,w,.196,.164);
        if(!tower&&main)for(const d of [-1,1])box(white,f,d*(w/2-.312),corn/2,.096,.517,corn,.223);
        for(let j=0;j<count;j++){
          const step=w/count,x=-w/2+step*(j+.5);
          const balcony=main && (j===0||j===count-1||j%3===2);
          const stair=south<-.45 && j===Math.floor(count/2);
          const narrow=short||stair;
          const width=narrow ? (j===1?1.37:2.11) : step*(balcony?.869:.68);
          const panes=narrow ? 2 : balcony ? 4 : 3;
          const depth=balcony?.413:narrow?.055:.177;
          if(narrow)sheet(stone,f,base,corn-.286,x-width/2-.41,x+width/2+.41,.014);
          if(stair) {
            sheet(door,f,.108,2.706,x-1.151,x+1.151,.06,0,0,2,1);
            box(rail,f,x,1.404,.115,.091,2.646,.101);
            box(stone,f,x,2.843,.445,3.367,.184,1.106);
          }
          for(let i=stair?1:0;i<levels;i++){
            const y=base+pitch*i,lo=y+(narrow ? .64 : .391),hi=y+pitch-(narrow ? .486 : .431);
            bay(f,x,lo,hi,width,depth,panes,j,i);
            if(balcony&&i>0) {
              const out=depth+.092;
              rail.strut(f(x-width/2,lo+.621,out),f(x+width/2,lo+.621,out),.044,4);
              for(const s of [-1,1])rail.strut(f(x+s*width/2,lo-.105,out),f(x+s*width/2,lo+.621,out),.048,4);
            }
          }
        }
      });
    }
    apartment(1303420404,true);
    apartment(1303420405,false);
    for(const m of [clay,stone,white,slate,dark,rail,glazing,door])m.flush();
    return group();
  },
};
