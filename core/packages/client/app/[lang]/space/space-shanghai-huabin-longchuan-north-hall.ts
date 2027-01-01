import { DodecahedronGeometry } from 'three';
import { block, front, length, localFace, planPoint, sides, wall, type Face, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { botanyBase, botanySlab } from './space-shanghai-huabin-botany-grade';
import {
  connectionTop, darkHall, darkTop, hallLink, hallOrigin, hallYaw, liftFront, lightHall,
  lightTop, northHallKey, pavilion, pillarHalf, saplings, screen, screenLength, stairTop, stones,
} from './space-shanghai-huabin-longchuan-north-hall-plan';
import { condenser, surfaces, yard } from './space-shanghai-huabin-longchuan-rows';
import { longchuanYards } from './space-shanghai-huabin-longchuan-shells-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import { leaf, type Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const axis=localFace(0,0,hallYaw);
const rel=([x,z]:Point):Point=>[x-hallOrigin[0],z-hallOrigin[1]];
const local=([u,v]:Point)=>planPoint(axis,u,v);
function palette(site:ReturnType<typeof block>){
  const m=surfaces(site);
  const cream=new Members(m.g,exteriorFinish(m.finish('Lemon plaster',0xe8e0bc,.03,.862,.019),'dash'));
  const wood=new Members(m.g,exteriorFinish(m.finish('Cedar posts',0x955938,.034,.747,.021),'timber'));
  const tile=new Members(m.g,exteriorFinish(m.finish('Slate glaze',0x50494b,.151,.487,.012),'tile'));
  const roof=new Members(m.g,m.finish('Roof membrane',0x656c70,.11,.717,.016));
  const lamp=new Members(m.g,m.finish('Porch light',0xffe4b1,.018,.384,1.246));
  const granite=new Members(m.g,exteriorFinish(m.finish('Bush hammered stone',0xb6ac99,.042,.767,.008),'dash'));
  m.batches.push(cream,wood,tile,roof,lamp,granite);
  return {...m,cream,wood,tile,roof,lamp,granite};
}
type Trim=ReturnType<typeof palette>;

function panes(m:Trim,f:Face,x:number,y:number,r:number,h:number,index:number,rails=false){
  const glass=m.windows[Math.floor(8.1+6*Math.cos(index*3.43))%3];
  sheet(m.chalk,f,y-.075,y+h+.074,x-r-.074,x+r+.074,.052);
  sheet(glass,f,y,y+h,x-r,x+r,.074);
  sheet(m.chalk,f,y,y+h,x-.029,x+.029,.094);
  sheet(m.chalk,f,y+h-.49,y+h-.434,x-r,x+r,.093);
  if(!rails)return;
  box(f,m.chalk,x,y-.074,.121,2*r+.246,.108,.286);
  for(const top of [y+.071,y+.954])m.grey.strut(f(x-r,top,.231),f(x+r,top,.231),.038);
  for(let j=-6;j<=6;j++){
    const u=x+r*j/6;
    m.grey.strut(f(u,y,.231),f(u,y+.959,.231),.021);
  }
  for(const a of [-r,r])m.grey.strut(f(x+a,y+.954,.031),f(x+a,y+.954,.231),.041);
}

// The exterior photograph shows three rows of windows, with the stair
// shaft rising one level above the rounded corner and its open handrail.
function west(m:Trim){
  const ring=lightHall.map(local),lift=liftFront.map(local);
  botanySlab(m.g,ring,lightTop,m.cream.material);
  m.g.extrude({points:lift},lightTop,stairTop-lightTop,m.cream.material);
  const pitch=3.357;
  sides(ring,(a,b,i,w)=>{
    const f=front(a,b);
    if(i!==2){
      for(const y of [pitch+.221,pitch*2+.221,pitch*3+.221])box(f,m.chalk,0,y,.018,w+.027,.108,.083);
      box(f,m.dark,0,.182,.021,w+.017,.469,.071);
    }
    if(i!==2&&i!==3){
      const n=Math.max(1,Math.ceil(w/2.718));
      for(let j=0;j<n;j++){
        const x=w*(j/n-.5);
        m.grey.strut(f(x,lightTop,-.064),f(x,lightTop+.559,-.064),.048);
      }
      for(const y of [.103,.317,.559])m.grey.strut(f(-w/2-.014,lightTop+y,-.064),f(w/2+.013,lightTop+y,-.064),.044);
    }
    if(i===3||i===2||w<4.1)return;
    const court=i===ring.length-3,n=court?6:Math.round(w/3.798),dx=w/n;
    for(let j=0;j<n;j++){
      const x=dx*(j+.5-n*.5),phase=17*i+j;
      for(let k=0;k<3;k++){
        const y=1.094+k*pitch;
        panes(m,f,x,y,court?1.057:.929,1.811,phase+11*k,court);
        if(court&&j>0&&(k>0||j%2))condenser(m,f,x-.5*dx,y+1.283,.027);
      }
    }
  });
  const corner=front(ring[3],ring[4]),offset=length(ring[3],ring[4])/2;
  m.grey.strut(corner(-offset+.08,.06,.136),corner(-offset+.08,lightTop,.136),.098,6);
  panes(m,front(lift[3],lift[0]),0,stairTop-1.524,.458,.877,7);
  for(let i=0;i<4;i++){
    const a=lift[i],b=lift[(i+1)%4];
    box(front(a,b),m.chalk,0,stairTop-.039,.036,length(a,b)+.078,.131,.135);
  }
  box(axis,m.grey,-21.044,lightTop+.368,-6.566,16.97,.717,4.686);
  box(axis,m.cream,-21.044,lightTop+.761,-6.566,17.142,.081,4.762);
  for(let i=-4;i<=4;i++)box(axis,m.roof,-21.044+i*1.784,lightTop+.842,-6.566,.052,.082,4.684);
}

function portal(m:Trim,x:number,d:number,w:number){
  const f:Face=(u,y,z=0)=>axis(u+x,y,z+d);
  box(f,m.dark,0,1.328,.078,w+.491,2.682,.211);
  for(const side of [-1,1]){
    const u=side*w/4;
    sheet(m.windows[0],f,.053,2.39,u-w/4+.043,u+w/4-.043,.194);
    box(f,m.chalk,side*.128,1.184,.254,.042,.659,.071);
    box(f,m.chalk,side*(w/2+.129),1.346,.164,.182,2.744,.316);
  }
  box(f,m.chalk,0,2.617,.953,w+1.176,.183,2.108);
  box(f,m.grey,0,2.735,.967,w+1.292,.086,2.176);
  box(f,m.lamp,0,2.519,1.214,w*.637,.037,.094);
}

function link(m:Trim){
  const ring=hallLink.map(local);
  botanySlab(m.g,ring,connectionTop,m.cream.material);
  const f:Face=(u,y,d=0)=>axis(u,y,2.568+d);
  portal(m,-1.803,2.568,2.318);
  panes(m,f,.834,1.001,.619,1.693,4);
  panes(m,f,-5.739,1.048,.896,1.683,9,true);
  for(const u of [-6.216,-5.281])sheet(m.chalk,f,1.048,2.731,u-.018,u+.018,.124);
  for(const y of [1.437,1.862])sheet(m.chalk,f,y,y+.037,-6.633,-4.844,.126);
  {
    // The lightweight canopy lies below a narrow upper balcony.
    box(f,m.chalk,.461,3.556,-.312,8.983,.19,3.083);
    box(f,m.dark,.461,3.779,.472,8.851,.286,1.438);
    for(const y of [4.017,4.243,4.446,4.692])m.grey.strut(f(-3.937,y,1.186),f(4.879,y,1.186),.056);
    for(let i=0;i<=9;i++){
      const x=4.879-8.816*i/9;
      m.grey.strut(f(x,3.91,1.184),f(x,6.029,1.184),.055);
      m.grey.strut(f(x,6.338,-1.736),f(x,5.944,1.633),.063);
    }
    m.grey.strut(f(-4.03,5.944,1.631),f(5.043,5.944,1.631),.098);
    m.dark.quad(f(-4.013,5.917,1.61),f(-4.013,6.308,-1.713),f(5.026,6.308,-1.713),f(5.026,5.917,1.61));
    m.chalk.quad(f(-4.013,5.984,1.61),f(5.026,5.984,1.61),f(5.026,6.375,-1.713),f(-4.013,6.375,-1.713));
    panes(m,f,-.124,4.021,1.524,1.918,7);
  }
  const g=front(ring[0],ring[1]);
  for(const y of [1.077,4.411])for(const x of [-1.823,1.823])panes(m,g,x,y,1.143,1.763,8);
  box(f,m.cream,.443,connectionTop-.152,-.311,8.978,.449,3.037);
  for(const y of [.108,.943])box(f,m.chalk,.443,connectionTop+y,1.045,8.935,.174,.206);
  for(let i=0;i<=28;i++){
    const x=.443+(i-14)*.315;
    m.chalk.strut(f(x,connectionTop+.136,1.045),f(x,connectionTop+.925,1.045),.117,6);
  }
}

function east(m:Trim){
  const ring=darkHall.map(local);
  wall(m.g,ring,botanyBase,darkTop-.149,m.enamel.material);
  m.g.extrude({points:ring},darkTop-.149,.149,m.roof.material);
  sides(ring,(a,b,i,w)=>{
    const f=front(a,b),n=Math.max(1,Math.round(w/4.142)),step=w/n;
    box(f,m.chalk,0,darkTop+.165,-.081,w+.116,.447,.196);
    box(f,m.grey,0,darkTop+.427,-.082,w+.172,.077,.251);
    if(i===0||i===2)return;
    box(f,m.dark,0,.174,.052,w,.477,.152);
    for(let k=0;k<4;k++){
      const h=.183+k*3.188;
      box(f,m.chalk,0,h+2.987,.023,w+.04,.147,.207);
      for(let j=0;j<n;j++){
        const u=step*(j+.5-.5*n),index=i*17+j*2+k*3;
        if(!k&&i===7&&j===2)continue;
        panes(m,f,u,h+.758,step*.307,1.804,index);
        if(i>3&&k>0&&index%5===2)condenser(m,f,u,h+.389,.084);
      }
    }
  });
  portal(m,15.606,2.512,2.964);
  // Retain the rectangular blue inset seen on the dark L-shaped roof.
  const y=darkTop+.41;
  box(axis,m.grey,26.144,y-.189,-3.654,10.628,.469,5.393);
  box(axis,m.windows[1],26.144,y+.068,-3.654,10.498,.147,5.269);
  for(let i=-4;i<=4;i++)box(axis,m.chalk,26.144+i*1.306,y+.167,-3.654,.069,.071,5.327);
  for(let i=-2;i<=2;i++)box(axis,m.chalk,26.144,y+.166,-3.654+i*1.302,10.555,.065,.075);
  for(let i=0;i<8;i++)box(axis,m.grey,33.441,darkTop+.033,-9.472+i*2.706,14.013,.06,.042);
  for(let i=0;i<7;i++)box(axis,m.grey,6.421+i*1.932,darkTop+.032,-2.497,.045,.06,8.918);
}

function gazebo(m:Trim){
  const f:Face=(u,y,d=0)=>axis(u+pavilion[0],y,d+pavilion[1]);
  const h=pillarHalf;
  for(const s of [-1,1])for(const k of [-1,1]){
    m.wood.strut(f(s*h,.018,k*h),f(s*h,2.729,k*h),.226,8);
    box(f,m.dark,s*h,.129,k*h,.318,.312,.318);
    box(f,m.wood,s*h,2.494,k*h,.361,.201,.37);
  }
  // Each hip has a shallow dip and an upturned end. The hip covers and
  // raised tile rolls follow exactly the same arc as the upper surface.
  for(let n=0;n<4;n++){
    const a=n*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
    const at:Face=(u,y,v=0)=>f(u*c-v*s,y,u*s+v*c);
    const roof=(x:number,t:number,lift=0)=>{
      const u=x*t*2.667;
      return at(u,2.73+1.601*(1-t)**1.64+.38*t**2*Math.abs(x)**3+lift,t*2.667);
    };
    box(at,m.wood,0,2.622,h,2*h+.282,.201,.184);
    box(at,m.wood,0,2.323,h,2*h,.094,.089);
    for(let i=-9;i<=9;i++)m.wood.strut(at(i*.169,2.331,h),at(i*.169,2.572,h),.042);
    for(const side of [-1,1])m.wood.strut(at(side*h,2.019,h),at(side*(h-.551),2.558,h),.091);
    for(let j=-6;j<6;j++){
      const left=j/6,right=(j+1)/6;
      m.tile.triangle(roof(0,0),roof(left,.2),roof(right,.2));
      for(let i=1;i<5;i++){
        const t=i/5,v=(i+1)/5;
        m.tile.quad(roof(left,t),roof(left,v),roof(right,v),roof(right,t));
        m.tile.strut(roof(left,t,.013),roof(left,v,.013),j===-6?.128:.055,5);
      }
      m.wood.quad(roof(left,1,-.126),roof(right,1,-.126),roof(right,1),roof(left,1));
      m.wood.triangle(at(0,2.58,0),roof(right,1,-.126),roof(left,1,-.126));
    }
    m.tile.strut(roof(-1,1,.016),at(-2.771,3.327,2.771),.124,5);
    m.wood.strut(at(-2.767,3.233,2.767),at(-2.769,3.349,2.769),.139,5);
  }
  m.tile.strut(f(0,4.186,0),f(0,4.514,0),.24,8);
  m.tile.strut(f(0,4.334,0),f(0,4.431,0),.498,8);
  box(f,m.coal,0,2.552,0,.483,.106,.483);
  box(f,m.lamp,0,2.473,0,.416,.081,.416);
  const [x,z]=screen;
  box(axis,m.granite,x,.169,z,screenLength,.489,.279);
  box(axis,m.granite,x,1.279,z,screenLength,.441,.285);
  for(const y of [.461,1.515])box(axis,m.chalk,x,y,z,screenLength+.119,.084,.332);
  box(axis,m.granite,x-2.468,.814,z,2.898,.927,.264);
  box(axis,m.granite,x+3.683,.818,z,.454,.938,.254);
  box(axis,m.coal,x-2.489,.803,z+.14,2.659,.71,.057);
  box(axis,m.roof,x+.933,-.023,z+.831,4.998,.065,1.349);
  for(const [i,[u,v,r]]of stones.entries()){
    const rock=new DodecahedronGeometry(r).scale(1.167,.91,.916).rotateY(i*1.439).rotateZ(.13*i);
    m.g.add(rock,m.granite.material,axis(u,r*.267-.026,v));
  }
}

function beds(plants:Plants,plot:Plot){
  for(const [u,v,span] of [[-21.431,15.377,3.893],[-24.462,11.931,2.166],[-4.817,12.511,5.599],
    [2.459,12.238,4.812],[6.275,8.361,5.617],[21.41,12.229,6.451],[32.174,12.786,9.337]]){
    const n=Math.ceil(span/1.1);
    for(let i=0;i<n;i++){
      const [x,z]=local([u+span*((i+.5)/n-.5),v+.237*Math.sin(i*2.944)]);
      plants.tuft(i%4?leaf.privet:leaf.spiraea,x,-.072,z,1.451,.706+.244*Math.cos(i*4.68),5,.187);
    }
  }
  for(const [u,v,w,h]of [[-24.023,14.006,1.252,1.844],[-23.269,15.432,1.04,1.073],
    [-16.752,13.294,.802,1.163],[-15.481,13.043,.742,1.016],[-15.352,16.253,.603,.576],
    [-13.372,8.212,.919,1.026],[-9.288,6.151,.64,.773],[-10.661,6.944,.782,.716],
    [-26.429,11.714,1.304,1.261],[-21.794,6.991,1.283,1.331]]){
    const [x,z]=local([u,v]);
    plants.bush(x,-.067,z,w,h,u>-15.3);
    plants.tuft(u<-21?leaf.blade:leaf.gold,x+.16,-.061,z+.391,w*1.618,h*.691,4,.203);
  }
  for(const [i,[u,v]]of saplings.entries()){
    const [x,z]=local([u,v]),h=2.687+1.027*Math.sin(i*2.478+.237);
    plot.taper('bark-ridge',[x,-.122,z],[x+.017,h*.857,z-.056],.138,.061,6);
    for(let j=0;j<8;j++){
      const a=j*2.39996,r=.793+.359*Math.sin(1.632*j+u);
      const dx=Math.cos(a)*r,dz=Math.sin(a)*r,y=h*(.647+.369*(j/8));
      plot.taper('bark-ridge',[x,h*(.376+j*.053),z],[x+dx,y,z+dz],.073,.017,4);
      for(const t of [.57,.931])plants.spray(i%2?leaf.plane:leaf.lime,'tree',
        x+dx*t,y-.387,z+dz*t,1.496,1.213+.246*Math.cos(j),-a,.433,.16);
    }
  }
}

export const longchuanNorthHall:ShanghaiSite={
  key:northHallKey,ways:[],requires:[163798693],
  build(lots,material,font){
    const site=block('Longchuan north courtyard',hallOrigin,lots,material),m=palette(site);
    west(m);
    link(m);
    east(m);
    gazebo(m);
    const plot=new Plot(material,font,0,0,northHallKey+' planting');
    yard(m,plot,longchuanYards.findIndex(y=>y.key===northHallKey),rel,plants=>beds(plants,plot));
    for(const batch of m.batches)batch.flush();
    return site.group();
  },
};
