import type { Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Reception } from './space-shanghai-banks31-jiangnan-jumen-kit';
import { signs } from './space-shanghai-banks31-jiangnan-kit';

// The centre of the spreading fanlight is a second round window above
// a shallow bronze vestibule. The circular sides sit inside the jambs.
// https://www.quanhuaoffice.com/images/hpq/puxishibo02.jpg
export function revolvingDoor(k:Reception,f:Face,bronze:Members) {
  const {box,ivory,reveal,dark,glass,gold,light}=k;
  const radius=1.767,h=3.166;
  sheet(dark,f,.018,5.081,-3.563,3.563,.069);
  k.arched(f,glass,0,5.078,7.128,2.993,.119);
  for(const s of signs) {
    box(ivory,s*3.961,3.246,.256,.798,6.621,.462,f);
    box(bronze,s*3.428,2.548,.177,.286,5.124,.39,f);
    box(bronze,s*2.571,3.161,.184,1.774,.437,.431,f);
    box(gold,s*2.614,4.96,.188,1.817,.208,.448,f);
    box(reveal,s*4.041,2.582,.553,.691,.431,.093,f);
    for(const y of [.191,3.494]) {
      const t=y<1?2.734:4.823,x=s*2.694;
      sheet(glass,f,y,t,x-.653,x+.653,.242);
      const n=y<1?4:2;
      for(let i=0;i<n;i++) {
        const v=y+(t-y)*i/n,w=v+(t-y)/n;
        bronze.strut(f(x-.61,v,.276),f(x+.61,w,.276),.071);
        bronze.strut(f(x-.61,w,.276),f(x+.61,v,.276),.071);
        gold.strut(f(x-.639,v,.302),f(x+.639,v,.302),.058);
      }
      for(const d of [-.68,.68])box(bronze,x+d,(y+t)/2,.297,.099,t-y,.168,f);
    }
  }
  const wheel=(a:number,r:number,v=.427)=>f(Math.sin(a)*r,5.028+Math.cos(a)*r,v);
  for(let j=0;j<32;j++) {
    const a=j*Math.PI/16,b=(j+1)*Math.PI/16;
    const p=(r:number,v?:number)=>wheel(a,r,v),q=(r:number,v?:number)=>wheel(b,r,v);
    glass.triangle(f(0,5.028,.324),q(1.277,.324),p(1.277,.324));
    for(const [r,t] of [[.136,.265],[.916,1.035],[1.223,1.461]])bronze.quad(p(r),q(r),q(t),p(t));
    if(j%2===0)gold.strut(p(.121),p(.943),.047);
    if(j<8||j>=24) {
      const ring=(t:number,x:number)=>f(Math.sin(t)*3.542*x,5.076+Math.cos(t)*2.988*x,.286);
      bronze.quad(ring(a,.957),ring(b,.957),ring(b,1.063),ring(a,1.063));
      if(j%2===0)bronze.strut(p(1.416,.296),ring(a,.974),.067);
    }
  }
  // Return the curved glazing to the wall while leaving a flat pair
  // of doors at the front. The recess ends at the solid building line.
  const angle=.654;
  for(const s of signs) {
    const p=(t:number,y:number,d=0)=>f(s*(radius+d)*Math.sin(t),y,.16+(radius+d)*Math.cos(t));
    for(let j=0;j<6;j++) {
      const a=angle+(Math.PI/2-angle)*(j+(s>0?0:1))/6;
      const b=a+s*(Math.PI/2-angle)/6;
      glass.quad(p(a,.087),p(b,.087),p(b,h),p(a,h));
      for(const [y,t] of [[.048,.181],[h-.181,h+.111],[h+.091,h+.381]])
        bronze.quad(p(a,y,.071),p(b,y,.071),p(b,t,.071),p(a,t,.071));
      bronze.strut(p(a,.133,.035),p(a,h,.035),.081);
      dark.triangle(f(0,h,.167),p(b,h),p(a,h));
    }
    const u=s*radius*Math.sin(angle);
    box(bronze,u,1.483,1.662,.276,3.238,.389,f);
    for(const y of [.165,h-.194])box(gold,u,y,1.693,.332,.296,.483,f);
    sheet(glass,f,.049,h,s*.433-.417,s*.433+.417,1.174);
    box(gold,s*.086,1.262,1.283,.066,.792,.104,f);
  }
  box(dark,0,1.526,1.119,2.166,3.209,.086,f);
  box(bronze,0,h+.132,1.731,2.461,.497,.329,f);
  box(light,0,h-.136,1.617,1.911,.072,.21,f);
  box(reveal,0,-.157,1.162,4.316,.253,2.282,f);
}
