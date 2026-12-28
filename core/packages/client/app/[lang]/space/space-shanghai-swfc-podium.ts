import { avenueTree } from './space-shanghai-avenue';
import { plantMaterial } from './space-shanghai-planting';
import { front, length, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { apartments, outside, sheet } from './space-shanghai-residential';
import { entrance, guardRail } from './space-shanghai-retail';
import data from './space-shanghai-swfc-podium-plan.json';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

const point=([x,,z]:number[]):Point=>[x,z];
type Door=typeof data.door;
type Plane=typeof data.planes[number];

export function swfcPodium(lots:Lot,material:MaterialFactory){
  const k=apartments('SWFC Forum and shops',[371,1871],lots,material);
  const {g,finish,trim,post,lamp}=k;
  const limestone=new Members(g,exteriorFinish(finish('Jura limestone',0xd3b878,.059,.601,.083),'ashlar'));
  const granite=new Members(g,exteriorFinish(finish('Split Maritaca',0x4f625a,.136,.49,.054),'porphyry'));
  const film=new Members(g,k.foyer);
  const green=finish('Terrace planting',0x5c793e,.013,.915,.067);
  const veneer=exteriorFinish(finish('Aluminium panels',0xa6aeb4,.427,.362,.066),'aluminium');
  const pane={dark:k.dark,steel:k.alloy,clear:k.rail,door:k.foyer,lamps:k.light};
  function portal(r:Door) {
    const [a,b]=r.axis.map(point),[c,d]=r.inside.map(point);
    const w=length(a,b),h=r.height,y=r.axis[0][1];
    const f=outside(a,b,[a[0]-c[0],a[1]-c[1]]);
    for(const [p,q] of [[a,c],[b,d]]){
      const s=front(p,q);
      panel(g,s,[length(p,q),h,.158],[0,y+h*.5,0],k.alloy);
      lamp.strut(s(-length(p,q)/2,y+h-.147),s(length(p,q)/2,y+h-.147),.058);
    }
    k.slab({xz:[a,b,d,c],y:[y+h-.052,y+h+.07]},k.alloy);
    const reach=length(a,c);
    if(r.open) {
      // The walkway enters a retail gallery. Its inner doors sit behind
      // the bridge joint so that sightlines terminate inside the podium.
      const glass:Face=(u,y,z=0)=>f(u,y,z-5.8);
      entrance(g,glass,y,w-.21,3,h-.68,1.28,pane);
      panel(g,glass,[w+.32,h,.19],[0,y+h*.5,-.16],k.dark);
      panel(g,f,[w,.24,5.1],[0,y+h+.07,-3.62],k.plaster);
      for(const s of [-1,1]){
        panel(g,f,[.136,h,4.68],[s*(w/2-.046),y+h*.5,-3.58],k.stone);
        lamp.strut(f(s*w*.38,y+h-.105,-reach),f(s*w*.38,y+h-.105,-5.69),.081);
      }
    } else {
      const inside:Face=(u,y,z=0)=>f(u,y,z-reach);
      entrance(g,inside,y,w-.16,Math.max(2,Math.round(w/2.47)),h-.5,reach+1.17,pane);
      panel(g,inside,[w,h,.13],[0,y+h*.5,-.13],k.dark);
    }
    lamp.strut(f(-w/2,y+h-.113,.085),f(w/2,y+h-.113,.085),.071);
  }

  function skin(p:Plane, clearReturn=false){
    const [a,b]=p.xz as Plan, [lo,hi]=p.y, w=length(a,b);
    const tower=!p.slot.length;
    const f=tower?outside(a,b,[a[0]+b[0],a[1]+b[1]]):front(a,b);
    const left=-w/2,right=w/2, pitch=w/p.n;
    const maritaca=p.finish.includes('Maritaca'),jura=p.finish.includes('Jura');
    const lobby=p.finish.includes('office lobby'),stone=jura||maritaca;
    // The Century Avenue airlock fills the lower opening. Its clear side
    // returns retain the original grid and glazing offset.
    const arrival=p===data.planes[0];
    const m=jura?limestone:maritaca?granite:lobby||clearReturn?k.glass:p.finish.includes('upper')?k.cap:film;
    const out=maritaca?.127:jura?.086:lobby?.083:.053;
    const cuts=arrival?[{a:-2,b:12.6,lo,hi:5.024}]:p.cut.map(r=>{
      const origin=f(0,0),axis=f(1,0);
      const u=r.axis.map(([x,,z])=>(x-origin[0])*(axis[0]-origin[0])+(z-origin[2])*(axis[2]-origin[2]));
      return {a:Math.min(...u),b:Math.max(...u),lo:r.axis[0][1],hi:r.axis[0][1]+r.height};
    });
    function run(l:number,r:number,y:number,h:number){
      if(h<=y+.001||l>=r-.001)return;
      sheet(m,f,y,h,l,r,out,l-left,y,r-left,h);
      for(let i=0;i<=p.n;i++){
        const u=left+pitch*i;
        if(u<l-.002||u>r+.002)continue;
        const d=out+(lobby?.05:.016);
        const style=stone?post:trim;
        style.strut(f(u,y,d),f(u,h,d),stone?.017:lobby?.109:.066,4,stone?.018:lobby?.253:.104);
        if(lobby){
          post.strut(f(u,y,-.26),f(u,h,-.26),.083,4,.224);
          for(let j=2;j<h;j+=2.5)if(j>y)trim.strut(f(u,j,-.26),f(u,j,.081),.048);
        }
      }
      const step=stone?(maritaca?.72:1):lobby?2.5:1.714;
      for(let j=lo;j<h-.05;j+=step){
        if(j<y-.01)continue;
        (stone?post:trim).strut(f(l,j,out+.019),f(r,j,out+.019),stone?.019:.08,4,stone?.019:.139);
      }
      if(!stone&&!lobby)for(const level of [6.75,10.95,15.15,19.95,25.8]){
        if(level<h+.01&&level>y+.02){
          post.strut(f(l,level-.21,out+.082),f(r,level-.21,out+.082),.35,4,.115);
          trim.strut(f(l,level-.07,out+.166),f(r,level-.07,out+.166),.091,4,.159);
        }
      }
    }
    let u=left;
    for(const c of cuts){
      run(u,c.a,lo,hi);run(c.a,c.b,lo,c.lo);run(c.a,c.b,c.hi,hi);u=c.b;
      for(const t of [c.a,c.b]) trim.strut(f(t,c.lo,.118),f(t,c.hi,.118),.124);
    }
    run(u,right,lo,hi);
    if(!arrival)for(const r of p.cut)portal(r);
    if(lobby){
      // A second, inset plane reads as a back wall behind the suspended fins.
      const end=arrival?-2.97:right;
      sheet(film,f,lo,hi,left,end,-6.15,0,lo,end-left,hi);
      for(let j=1;j<5;j++){
        const v=left+j*w/5;
        if(v<end)trim.strut(f(v,lo,-4.365),f(v,hi,-4.365),.592,16);
        lamp.strut(f(v-2.09,hi-.28,-1.73),f(v+2.09,hi-.28,-1.73),.091);
      }
      panel(g,f,[w,.185,6.2],[0,hi-.097,-3.02],k.plaster);
    }
  }
  for(const plane of data.planes)skin(plane);
  // The two faces within the podium and the short hotel wall below 4F
  // close the office shaft without blocking its south entrance.
  const tower=[[-15.45,-27.336],[22.541,-31.872],[25.669,-29.411],[32.206,25.336],[-11.261,30.525]];
  for(const [i,j] of [[0,1],[2,3],[3,4]]){
    skin({xz:[tower[i],tower[j]],slot:[],y:[.024,25.8],finish:'split green Maritaca granite',
      n:Math.round(length(tower[i] as Point,tower[j] as Point)/1.2),cut:i===3?[data.door]:[]});
  }
  for(const [stage,volume] of data.levels.entries()){
    const [lo,hi]=volume.y,ring=volume.xz as Plan;
    const covered=new Set<number>(volume.hide);
    for(const plane of data.planes){
      const [a,b]=plane.slot;
      if(!(plane.y[0]<hi&&plane.y[1]>lo&&b!==undefined))continue;
      if(a===0&&stage<2||plane.y[0]>=lo&&plane.y[0]<hi)for(let j=a;j<b;j++)covered.add(j);
    }
    for(let i=0;i<ring.length;i++) {
      if(covered.has(i)) continue;
      const a=ring[i],b=ring[(i+1)%ring.length];
      const returnPane=stage===0?(i===36||i===39):stage===1&&(i===30||i===33);
      skin({slot:[i,i+1],y:[lo,hi],xz:[a,b],finish:stage===2?'upper':'clear',n:Math.ceil(length(a,b)/1.48),cut:[]},returnPane);
    }
    if(stage===1){
      // The bridge lands on 2F. Stop the soffit before the double-height lobby.
      const lip=ring.slice(2);
      // Return around the tall atrium, up to the rear reception gallery.
      k.slab({xz:[...lip.slice(0,-3),[-11.42,-31.96],[9.84,-34.55],
        [11.05,-46.21],[20.858,-47.426]],y:[6.15,6.75]},k.alloy);
      for(const r of data.drives){
        const [a,b]=r.axis.map(point),w=length(a,b);
        const f=front(a,b);
        for(const u of [-.38,.38]){
          lamp.strut(f(w*u,5.91,-.2),f(w*u,5.91,-8.9),.107);
        }
      }
    }
    if(stage)k.slab({xz:ring,y:[hi-.233,hi-.004]},stage===1?k.stone:k.concrete);
  }
  k.slab(data.low,k.concrete);
  for(const q of data.ring)k.slab(q,veneer);
  for(const [i,[p,r]] of data.axes.entries()){
    post.strut(p as Vec3,r as Vec3,.035);
    if(i===0)continue;
    const [a,b]=data.axes[i-1];
    for(const y of data.seams)post.strut([a[0],y,a[2]],[p[0],y,p[2]],.027);
    trim.strut(b as Vec3,r as Vec3,.139);
    lamp.strut([p[0]*1.001,30.518,p[2]*1.001],[b[0]*1.001,30.518,b[2]*1.001],.053);
  }
  for(const q of data.edges)k.slab(q,k.alloy);
  for(const q of data.lights){
    k.slab(q,k.dark);
    const [a,b,c,d]=q.xz as Plan;
    const w=length(a,b),n=Math.max(2,Math.ceil(length(a,d)/1.51));
    for(let i=0;i<=n;i++){
      const at=(x:Point,y:Point):Vec3=>[x[0]+(y[0]-x[0])*i/n,q.y[1]+.017,x[1]+(y[1]-x[1])*i/n];
      trim.strut(at(a,d),at(b,c),Math.min(.077,w*.034));
    }
  }
  const h=data.garden.y;
  k.slab({...data.garden,y:[h-.003,h+.021]},k.timber);
  for(const [a,b] of data.guards){
    const p=point(a),r=point(b);
    guardRail(g,front(p,r),length(p,r),h+.023,k.rail,k.alloy,-.125,a[1]-h);
  }
  const foliage=plantMaterial(finish('Terrace foliage',0xffffff,0,.834,.032));
  for(const q of data.plant){
    k.slab(q,k.stone);k.slab({...q,y:[q.y[1],q.y[1]+.156]},green);
    const [a,b,c,d]=q.xz;
    for(let i=0;i<11;i++){
      const h=(i+.5)/11;
      const along=(j:number)=>((a[j]+d[j])*(1-h)+(b[j]+c[j])*h)/2;
      avenueTree(g,[along(0),q.y[1]+.043,along(1),.17,.57+.17*Math.sin(2.44*i),.47,.48,.323,3],k.timber,foliage);
    }
  }
  for(const m of [granite,limestone,film])m.flush();
  return k.build();
}
