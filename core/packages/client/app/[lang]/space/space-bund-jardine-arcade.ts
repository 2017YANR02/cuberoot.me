import type { Face, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { cornerPortal, mainPortal } from './space-bund-jardine-portal';
import { leaf, seq, shifted, signs, type Kit } from './space-bund-jardine-kit';

const spring=6.25, r=1.534;

function pier(k:Kit,f:Face,l:number,h:number,seed:number,dressed:boolean,lit:boolean) {
  const {m,rect,lip}=k;
  const w=h-l,x=(l+h)/2;
  const lamp:Point|undefined=lit?[x,4.08]:undefined;
  const quad:Kit['quad']=(face,mat,a,b,c,d)=>k.quad(face,mat,a,b,c,d,lamp);
  rect(f,x,2.896,-.058,w,6.708,m.shadow);
  lip(f,x,.067,.081,w,.998,.165,m.rock);
  lip(f,x,.601,.116,w,.142,.207,m.warm);
  const rows=8,p=(spring-.672)/rows;
  for(const j of seq(rows)) {
    const y=.672+p*j, z=.103+.021*Math.sin(seed*21+j*74);
    const c=(j*7+seed)%5<2?m.warm:m.rock;
    if(!dressed){
      lip(f,x,y+p*.5,z,w,p-.036,z+.069,c);
      continue;
    }
    // The tool-dressed vertical margins sit behind the irregular, split
    // faces. Alternate a long course and a staggered two-block course.
    const edges=(j+seed)%3===1 || w>2.85?[l,x+Math.sin(seed+j)*.18,h]:[l,h];
    for(let i=0;i<edges.length-1;i++){
      const a=edges[i]+.005,b=edges[i+1]-.005,bevel=.061;
      const d=z+.071+.027*Math.sin(j*43+i+seed*2),e=d+.021*Math.cos(j+i*7);
      const bot=y+.015,top=y+p-.018;
      quad(f,c,[a,bot,z],[b,bot,z],[b-bevel,bot+.096,d],[a+bevel,bot+.104,e]);
      quad(f,c,[a+bevel,bot+.104,e],[b-bevel,bot+.096,d],[b-bevel,top-.114,e],[a+bevel,top-.089,d]);
      quad(f,c,[a+bevel,top-.089,d],[b-bevel,top-.114,e],[b,top,z],[a,top,z]);
      quad(f,c,[a,bot,z],[a+bevel,bot+.104,e],[a+bevel,top-.089,d],[a,top,z]);
      quad(f,c,[b-bevel,bot+.096,d],[b,bot,z],[b,top,z],[b-bevel,top-.114,e]);
      quad(f,m.shadow,[a,bot,-.059],[b,bot,-.059],[b,bot,z],[a,bot,z]);
      quad(f,c,[a,top,z],[b,top,z],[b,top,-.059],[a,top,-.059]);
      for(const side of signs){
        const u=side<0?a:b,front=side<0?z:-.059,back=side<0?-.059:z;
        quad(f,c,[u,bot,back],[u,bot,front],[u,top,front],[u,top,back]);
      }
    }
  }
}

// Below the cartouche the carved ram's head and curled acanthus are
// read from beneath the arch. Keep the central ridge and the two coils
// in relief, with a continuous stone backing on the central voussoir.
function ram(k:Kit,f:Face) {
  const {m,section,quad,ring}=k;
  section(f,[[-.428,8.728],[.428,8.728],[.339,8.196],[.137,7.853],
    [-.137,7.853],[-.339,8.196]],.377,.249,m.warm);
  for(const s of signs) {
    const coil:Point[]=[[.109,8.492],[.43,8.583],[.737,8.544],[.945,8.412],[1.053,8.237],
      [1.065,8.052],[.953,7.864],[.727,7.754],[.552,7.792],[.445,7.947],[.518,8.084],
      [.64,8.079],[.728,7.964],[.835,8.047],[.812,8.2],[.69,8.269],[.357,8.307],[.183,8.274]];
    section(f,coil.map(([x,y])=>[x*s,y]),.329,.309,m.edge);
    ring(f,s*.611,7.962,.641,.104,.047,m.warm,.127,8);
    for(const i of seq(3))
      section(f,leaf(s*(.401+i*.127),8.034+i*.086,s*(1.183+i*.133),.154,.672),
        .371+.041*i,.182,m.warm);
    const ridge=(b:number,t:number,l:number,r:number,depth:number,tip:number)=>{
      const a:Vec3=[s*l,b,.593],c:Vec3=[s*r,t,.593];
      const u:Vec3=[0,b,depth],v:Vec3=[0,t,tip];
      const p:Vec3=[s*l*.62,b,depth-.033],q:Vec3=[s*r*.62,t,tip-.033];
      if(s>0){
        quad(f,m.edge,u,p,q,v);
        quad(f,m.column,p,a,c,q);
      }else{
        quad(f,m.edge,p,u,v,q);
        quad(f,m.column,a,p,q,c);
      }
    };
    ridge(7.853,7.938,.116,.139,.611,.844);
    ridge(7.938,8.022,.139,.157,.844,.865);
    ridge(8.022,8.239,.157,.218,.865,.806);
    ridge(8.239,8.479,.218,.201,.806,.752);
    section(f,leaf(s*.122,8.168,s*1.182,.072,.181),.642,.087,m.warm);
  }
}

function arch(k:Kit,f:Face,w:number,depth:number,main:boolean,plain:boolean) {
  const {m,quad,section,lip}=k;
  const n=plain?11:13;
  const radial=(i:number,radius:number):Point=>{
    const a=Math.PI*(i/n-.5);
    return [Math.sin(a)*radius,spring+Math.cos(a)*radius];
  };
  for(const i of seq(n)){
    const a=radial(i,r),b=radial(i+1,r);
    const u=w*(i/n-.5),v=u+w/n;
    quad(f,m.rock,[...a,-.058],[...b,-.058],[v,8.94,-.058],[u,8.94,-.058]);
    quad(f,m.shadow,[...a,depth],[...b,depth],[...b,-.058],[...a,-.058]);
    const key=i===(n-1)/2,proud=key?.339:.15+.026*Math.sin(i*17);
    const size=key?2.516:2.261+.029*Math.cos(i*17);
    section(f,[radial(i+.014,r-.014),radial(i+1-.014,r-.014),
      radial(i+1-.014,size),radial(i+.014,size)],-.072,proud+.072,key?m.edge:i%2?m.rock:m.warm);
  }
  for(const s of signs){
    const u=s*r;
    section(f,[[u,spring],[s*w/2,spring],[s*w/2,8.94]],-.058,0,m.rock);
    if(!plain)for(const j of seq(3)){
      const lo=spring+.023+.684*j,hi=lo+.638;
      const end=(y:number)=>s*Math.sqrt(2.192**2-(y-spring)**2);
      const outside=s*(w/2-.004);
      section(f,[[outside,lo],[end(lo),lo],[end(hi),hi],[outside,hi]],-.081,.166,j===1?m.warm:m.rock);
    }
    quad(f,m.warm,[u,.21,s<0?-.058:depth],[u,.21,s<0?depth:-.058],
      [u,spring,s<0?depth:-.058],[u,spring,s<0?-.058:depth]);
  }
  if(!plain){
    for(const s of signs)
      section(f,[[s*.057,7.743],[s*.114,7.74],[s*.229,8.688],[s*.124,8.688]],.303,.103,m.warm);
    lip(f,0,8.731,.454,.693,.138,.501,m.edge);
  }
  if(main)ram(k,f);
}

function lunette(k:Kit,f:Face,z:number,corner:boolean,main:boolean,n:number) {
  const {m,section,rect,lip,quad}=k;
  const start=corner?5.14:4.396;
  const arc=seq(n+1).map((i):Point=>{
    const a=Math.PI*(i/n-.5);
    return [r*Math.sin(a),spring+r*Math.cos(a)];
  });
  const profile:Point[]=[[-r,start],...arc,[r,start]];
  section(f,profile,z,0,main?m.clear:m.window[1]);
  if(main){
    section(f,profile,z-.127,0,m.display);
    for(const i of seq(n)){
      const [l,yl]=arc[i],[u,yu]=arc[i+1],a=z-.097,b=z-.046;
      const x=(l+u)/2,top=(yl+yu)/2;
      quad(f,m.shadow,[l,yl,z-.13],[u,yu,z-.13],[u,yu,z],[l,yl,z]);
      quad(f,m.display,[l,start,a],[x,start,b],[x,top,b],[l,yl,a]);
      quad(f,m.display,[x,start,b],[u,start,a],[u,yu,a],[x,top,b]);
    }
    lip(f,0,(spring+start)/2,z-.13,r*2,spring-start,-.13,m.shadow,'post');
  }
  lip(f,0,spring,z+.126,r*2,.113,.131,m.iron);
  for(const x of [-1.441,-.762,0,.762,1.441]){
    if(main&&Math.abs(x)===.762)continue;
    const top=spring+Math.sqrt(r*r-x*x)-.013;
    lip(f,x,(start+top)/2,z+.092,x===0?.044:.069,top-start,.11,m.iron,'post');
  }
  for(const s of signs)rect(f,s*.318,spring-.106,z+.035,.525,.042,m.bronze);
}

function display(k:Kit,f:Face,index:number,street:boolean,river:boolean) {
  const {m,quad,rect,lip,print,section}=k;
  const width=r*2;
  lip(f,0,.11,.059,width,.996,1.139,m.rock);
  lip(f,0,.643,.133,width+.099,.135,1.23,m.edge);
  lip(f,0,3.965,-.244,width,.906,.411,m.iron);
  for(const [y,h] of [[3.523,.101],[3.677,.042],[4.198,.063],[4.389,.119]])
    lip(f,0,y,-.17,width,h,.109,m.bronze);
  for(const x of [-1.466,-.845,.845,1.466])
    lip(f,x,2.113,-.292,.098,2.836,.201,m.iron,'post');
  for(const y of [.781,2.646,3.421])lip(f,0,y,-.267,width,.114,.213,m.iron);
  if(!street){
    rect(f,0,2.071,-.436,width,2.899,m.window[index%3]);
    return;
  }
  // Pale pleated screens, bronze fascia and the actual plane of glass are
  // separate. Street reflections therefore move across the recessed shop.
  rect(f,0,2.071,-.405,width,2.891,m.clear);
  const depth=-1.143;
  lip(f,0,2.083,depth,width,2.904,depth+.453,m.shadow);
  for(const i of seq(20)){
    const l=(i/20-.5)*width;
    const a=depth+(i%2?.024:.096),b=depth+(i%2?.096:.024);
    quad(f,m.display,[l,.653,a],[l+width/20,.653,b],[l+width/20,3.524,b],[l,3.524,a]);
  }
  lip(f,0,3.414,-.608,2.73,.044,.498,m.lamp);
  if(river){
    if(Math.abs(index)%2===1)print(f,'THE HOUSE OF ROOSEVELT',0,3.894,-.218,1.974,.109,m.brass);
    else {
      for(const s of signs)for(const a of [.34,1.18,2.31])
        section(f,leaf(0,3.897,s*a,.074,.161),-.252,.046,m.bronze);
      lip(f,0,3.869,-.187,.101,.127,.037,m.brass);
    }
  }
}

// East has nine two-storey arches. The splayed Beijing Road corner is
// its own axis with a rectangular door inserted below the fanlight.
export function arcade(k:Kit,f:Face,width:number,pitch:number,count:number,edge:number) {
  const {m,lip}=k;
  const river=edge===10,corner=edge===11,street=edge!==9;
  const half=(count-1)/2;
  for(let i=-half;i<=half+1;i++) {
    const left=i===-half?-width/2:(i-1)*pitch+r;
    const right=i>half?width/2:i*pitch-r;
    pier(k,f,left,right,i+half,street,river&&(i===0||i===1));
    if(i>half)break;
    const bay=shifted(f,i*pitch);
    const main=river&&i===0;
    const z=main?-1.55:-.471;
    const w=count===1?width:pitch;
    arch(k,bay,w,z,main,!street);
    lunette(k,bay,z,corner,main,street?13:11);
    if(main)mainPortal(k,bay);
    else if(corner)cornerPortal(k,bay);
    else display(k,bay,i+half,street,river);
  }
  const extra=(width-count*pitch)*.5;
  if(extra>0&&count>1)for(const s of signs)
    lip(f,s*(width-extra)*.5,7.595,-.058,extra,2.69,.096,m.rock);
  if(river){
    lip(f,-pitch*1.5,2.106,.228,.939,.626,.173,m.bronze);
    lip(f,-pitch*1.5,2.106,.247,.872,.558,.023,m.warm);
    for(const s of signs)for(const t of signs)
      lip(f,-pitch*1.5+s*.395,2.106+t*.238,.261,.027,.028,.018,m.bronze);
  }
}
