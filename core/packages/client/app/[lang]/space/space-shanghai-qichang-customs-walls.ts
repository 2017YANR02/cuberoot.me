import type { Face } from './space-shanghai-block';
import { archBand, intrados, spandrel } from './space-shanghai-qichang-customs-arcades';
import { court, depth, east, ground, half, levels, north, offset, south, west, type Customs } from './space-shanghai-qichang-customs-kit';

type Kind='window'|'gallery'|'southDoor'|'service'|'landing';
type Bay=[center:number,width:number,sill:number,spring:number,kind:Kind];

function leaf(k:Customs,f:Face,bay:Bay,frame:number) {
  const [c,w,lo,hi,kind]=bay,{m,box,strut}=k;
  const a=c-w/2,b=c+w/2,leafs=w<.85?1:2;
  const archRise=kind==='service'?.32:kind==='landing'?.179:kind==='window'?.103:0;
  // Place the frame at the back of a real 25 cm reveal.
  box(m.shade,f,a,b,lo,hi,-.274,-.265,'skin');
  if(archRise){
    const arc=intrados(c,hi,w/2,archRise);
    for(let i=0;i<8;i++){
      const [u,y]=arc(i/8),[v,z]=arc((i+1)/8);
      k.batch(m.shade).quad(f(u,hi-.008,-.263),f(v,hi-.008,-.263),f(v,z,-.263),f(u,y,-.263));
    }
    archBand(k,f,arc,m.wood,[[-.057,-.264],[-.057,-.193],[.002,-.193]],8);
  }
  const isDoor=kind==='gallery'||kind==='southDoor',showGlass=kind==='southDoor'||kind==='landing';
  for(let i=0;i<=leafs;i++){
    const u=a+frame/2+(w-frame)*i/leafs;
    box(m.wood,f,u-frame/2,u+frame/2,lo,hi,-.253,-.177,'bed');
  }
  let mid=isDoor?lo+.621:lo+(hi-lo)*.473;
  if(kind==='service')mid=lo+.343;
  for(const y of [lo+.044,mid,hi-.05]){
    box(m.wood,f,a,b,y-.044,y+.044,-.247,-.17,'bed');
  }
  for(let i=0;i<leafs;i++){
    const x=a+i*w/leafs+frame*.79,u=a+(i+1)*w/leafs-frame*.79;
    for(const [y,t] of [[lo+.081,mid-.038],[mid+.038,hi-.087]]){
      if((kind==='southDoor'&&y>mid)||kind==='landing'){
        box(m.silk,f,x,u,y,t,-.255,-.249,'skin');
        box(m.glass,f,x,u,y,t,-.227,-.222,'skin');
        const center=(x+u)/2;
        box(m.wood,f,center-.016,center+.016,y,t,-.224,-.184,'bed');
        for(let j=1;j<3;j++){
          const v=y+(t-y)*j/3;
          box(m.wood,f,x,u,v-.016,v+.016,-.224,-.185,'skin');
        }
      }else if(y<mid&&isDoor){
        box(m.wood,f,x,u,y,t,-.242,-.216,'skin');
        for(const h of [y+.054,t-.054])box(m.joint,f,x+.045,u-.045,h-.014,h+.014,-.221,-.198,'bed');
        for(const s of [x+.052,u-.052])box(m.joint,f,s-.014,s+.014,y+.05,t-.05,-.221,-.198,'bed');
      }else{
        box(m.blade,f,x,u,y,t,-.237,-.225,'skin');
        const n=Math.max(4,Math.round((t-y)/.075));
        // Light catches the sloped edge of each closed wooden louvre.
        for(let j=0;j<n;j++){
          const h=y+(t-y)*j/n;
          k.batch(m.wood).quad(f(x,h,-.188),f(u,h,-.188),f(u,h+.036,-.224),f(x,h+.036,-.224));
        }
      }
    }
  }
  if(isDoor){
    for(const s of [-1,1]){
      const u=c+s*(showGlass?.113:.092);
      const y=lo+1.042;
      strut(m.handle,f(u,y-.078,-.12),f(u,y+.078,-.12),.021,6);
      for(const d of [-.072,.072])strut(m.handle,f(u,y+d,-.241),f(u,y+d,-.12),.022);
    }
  }
}

