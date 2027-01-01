import type { Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { wireNet } from './space-shanghai-tennis';
import { bundAngle,bundOrigin,financeA } from './space-shanghai-banks31-jiangnan-haiwaitan-plan';
import { fenceLines,netSpan,sportsKey,tennis,tennisFrame } from './space-shanghai-banks31-jiangnan-haiwaitan-square-plan';
import { footing, signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';

// Blue-green practice court, with just a single set of side lines,
// service lines and a sagging net. Sized from the light markings rather
// than the standard double-court apron, which would cover the plaza.
// https://mt1.google.com/vt/lyrs=s&z=20&x=878094&y=428570
export const binfenTennis:ShanghaiSite={
  key:sportsKey,ways:[],requires:[financeA],
  build(lots,material,_font,roads) {
    const k=landscape('Binfen NE tennis',bundOrigin,bundAngle,lots,material,roads);
    const {box,paint,steel,light,paving,granite}=k;
    const f=tennisFrame;
    const mat=paint('Outer pad',0x336864,.067,.847,.137,'tarmac');
    const field=paint('Playing pad',0x1e5660,.083,.868,.093,'tarmac');
    const chalk=paint('White lines',0xe2e4df,.077,.72,.178);
    const mesh=paint('Perimeter',0x345955,.297,.572,.077);
    wireNet(mesh.material);
    const {w,d}=tennis;
    box(mat,0,-.079,0,w,.124,d,f);
    const a=11.885,b=4.115;
    box(field,0,-.027,0,2*a,.046,2*b,f);
    for(const s of signs) {
      for(const x of [a,6.4])box(chalk,x*s,.019,0,.077,.026,2*b+.092,f);
      box(chalk,0,.024,b*s,2*a,.028,.079,f);
      box(chalk,s*(a-.162),.017,0,.248,.022,.102,f);
    }
    box(chalk,0,.022,0,12.793,.029,.064,f);
    // Low centre tape and two side posts. The actual fence breaks
    // share the same metre stations as the ground blockers.
    const tape=(i:number)=>.937+.159*(i/8)**2;
    const net=(i:number,low=false)=>f(0,low?.089:tape(i),netSpan*i/8);
    for(let i=-8;i<8;i++) {
      mesh.quad(net(i,true),net(i),net(i+1),net(i+1,true),netSpan*i/8,0,netSpan*(i+1)/8,tape(i));
      chalk.strut(net(i),net(i+1),.057);
    }
    for(const s of signs) {
      box(steel,0,.554,s*netSpan,.149,1.193,.129,f);
      box(chalk,0,1.156,s*netSpan,.173,.095,.155,f);
    }
    box(chalk,0,.502,0,.074,.937,.044,f);
    for(const [x,z,u,v] of fenceLines) {
      const length=Math.hypot(u-x,v-z),n=Math.ceil(length/3.021);
      const at=(i:number,y:number)=>f(x+(u-x)*i/n,y,z+(v-z)*i/n);
      mesh.quad(at(0,.157),at(0,3.959),at(n,3.959),at(n,.157),0,0,length,3.8);
      for(const h of [.147,1.157,3.967])steel.strut(at(0,h),at(n,h),.061);
      granite.strut(at(0,.039),at(n,.039),.221,4,.157);
      for(let i=0;i<n;i++) {
        steel.strut(at(i,footing),at(i,4.044),.112,6);
        granite.strut(at(i,-.112),at(i,.387),.247,8);
      }
    }
    for(const s of signs)for(const t of signs) {
      const x=s*w*.257,z=t*d*.5;
      box(steel,x,2.494,z,.113,5.259,.149,f);
      box(steel,x,5.099,z-.212*t,.653,.229,.719,f);
      box(light,x,4.971,z-.326*t,.592,.072,.499,f);
    }
    const at=(x:number,z:number):Point=>{const [u,,v]=f(x,0,z);return [u,v];};
    for(const s of signs) {
      const p=at(s*13.094,6.351);
      box(paving,s*13.094,.048,6.328,1.931,.122,1.428,f);
      for(const t of signs)box(steel,13.094*s+.996*t,.976,5.671,.103,2.228,.115,f);
      k.slope(granite,[at(s*13.094+.957,7.027),at(s*13.094-.957,7.027)],.094,.551);
      k.strip(paving,[p,at(s*13.094,11.356)],1.87,-.031);
    }
    return k.build();
  },
};
