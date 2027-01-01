import { printSign } from './space-bund-chen-square-inscriptions';
import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import {
  canopyPosts, clubApron, clubDoor, clubFloor, clubKey, clubPlan, clubTop, galleryWall,
} from './space-shanghai-banks31-nanmatou-dongjiang-plan';
import { northFront } from './space-shanghai-banks31-nanmatou-dongjiang-front';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { cycleShop, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import type { Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

export const dongjiangSite:ShanghaiSite={
  key:clubKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(73,-8),'Dongjiang river rooms').palette();
    const facade=stations(p,nanzhanAxis);
    const {slab,point,box}=facade;
    p.surface('glazed','glazing',0x47646e,.441,.223,.072);
    p.surface('screen','glazing',0x30545b,.439,.267,.038);
    p.surface('river-frame','aluminium',0x364848,.417,.454,.018);
    p.surface('tile','enamel',0x8e4738,.093,.554);
    p.paint('door-metal',0xb49057,.57,.347,.095);
    p.paint('sconce',0xffe4ad,.099,.419,1.621);

    slab('precast',clubPlan,clubTop);
    slab('granite-pavers',clubApron,clubFloor);
    slab('river-frame',[[147.921,.932],[147.921,1.245],[69.214,4.132],
      [-.938,5.58],[-.938,5.242],[69.214,3.824]],-.661);
    // Keep the recess open at pedestrian level. Above it, the wall steps
    // back into line with the dining rooms overlooking the running path.
    box('shell',clubDoor,-1.538,7.688,11.827,2.466,8.741);
    northFront(p,facade);
    {
      const a=75.065,b=146.113,w=b-a;
      box('river-frame',(a+b)/2,-.262,-.183,w,.173,.654);
      box('door-metal',(a+b)/2,-.128,.161,w,.174,.066);
    }
    function riverGlazing(a:number,b:number,h:number,t:number,n:number) {
      const w=(b-a)/n,half=(b-a)/2;
      box('river-frame',a+half,-.255,h+t/2,w*n,.139,t+.142);
      for (let i=0;i<n;i++) {
        const u=a+(i+.5)*w;
        box((i+Math.floor(h))%4?'glazed':'screen',u,-.167,h+t/2,w-.136,.071,t-.037);
        box('river-frame',u,-.104,h+t*.47,.068,.095,t*.942);
        box('river-frame',u,-.083,h+t*.803,w-.097,.096,.065);
        if ((i+Math.round(h))%7===3)
          box('honey',u,-.057,h+t*.883,w-.236,.029,t*.123);
      }
      for (let i=0;i<=n;i++) {
        const u=a+i*w;
        if (i%3===0) {
          box('shell',u,-.109,h+t/2,.466,.448,t+.629);
          box('door-metal',u,.116,h+t/2,.16,.071,t+.536);
        } else box('river-frame',u,-.121,h+t/2,.084,.179,t+.151);
      }
      box('shell',a+half,-.023,h+t+.214,w*n+.54,.739,.353);
      box('river-frame',a+half,.338,h+t+.289,w*n+.582,.124,.151);
    }
    for (const [i,h] of [.326,4.245,8.233].entries()) {
      const t=i===0?2.723:3.033;
      riverGlazing(75.394,145.484,h,t,24);
      if (i) riverGlazing(63.604,74.696,h,t,4);
    }
    // Aluminium bookends, closed stair cores and deep corner returns.
    for (const end of [-1,1]) {
      const x=end===-1?.185:146.141;
      for (const h of [.369,4.272,8.24]) {
        box('river-frame',x+end*.026,-5.732,h+1.394,.146,9.736,2.939);
        for (let i=0;i<5;i++)
          box('glazed',x+end*.111,-1.883-1.92*i,h+1.399,.055,1.816,2.795);
        box('shell',x+end*.2,-8.45,h+3.095,.647,16.813,.272);
        box('river-frame',x+end*.511,-8.45,h+3.131,.141,16.71,.154);
        for (let j=0;j<5;j++)
          box('river-frame',x+end*.049,-13.134,h+1.134+.129*j,.17,3.179,.068);
      }
      for (const v of [-.908,-6.602,-10.612,-16.34])
        box('shell',x+end*.107,v,5.721,.291,.389,12.688);
    }
    for (const u of [6.53,25.64,52.087,83.295,106.543,133.941]) {
      box('river-frame',u,galleryWall-.009,10.178,15.217,.136,2.284);
      for (let i=-3;i<=3;i++)
        box('glazed',u+2.163*i,galleryWall-.104,10.173,2.012,.11,2.134);
    }
    // A pair of entrance doors beneath a bronze-edged marquee. Its
    // shallow piers leave a clear route between shop and clubhouse.
    const c=clubDoor;
    box('river-frame',c,-2.716,1.342,11.606,.196,3.714);
    for (let i=-4;i<=4;i++) {
      const u=c+i*1.253;
      box('glazed',u,-2.593,1.337,1.17,.092,3.589);
      box('river-frame',u,-2.509,2.47,1.182,.102,.073);
      box('shell',u,-2.532,.723,1.152,.025,.065);
      box('door-metal',u,-2.528,.804,1.152,.026,.025);
      if (Math.abs(i)===1||Math.abs(i)===2) {
        const dir=i%2===0?-Math.sign(i):Math.sign(i);
        box('door-metal',u+dir*.504,-2.432,.873,.052,.092,1.273);
        for (const y of [.365,1.382]) box('door-metal',u+dir*.504,-2.503,y,.056,.18,.058);
      }
    }
    for (const end of [-1,1]) {
      for (let j=0;j<12;j++)
        box('river-frame',c+end*1.879,-2.193+j*.109,clubFloor+.009,2.498,.071,.024);
      const x=c+end*5.911;
      box('river-frame',x,-1.459,1.463,.182,.239,1.75);
      box('sconce',x-end*.086,-1.459,1.487,.094,.172,1.368);
    }
    for (const u of canopyPosts) {
      box('river-frame',u,2.591,1.136,.34,.34,4.138);
      box('precast',u,2.591,-.258,.407,.407,.606);
      box('door-metal',u,2.591,.098,.436,.437,.12);
    }
    box('shell',c,.439,3.214,12.018,5.918,.254);
    box('river-frame',c,3.343,3.542,12.117,.35,.951);
    box('door-metal',c,3.513,3.115,12.177,.129,.092);
    for (const x of [-5.927,5.927]) box('river-frame',c+x,.283,3.431,.238,5.896,.695);
    for (let i=-3;i<=3;i++)
      box('sconce',c+i*1.421,.737,3.086,.081,4.142,.044);
    const fascia:Face=(u,y,v=0)=>{
      const [x,z]=point(c+u,v);
      return p.point(x,y,z);
    };
    printSign(p.g,fascia,font,'上海东江体育俱乐部',[0,3.594,3.533],7.223,.542,p.finishMaterial('sconce'));

    // Offset roof suites, two screened plant rooms and a low-standing
    // perimeter parapet track the breaks in the long aerial roof line.
    const top=clubTop;
    box('river-frame',73.158,-8.53,top+.08,146.202,16.696,.205);
    for (const v of [-16.68,-.292])
      box('shell',73.163,v,top+.351,146.218,.202,.726);
    for (const x of [.125,146.177]) box('shell',x,-8.504,top+.34,.192,16.24,.718);
    for (const [a,b,depth] of [[1.145,46.728,13.15],[48.73,84.648,9.226]]) {
      const u=(a+b)/2,w=b-a,v=-15.464+depth/2;
      box('shell',u,v,top+1.808,w,depth,3.417);
      for (const side of [-1,1]) {
        const z=v+side*depth/2;
        box('river-frame',u,z,top+1.721,w-.641,.176,2.507);
        const n=Math.round(w/2.113);
        for (let i=0;i<n;i++)
          box('screen',a+(i+.5)*(w-.834)/n+.417,z+side*.109,top+1.725,(w-.834)/n-.112,.075,2.32);
        box('shell',u,z,top+3.435,w+.971,.948,.222);
      }
      box(a<10?'tile':'river-frame',u,v,top+3.624,w+.414,depth+.837,.248);
      for (const x of [a+3.2,b-2.044]) {
        box('river-frame',x,v,top+4.101,2.984,4.364,.793);
        for (let i=-4;i<=4;i++) box('precast',x,v+.459*i,top+4.501,2.992,.133,.092);
      }
    }
    for (const x of [88.208,137.615]) {
      box('precast',x,-9.059,top+1.748,6.142,3.228,3.196);
      box('shell',x,-9.043,top+3.377,6.372,3.48,.219);
      for (let j=-3;j<=3;j++) box('river-frame',x,-7.424,top+1.891+j*.179,4.334,.158,.107);
    }
    box('precast',112.892,-9.184,top+.814,43.896,1.034,.825);
    for (let j=0;j<8;j++) {
      const x=94.313+j*5.035;
      box('river-frame',x,-6.898,top+.73,3.261,3.382,1.228);
      for (let k=-2;k<=2;k++) box('precast',x,-6.884+k*.578,top+1.359,3.118,.143,.11);
    }
    return p.finish();
  },
};
