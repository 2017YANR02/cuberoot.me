import type { Face, Plan } from './space-shanghai-block';
import { cos, main, middle, PI, side, signs, sin, type Kit, type Mat } from './space-shanghai-bund-27-gallery-kit';

// The 2010 visit by a former Jardine employee describes two framed
// portraits above the hearths. Use original, non-identifying tonal shapes.
// https://www.adam-williams.net/2010/12/03/a-visit-to-number-27-the-bund-shanghai/
function painting(k:Kit,f:Face,s:number) {
  const {m,rect,frame,tri}=k;
  const center=2.442;
  k.trim(f,0,center,.062,1.549,1.812,.069,m.shadow);
  frame(f,0,center,.127,1.536,1.8,.068,.087,m.gold);
  frame(f,0,center,.13,1.392,1.656,.051,.032,m.base);
  frame(f,0,center,.13,1.329,1.593,.04,.028,m.gold);
  rect(f,0,center,.136,1.279,1.542,s>0?m.hide:m.leaf);
  const p=(u:number,v:number,z:number)=>f(u*s,center+v,.136+z*.002);
  function field(poly:Plan,mat:Mat,z:number){
    const u=poly.reduce((r,q)=>r+q[0],0)/poly.length,v=poly.reduce((r,q)=>r+q[1],0)/poly.length;
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length];
      const q=p(u,v,z),r=p(...a,z),t=p(...b,z);
      if(s*((a[0]-u)*(b[1]-v)-(a[1]-v)*(b[0]-u))>0)tri(mat,q,r,t);
      else tri(mat,q,t,r);
    }
  }
  const oval=(x:number,y:number,w:number,h:number,z:number,mat:Mat)=>{
    field(Array.from({length:14},(_,i)=>[x+w*cos(i*PI/7),y+h*sin(i*PI/7)]),mat,z);
  };
  oval(-.161,.157,.428,.552,1,s>0?m.walnut:m.shadow);
  field([[-.571,-.767],[-.511,-.377],[-.39,-.169],[-.136,-.061],[.103,-.047],
    [.336,-.125],[.489,-.246],[.562,-.767]],s>0?m.soot:m.noir,2);
  field([[-.171,-.03],[.168,-.049],[.165,-.239],[.053,-.414],[-.147,-.178]],m.coving,3);
  field([[-.318,-.133],[-.178,-.051],[.076,-.512],[.113,-.687]],m.walnut,4);
  field([[.123,-.079],[.26,-.146],[.068,-.615],[.036,-.445]],m.shadow,4);
  field([[-.071,-.076],[.049,-.097],[.146,-.066],[.056,-.184],[.034,-.352],[-.05,-.172]],m.hide,5);
  const z=s>0?.102:0;
  oval(-.041,.232,.217,.274+z*.331,6,s>0?m.base:m.coving);
  field([[-.196,.387],[.047,.462],[.166,.309],[.127,.161],[.157,.092],[.071,-.046],
    [-.086,-.015],[-.174,.091]],m.grain,7);
  field([[-.049,.398],[.057,.371],[.144,.29],[.081,.128],[.132,.089],[.071,.007],
    [-.089,.047],[-.107,.187]],m.polish,8);
  field([[-.216,.325],[-.112,.461],[.082,.458],[.176,.337],[-.056,.386],[-.153,.188]],s>0?m.walnut:m.base,9);
  field([[.028,.359],[.102,.307],[.048,.237],[.002,.303]],m.gold,10);
  oval(-.168,.179,.043,.067,11,m.grain);
  frame(f,0,center,.147,1.251,1.509,.012,.013,m.base);
}

function fireplace(k:Kit,s:number) {
  const {m,rect,trim,rail,lathe}=k;
  const f=side(s*main,middle);
  // Black margins, white marble slips, a recessed cold grate and a
  // projecting stone hearth. The decorative wall boards end behind it.
  trim(f,0,.032,.012,2.271,.074,.829,m.noir,true);
  trim(f,0,.058,.291,2.096,.041,.507,m.marble,true);
  trim(f,0,.611,.043,2.017,1.147,.193,m.noir);
  trim(f,0,.544,.219,1.164,.935,.057,m.soot);
  rect(f,0,.521,.28,.957,.833,m.noir);
  for(const u of signs){
    const x=u*.781;
    trim(f,x,.589,.195,.374,1.085,.153,m.marble);
    trim(f,x,.976,.291,.403,.179,.146,m.marble);
    trim(f,x,.237,.317,.424,.307,.116,m.marble);
    trim(f,x,.403,.318,.396,.067,.134,m.noir);
    trim(f,x,.934,.312,.396,.064,.128,m.noir);
    for(let i=-2;i<=2;i++)trim(f,x+.055*i,.676,.333,.032,.462,.037,m.marble);
    for(const [v,b,h] of [[.524,.076,.951],[.577,.048,.937],[.956,.053,1.036]])
      trim(f,u*v,.544,.214,b,h,.142,v===.577?m.marble:m.noir);
    k.frame(f,x,1.061,.422,.238,.179,.028,.028,m.noir);
    k.frame(f,x,1.061,.428,.16,.122,.019,.019,m.marble);
  }
  for(const [h,w,t,d,mat] of [[.943,1.077,.056,.312,m.noir],[1.067,1.191,.191,.359,m.marble],
    [1.181,2.037,.068,.443,m.marble],[1.244,2.087,.069,.472,m.noir],
    [1.318,2.214,.091,.53,m.marble],[1.382,2.256,.051,.564,m.noir]] as const)
    trim(f,0,h,.013,w,t,d-.013,mat);
  // Individual fire bars, returned end rails and turned brass firedogs.
  trim(f,0,.177,.278,.848,.076,.307,m.soot,true);
  for(const h of [.201,.336])trim(f,0,h,.539,.819,.023,.031,m.base,true);
  for(let j=-4;j<=4;j++)
    rail([f(j*.081,.204,.327),f(j*.081,.202,.527),f(j*.081,.356,.582)],.011,m.soot,4);
  for(const t of signs){
    const x=t*.427;
    lathe(f,x,.604,[[.069,.067],[.067,.114],[.033,.161],[.023,.319],[.046,.343],
      [.027,.369],[.059,.419],[.044,.461],[0,.49]],m.base,8);
    lathe(f,x,.604,[[.025,.371],[.061,.422],[.045,.465],[0,.495]],m.gold,8);
    rail([f(x,.206,.596),f(x,.203,.301)],.019,m.soot);
  }
  painting(k,f,s);
}

export function fireplaces(k:Kit) {
  for(const s of signs)fireplace(k,s);
}
