import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import type { Face } from './space-shanghai-block';
import { box } from './space-shanghai-huangpu-street-kit';
import type { AvenueKit } from './space-shanghai-huabin-street-avenue-kit';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import { lowShops } from './space-shanghai-huabin-street-terraces-plan';
import { sheet } from './space-shanghai-residential';

// Freestanding low shops alternate with the three brick blocks. The blue
// shop north of the first block is already on the bridge approach.
export function lowArcades(k:AvenueKit,font:Font) {
  const {g,finish,batch,frame,dark,coping,stone,shop,enamel}=k;
  const sky=batch(finish('Blue render',0x91b2d2,.016,.872,.039));
  const bronze=batch(finish('Bronze shop frames',0xad8461,.348,.437,.068));
  const white=batch(finish('White render',0xdddcd2,.026,.823,.047));
  const wine=batch(finish('Claret sign',0x713c42,.037,.674,.161));
  const awning=batch(finish('Crimson canvas',0x9e4657,.012,.891,.064));
  const gold=batch(finish('Ochre letters',0xe5c58c,.197,.471,.712));
  for(const [index,t] of lowShops.entries()) {
    const {width:w,depth:d,height:h,style}=t, f=k.face(t);
    const blue=style==='blue', pale=style==='white', gym=style==='black';
    const base=gym ? dark : stone,trim=blue ? bronze : gym ? dark : frame;
    const top=blue ? sky : pale ? white : dark;
    const r=w/2,head=blue ? 3.426 : 3.757,corn=h-(blue ? .957 : .452);
    box(base,f,0,(head-.227)/2,-d/2,w,head+.227,d);
    box(top,f,0,(head+corn)/2,-d/2+.1215,w-.204,corn-head,d-.243);
    box(top,f,0,corn+.103,.295-d/2,w+1.862,.213,d+1.763);
    box(gym?dark:frame,f,0,corn+.233,.279-d/2,w+1.907,.069,d+1.862);
    box(top,f,0,(corn+.229+h)/2,-d/2,w-.894,h-corn-.229,d-.926);
    box(trim,f,0,head+.046,.006,w+.217,.154,.413);
    const n=blue ? 3 : 4,step=w/n;
    for(let j=0;j<n;j++){
      const u=-r+step*(j+.5),door=blue ? j===1 : gym ? j===1 || j===2 : j%2===0;
      const left=u-step/2+.093,right=u+step/2-.093;
      if(door)k.entrance(f,u,.112,head-.145,2.261,.086,index*7+j,trim);
      for(const s of [-1,1]){
        const l=s<0 ? left : u+(door ? 1.258 : 0),a=s<0 ? u-(door ? 1.258 : 0) : right;
        sheet(shop,f,.19,head-.097,l,a,.061,index*12+j*3,0,index*12+j*3+2,1);
        for(const y of [.212,head-.739])box(trim,f,(l+a)/2,y,.094,a-l,.065,.081);
        for(let m=0;m<(door?2:3);m++) {
          const x=l+m*(a-l)/(door?2:3);
          box(trim,f,x,head/2,.105,.056,head-.205,.096);
        }
      }
      box(trim,f,left-.081,head/2,.079,.132,head,.194);
      if(pale||blue) {
        const ww=step*(blue?.421:.744), y=blue?head+.884:head+.338;
        k.window(f,u,y,y+(blue?.523:.851),ww,.011,blue?2:4,j*3,dark);
      }
    }
    for(const s of [-1,1]) {
      const side:Face=(a,y,e=0)=>f(s*(r+e),y,-d/2-s*a);
      if(pale&&s>0) {
        // Silver rolling shutter and vent grille on the north return.
        box(frame,side,1.32,1.764,.079,6.51,3.454,.154);
        for(let j=0;j<24;j++)sheet(dark,side,.14+j*.139,.164+j*.139,-1.852,4.499,.172);
        for(let j=0;j<26;j++)box(coping,side,-1.782+j*.239,4.416,.042,.081,.733,.108);
      } else {
        for(let j=0;j<3;j++)k.window(side,(j-1)*3.972,.936,3.031,2.276,.056,2,j*2,trim);
        for(let j=0;j<7;j++)sheet(trim,side,head+.183+j*.141,head+.243+j*.141,-d*.446,d*.447,-.074);
      }
      box(trim,side,0,head-.066,.03,d-.021,.142,.213);
    }
    const rear:Face=(a,y,e=0)=>f(-a,y,-d-e);
    for(let j=0;j<5;j++){
      const x=w*((j+.5)/5-.5);
      if(j===2)k.entrance(rear,x,.12,2.911,1.938,.043,index*4,trim);
      else k.window(rear,x,1.17,2.88,2.397,.034,2,j*4,trim);
    }
    if(blue) {
      // Short blue canopy on tension rods below the slot windows.
      box(sky,f,0,3.579,.79,w*.573,.123,1.956);
      for(const x of [-4.695,4.695])frame.strut(f(x,3.617,1.612),f(x,4.96,-.072),.041);
      for(let j=-2;j<=2;j++)sheet(dark,f,h-.357,h-.228,j*3.22-1.169,j*3.22+1.169,-.437);
    } else if(gym) {
      box(dark,f,0,4.469,.156,w+.191,1.412,.357);
      printSign(g,f,font,'JZ',[-3.156,4.586,.356],1.104,.549,gold.material);
      printSign(g,f,font,'FITNESS',[.28,4.58,.356],4.994,.554,enamel.material);
    } else if(style==='wine') {
      box(wine,f,-r+3.522,4.474,.185,7.05,1.259,.433);
      paintedLetters(g,font,f,'烟酒商店',-r+3.762,4.505,.429,.539,gold);
      const a=-r+.021,b=a+7.063;
      awning.quad(f(b,3.372,1.092),f(b,3.811,.115),f(a,3.811,.115),f(a,3.372,1.092));
      box(awning,f,a+3.528,3.288,1.081,7.063,.197,.061);
      box(dark,f,r-3.172,4.489,.116,6.299,1.342,.387);
      paintedLetters(g,font,f,'秀影',r-4.929,4.552,.331,.634,enamel);
      printSign(g,f,font,'XiuYing',[r-2.571,4.552,.331],2.202,.427,enamel.material,.19);
      for(let i=0;i<3;i++) {
        const x=-3.713+i*3.215;
        k.window(f,x,3.956,4.999,2.955,.019,3,i*4);
      }
    }
  }
}