function elevation(k:Customs,f:Face,l:number,r:number,level:number,openings:Bay[],gallery=false) {
  const {m,box}=k;
  const mat=gallery?m.coat:m.brick,base=levels[level],top=levels[level+1]-.172;
  let u=l;
  for(const bay of openings){
    const [c,w,sill,spring,kind]=bay,a=c-w/2,b=c+w/2;
    if(u>=a||b>r||sill<base||spring<=sill||spring>top-.065)
      throw Error('Review customs shutter bay '+bay.join(','));
    box(mat,f,u,a,base,top,-.348,0,'wall');
    if(sill>base)box(mat,f,a,b,base,sill,-.348,0,'ends');
    if(kind==='window'||kind==='landing'||kind==='service'){
      const rise=kind==='service'?.32:kind==='landing'?.179:.103;
      const arc=intrados(c,spring,w/2,rise);
      spandrel(k,f,arc,top,-.348,8,mat);
      archBand(k,f,arc,m.rubbed,[[0,-.004],[0,.014],[.185,.014],[.185,-.004]],8);
      if(kind==='landing')archBand(k,f,arc,m.coping,[[.18,.012],[.2,.077],[.261,.077],[.261,-.014]],8);
      for(let j=1;j<9;j++){
        archBand(k,f,arc,m.clay,[[.003,.015],[.181,.015]],1,j/9-.0045,j/9+.0045);
      }
      box(m.coping,f,a-.082,b+.082,sill-.078,sill+.002,-.232,.096,'bed');
    }else {
      box(mat,f,a,b,spring,top,-.348,0,'ends');
      box(m.rubbed,f,a-.072,b+.072,spring,spring+.129,-.024,.044,'bed');
      box(m.granite,f,a-.033,b+.033,sill-.016,sill+.031,-.255,.119,'bed');
    }
    leaf(k,f,bay,kind==='southDoor'?.116:.076);
    u=b;
  }
  if(u<r)box(mat,f,u,r,base,top,-.348,0,'wall');
}

function loggiaBack(k:Customs,i:number) {
  const {m,box}=k;
  const clock=levels[i],f=offset(north,-3.094),g=offset(west,-2.943);
  const door=(u:number,w:number):Bay=>[u,w,clock+.022,clock+(i===1?2.818:i===0?2.5:2.377),'gallery'];
  elevation(k,f,-half+.348,7.123,i,[
    door(-7.857,1.158),door(-4.633,1.224),door(-1.588,1.248),door(1.194,1.395),door(4.509,1.152),
  ],true);
  elevation(k,g,-depth+3.094,-2.396,i,[door(-4.176,1.387)],true);
  box(m.coat,offset(north,-depth+2.396),7.117,half-.554,clock,levels[i+1]-.172,-.248,0,'wall');
  // The inside of the eastern shutter faces the loggia. A reveal on
  // that side must not result in a clear view through the closed leaf.
  const inner=offset(west,-2*half+.359),sill=clock+(i?.967:.541),h=clock+(i?3.12:2.365);
  box(m.coat,inner,-depth+.554,-depth+3.095,clock,levels[i+1]-.172,-.02,0,'wall');
  box(m.blade,inner,-7.631,-6.469,sill,h,-.001,.034,'bed');
  for(const v of [-7.627,-7.047,-6.467])box(m.wood,inner,v-.039,v+.039,sill,h,.019,.095,'bed');
  for(const y of [sill,(sill+h)*.5,h])
    box(m.wood,inner,-7.666,-6.428,y-.046,y+.046,.016,.099,'bed');
  box(m.coping,inner,-7.74,-6.354,sill-.083,sill+.015,-.019,.185,'bed');
  for(const [p,a,b] of [[f,-half+.348,7.117],[g,-depth+3.094,-2.395]] as const){
    box(m.clay,p,a,b,levels[i+1]-.279,levels[i+1]-.177,-.004,.078,'bed');
    box(m.rubbed,p,a,b,levels[i+1]-.387,levels[i+1]-.269,-.005,.052,'bed');
  }
}

