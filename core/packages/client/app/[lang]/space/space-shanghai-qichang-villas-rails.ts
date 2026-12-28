import type { Material } from 'three';
import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { interpolate, paving, sill, type Works } from './space-shanghai-qichang-villas-frame';

export function stairs(k:Works,f:Face,x:number,width:number,reach=.326) {
  const {m,box,quad}=k;
  const l=x-width*.5,r=x+width*.5;
  const rise=(sill-paving)/3;
  for(let i=0;i<3;i++) {
    const y=sill-i*rise;
    box(f,m.step,l,r,.052,y-.024,i*reach-.006,(i+1)*reach-.018);
    box(f,m.pale,l-.024,r+.024,y-.043,y,i*reach+.006,(i+1)*reach+.008);
  }
  for(const s of [-1,1]){
    const a=x+s*(width*.5+.011),b=a+s*.143;
    const p=f(a,sill+.119,0),q=f(a,paving+.134,reach*3);
    const r=f(b,paving+.134,reach*3),t=f(b,sill+.119,0);
    if(s>0)quad(m.pale,p,q,r,t);else quad(m.pale,t,r,q,p);
    for(const x of [a,b]) {
      const u=f(x,sill+.119,0),v=f(x,paving+.134,reach*3);
      if((s>0)===(x===a))quad(m.step,f(x,.035,0),f(x,.035,reach*3),v,u);
      else quad(m.step,f(x,.035,reach*3),f(x,.035,0),u,v);
    }
    k.panel(f,m.step,Math.min(a,b),Math.max(a,b),.035,paving+.134,reach*3);
  }
}

// Revolved profiles on a fixed world vertical. Phase rotates the flutes,
// keeping both the caps and the pedestals plumb on the south porticoes.
export function turned(k:Works,mat:Material,at:Vec3,
  profile:[number,number][],sides:number,fluted=false) {
  const [x,y,z]=at;
  const rows=profile.map(([rise,r],i)=>Array.from({length:sides},(_,n):Vec3=>{
    const t=n*2*Math.PI/sides;
    const u=i/(profile.length-1);
    const radius=fluted?r*(1+.127*Math.cos(5*t-18.4*u)):r;
    return [x+Math.cos(t)*radius,y+rise,z+Math.sin(t)*radius];
  }));
  for(let i=1;i<rows.length;i++)for(let j=0;j<sides;j++){
    const next=(j+1)%sides;
    k.quad(mat,rows[i-1][j],rows[i][j],rows[i][next],rows[i-1][next]);
  }
}

export function spiral(k:Works,f:Face,x:number,z:number,height:number) {
  const {m,box}=k;
  const top=sill+height;
  const profile:[number,number][]=Array.from({length:24},(_,i)=>{
    const u=i/23;
    return [.391+u*(height-.719),.122+.012*Math.sin(Math.PI*u)-.011*u];
  });
  turned(k,m.pale,f(x,sill,z),profile,19,true);
  for(const [y,d,t] of [[sill,.298,.223],[sill+.286,.071,.247],[sill+.344,.056,.196],
    [top-.332,.078,.18],[top-.26,.141,.203],[top-.13,.153,.258]]){
    box(f,m.ecru,x-t,x+t,y,y+d,z-t,z+t);
  }
  for(const y of [sill+.374,top-.301]){
    turned(k,m.pale,f(x,y,z),[[0,.153],[.044,.193],[.076,.146]],10);
  }
}

export function pickets(k:Works,f:Face,a:number,b:number,y:number,d:number,turnedSpindles=false) {
  const w=b-a,{box,m}=k;
  if (w<.12)return;
  box(f,m.oak,a,b,y+.056,y+.133,d-.046,d+.046);
  box(f,m.leaf,a-.006,b+.006,y+.92,y+1,d-.067,d+.067);
  box(f,m.oak,a,b,y+.867,y+.933,d-.045,d+.045);
  const count=Math.max(2,Math.round(w/.213));
  for(let i=1;i<count;i++) {
    const x=a+i*w/count;
    if (turnedSpindles) {
      turned(k,m.oak,f(x,y,d),[[.111,.042],[.267,.031],[.308,.049],[.397,.027],[.747,.032],[.778,.043],[.889,.034]],5);
    } else box(f,m.oak,x-.022,x+.022,y+.118,y+.904,d-.025,d+.025);
  }
}

export function drain(k:Works,f:Face,u:number,top:number,d=.076,over=.474) {
  const {m,g}=k;
  const low=f(u,.371,d),a=f(u,top-.43,d),b=f(u,top-.094,over);
  for (const [p,q] of [[low,a],[a,b],[b,f(u,top,over)],[low,f(u,.194,d+.142)]]) {
    g.beam(p,q,.112,m.iron,.112,true);
  }
  for(const t of [.058,.506,.931]) {
    const p=interpolate(low,a,t);
    g.beam([p[0],p[1]-.03,p[2]],[p[0],p[1]+.03,p[2]],.154,m.iron,.154,true);
  }
}

export function ceilingRose(k:Works,f:Face,x:number,y:number,z:number) {
  const {m,g}=k;
  g.beam(f(x,y-.07,z),f(x,y+.01,z),.41,m.brass,.41,true);
  g.beam(f(x,y-.126,z),f(x,y-.062,z),.321,m.light,.321,true);
}