function rearDoor(k:Customs) {
  const {m,box}=k;
  const f=south,x=4.676;
  const arc=intrados(x,3.239,1.033,.427);
  const board=k.batch(m.wood);
  for(let i=0;i<12;i++){
    const [a,y]=arc(i/12),[b,z]=arc((i+1)/12);
    board.quad(f(a,3.216,.532),f(b,3.216,.532),f(b,z,.532),f(a,y,.532));
  }
  archBand(k,f,arc,m.coping,[[0,-.027],[0,.608],[.091,.608],[.107,-.027]],12);
  for(const sign of [-1,1]){
    const a=x+sign*1.163;
    box(m.coping,f,a-.159,a+.159,3.225,3.312,-.022,.602);
    const u=x+sign*.847;
    k.strut(m.metal,f(u,2.918,.033),f(u,3.214,.479),.049);
    k.strut(m.metal,f(u,2.918,.029),f(u,3.214,.029),.049);
  }
  k.turn(m.opal,x,depth+.618,[[0,3.166],[.09,3.226],[.108,3.305],[.074,3.381],[0,3.406]],10);
  // Four treads visible from the lawn and the two margins of the stoop.
  for(let i=0;i<=4;i++){
    const s=i===4?.89:.326,back=(4-i)*.326+.894-s;
    box(m.stone,f,x-1.14,x+1.14,court-.035,court+(i+1)*.143,back,back+s+.006);
  }
  for(const sign of [-1,1]){
    const u=x+1.225*sign;
    box(m.coping,f,u-.088,u+.088,court,court+.685,-.05,.943);
  }
}

export function walls(k:Customs) {
  const {m,box}=k;
  for(let i=0;i<3;i++){
    const lo=levels[i],h=i===0?2.381:i===1?3.131:3.111;
    const window=(x:number,w=1.226):Bay=>[x,w,lo+(i?.967:.541),lo+h,'window'];
    const landing=(x:number,w:number):Bay=>[x,w,lo+.522,lo+1.766,'landing'];
    const service=(x:number,w:number):Bay=>[x,w,lo+.547,lo+1.347,'service'];
    loggiaBack(k,i);
    const back:Bay[]=i===0?
      [service(-8.142,.914),window(-4.384,.772),window(-1.012),window(1.504),[4.676,1.934,court+.715,3.185,'southDoor'],window(8.024)]:
      i===1?[window(-8.142),window(-4.384,.776),window(-1.012),window(1.504),window(8.024)]:
      [-8.142,-5.795,-3.436,-1.012,1.504,8.024].map(x=>window(x));
    elevation(k,south,-half,half,i,back);
    elevation(k,west,.031,depth-.348,i,[window(1.298),i===0?service(4.516,1.547):landing(4.516,1.749),window(7.306)]);
    const e:Bay[]=[i===0?service(-7.172,.964):window(-7.172,1.15),i===0?landing(-5.095,1.397):window(-5.095,1.233),
      window(-2.985,1.211),window(-.91,1.122),window(4.543,1.113),window(7.047,1.161)];
    elevation(k,east,-depth+.348,depth-.554,i,e);
    // Continuous string courses on the garden elevations. Break the
    // masonry beneath the small stair windows instead of obscuring them.
    for(const [f,a,b] of [[south,-half,half],[east,-depth,depth-.554],[west,.032,depth]] as const){
      const y=lo+(i?.922:.493);
      for(const [u,v] of f===west?[[a,3.531],[5.51,b]]:f===south&&!i?[[a,3.657],[5.7,b]]:f===east&&!i?[[a,-6.014],[-4.217,b]]:[[a,b]]){
        box(m.rubbed,f,u,v,y-.039,y+.026,-.03,.045,'bed');
      }
      if(i<2){
        const h=levels[i+1]-.636;
        for(const [u,v] of f===south&&i===0?[[a,3.28],[6.1,b]]:[[a,b]])
          box(m.clay,f,u,v,h-.071,h-.014,-.024,.023,'bed');
      }
    }
  }
  // Grey foundation follows only the enclosed walls. The northern side
  // and its two open western returns deliberately have no plinth wall.
  for(const [f,a,b] of [[south,-half,half],[west,-2.366,depth],[east,-depth+.554,depth]] as const){
    for(const [x,u] of f===south?[[a,3.667],[5.699,b]]:[[a,b]])
      box(m.granite,f,x,u,.073,ground+.448,-.067,.047,'bed');
  }
  // Upright service shaft on the photographed east elevation.
  box(m.plaster,east,.182,3.197,.149,12.411,-.061,1.828);
  box(m.granite,east,.133,3.246,12.408,12.492,-.061,1.875);
  box(m.coping,east,.233,3.143,12.48,12.608,-.065,1.777);
  rearDoor(k);
}
