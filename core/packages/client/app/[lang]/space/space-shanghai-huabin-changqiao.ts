import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, type Face, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import {
  blueAwning, clinicBoard, clinicEntry, clinicHall, clinicNorth, clinicRibbon, clinicSouth, clinicSpan,
  eastWing, gateCage, gateSegments, mainCorner, mainWing, northFront, northGallery, northSide,
  rearWing, southWing, stairWing,
} from './space-shanghai-huabin-changqiao-plan';
import { neighboringTrees } from './space-shanghai-huabin-neighbors-garden';
import { schoolCore, schoolWindow } from './space-shanghai-huabin-school-window';
import { bendPlan } from './space-shanghai-huabin-yuannan-curve-plan';
import { condenser, firstDistrict, guard, type FirstDistrict } from './space-shanghai-huabin-yuannan-one';
import type { FirstGround } from './space-shanghai-huabin-yuannan-one-plan';
import signs from './space-shanghai-inscriptions.json';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

function trim({site}:FirstDistrict) {
  const finish=(key:string,tone:number,metal=.049,rough=.788)=>
    new Members(site.g,site.finish(key,tone,metal,rough,.023));
  return {
    warm:finish('Ivory render',0xe4dfca),cool:finish('Glazed white tiles',0xd9d8d4,.106,.461),
    grout:finish('Grey mortar',0xbdbdb8),sand:finish('Champagne stone',0xdccfc1),
    blue:finish('Clinic sign',0x34a9c1,.129,.403),boiler:finish('Equipment housing',0x728897),
    white:finish('Gallery rails',0xeff1ef,.264,.492),charcoal:finish('Powder-coated steel',0x434946,.44,.453),
    glass:new Members(site.g,curtain(site.finish('Clinic glazing',0x627479,.314,.228,.001),'entrance')),
  };
}
type Paint=ReturnType<typeof trim>;
type Wing=typeof mainWing;
type Wall='front'|'side'|'gallery'|'stairs'|'low'|'tile'|'ribbon';
const frame=(scene:FirstDistrict,a:Point,b:Point)=>scene.face(clinicSpan(a,b));

function roof(scene:FirstDistrict,{ring,roof}:Wing,paint:Members) {
  const p=bendPlan(ring).map(scene.local);
  scene.site.g.extrude({points:schoolCore(p)},-.446,roof+.345,paint.material);
  scene.site.g.extrude({points:p},roof-.206,.206,scene.m.roof.material);
}
function bars(f:Face,t:Paint,l:number,r:number,y:number,depth:number) {
  for(let j=0;j<=4;j++)box(f,t.white,(l+r)/2,y+.264+j*.166,depth,r-l,.068,.059);
  const n=Math.ceil((r-l)/1.347);
  for(let j=0;j<=n;j++){
    const x=l+.089+(r-l-.178)*j/n;
    box(f,t.white,x,y+.51,depth-.051,.064,1.056,.067);
  }
}

function window(scene:FirstDistrict,t:Paint,f:Face,l:number,r:number,b:number,h:number,
  seed:number,style:Wall) {
  const {m}=scene;
  const w=r-l,x=(l+r)/2;
  const narrow=w<1.5,low=style==='low'||style==='ribbon';
  const panes=narrow?2:3;
  const glass=seed%5===1?m.pale:t.glass;
  schoolWindow(f,t.white,glass,l,r,b,h,panes,1,seed%7);
  if(low||style==='stairs'||style==='tile'&&seed%2===0){
    for(let i=1;i<panes;i++){
      const u=l+w*i/panes;
      sheet(t.white,f,b+.056,h-.083,u-.023,u+.023,-.039);
    }
    sheet(t.white,f,h-.452,h-.406,l+.059,r-.053,-.049);
  }
  sheet(t.white,f,b-.105,b-.009,l-.098,r+.098,.056);
  box(f,low?m.grey:t.white,x,h+.059,.033,w+.196,.122,.359);
  if(style==='ribbon') {
    guard(m,f,l+.043,r-.043,b+.056,h-.064);
    if(seed%3===2)condenser(m,f,r+.646,b+.29);
  }
}

function elevation(scene:FirstDistrict,t:Paint,a:Point,b:Point,height:number,levels:number,
  count:number,style:Wall,phase=0) {
  const {m}=scene;
  const e=clinicSpan(a,b),width=e.width,f=scene.face(e);
  const core=style==='tile'||style==='ribbon'?t.cool:style==='low'?t.sand:t.warm;
  const gallery=style==='gallery',stairs=style==='stairs';
  const first=style==='tile'?1:0;
  const top=height-.198;
  const pitch=(height-.779)/levels;
  const span=width/count;
  const aperture=span*(gallery?.664:stairs?.531:style==='ribbon'?.554:style==='front'?.497:.595);
  const paneWidth=Math.min(aperture,style==='ribbon'?2.274:stairs?1.318:2.494);
  let left=-width/2;
  for(let i=0;i<count;i++){
    const x=span*(i-(count-1)/2),l=x-paneWidth/2,r=x+paneWidth/2;
    sheet(core,f,-.441,top,left,l,0);
    let bottom=-.441;
    for(let floor=first;floor<levels;floor++){
      const y=.157+floor*pitch;
      const opening=gallery&&floor===0;
      const lo=opening?.18:y+(stairs?.446:style==='ribbon'?.734:.846);
      const hi=opening?2.892:y+Math.min(pitch-.411,stairs?2.991:style==='ribbon'?2.933:2.633);
      const seed=phase+i*17+floor*7;
      sheet(core,f,bottom,lo,l,r,0);
      if(opening) {
        sheet(t.glass,f,lo,hi,l,r,-.41,i,0,i+2,1);
        box(f,t.charcoal,x,1.49,-.338,.085,2.758,.116);
        box(f,t.charcoal,x,3.014,-.104,paneWidth+.216,.259,.808);
        for(const s of [-1,1]){
          const side=shift(f,s<0?l:r,-.204,s*Math.PI/2);
          sheet(t.sand,side,lo,hi,-.219,.219,0);
          box(f,t.white,x+s*.133,1.374,-.224,.039,.614,.061);
        }
      }else{
        window(scene,t,f,l,r,lo,hi,seed,style);
        if(!floor&&style==='low')guard(m,f,l,r,lo,hi);
        if(style==='tile'&&floor===1&&i%2===0||style==='side'&&floor>0&&seed%4===0)
          condenser(m,f,x+.274,y+.376);
      }
      bottom=hi;
    }
    sheet(core,f,bottom,top,l,r,0);
    left=r;
  }
  sheet(core,f,-.441,top,left,width/2,0);
  box(f,t.white,0,top-.088,.025,width,.135,.264);
  if(style==='tile'||style==='ribbon'){
    for(let floor=1;floor<levels;floor++){
      const y=.157+floor*pitch;
      for(const h of [y-.138,y+.262])sheet(t.grout,f,h,h+.029,-width/2,width/2,.053);
    }
  }
  if(gallery) {
    // The three upper landings project over the entry. The lowest
    // two storeys remain flush, with a deep lintel over the doors.
    box(f,t.warm,0,3.521,.014,width,.731,.613);
    for(let level=2;level<levels;level++){
      const h=.157+level*pitch;
      box(f,t.warm,0,h-.096,.672,width,.224,1.474);
      bars(f,t,-width/2,width/2,h,1.336);
    }
  }
  if(style==='ribbon'){
    for(let i=0;i<7;i++)
      box(f,t.white,0,3.246+i*.143,.133,width+.029,.109,.165);
    box(f,t.grout,0,.345,.047,width,.626,.12);
  }
  if(width>5&&style!=='ribbon') {
    const u=width/2-.307;
    m.lime.strut(f(u,.106,.096),f(u,top-.13,.096),.104,6);
  }
}

function north(scene:FirstDistrict,t:Paint) {
  for(const part of [northFront,northSide])roof(scene,part,t.cool);
  const a=northFront.ring,b=northSide.ring;
  elevation(scene,t,a[0],a[1],northFront.roof,3,3,'tile');
  elevation(scene,t,a[1],a[2],northFront.roof,3,5,'side',1);
  elevation(scene,t,a[2],a[3],northFront.roof,3,3,'side');
  elevation(scene,t,a[3],a[0],northFront.roof,3,5,'side',2);
  elevation(scene,t,b[0],b[1],northSide.roof,2,1,'low');
  elevation(scene,t,b[3],b[4],northSide.roof,2,8,'low');
  elevation(scene,t,b[4],b[5],northSide.roof,2,4,'low');
  elevation(scene,t,b[5],b[0],northSide.roof,2,14,'low',3);
  const lid=bendPlan(blueAwning).map(scene.local);
  scene.site.g.extrude({points:lid},northSide.roof,.437,t.boiler.material);
  const ledge=frame(scene,b[5],b[0]);
  for(let i=0;i<8;i++)condenser(scene.m,ledge,-16.381+i*4.552,4.554);
}


function hall(scene:FirstDistrict,t:Paint) {
  const {m}=scene;
  for(const part of [mainWing,stairWing,rearWing,eastWing])roof(scene,part,t.warm);
  const front=mainWing.ring,k=mainCorner.length-1;
  for(let i=0;i<k;i++){
    const e=clinicSpan(front[i],front[i+1]),f=scene.face(e);
    sheet(t.warm,f,-.443,mainWing.roof-.188,-e.width/2,e.width/2,0);
    for(const y of [3.628,7.169,10.697,14.216,17.77])
      sheet(t.grout,f,y-.091,y+.049,-e.width/2,e.width/2,.034);
  }
  elevation(scene,t,front[k],front[k+1],mainWing.roof,5,2,'front');
  elevation(scene,t,front[k+2],front[k+3],mainWing.roof,5,5,'side',3);
  elevation(scene,t,front[k+3],front[k+4],mainWing.roof,5,4,'side',2);
  elevation(scene,t,front[k+4],front[k+5],mainWing.roof,5,1,'stairs');
  elevation(scene,t,front[k+5],front[0],mainWing.roof,5,4,'gallery');
  const gallery=frame(scene,northGallery[3],northGallery[0]);
  for(const u of [-7.424,7.424]){
    box(gallery,t.white,u,12.318,-.131,.13,10.532,.19);
    for(let i=0;i<3;i++){
      const g=shift(gallery,u,-.715,u>0?-Math.PI/2:Math.PI/2);
      bars(g,t,-.652,.652,7.162+i*3.516,.023);
    }
  }
  const a=stairWing.ring;
  elevation(scene,t,a[0],a[1],stairWing.roof,5,1,'stairs');
  elevation(scene,t,a[1],a[2],stairWing.roof,5,1,'side');
  for(const i of [2,3]){
    const edge=clinicSpan(a[i],a[(i+1)%4]);
    sheet(t.warm,scene.face(edge),-.371,stairWing.roof-.168,-edge.width/2,edge.width/2,0);
  }
  const b=rearWing.ring,e=eastWing.ring;
  for(const [x,y] of [[b[0],b[1]],[b[2],b[3]]]){
    const e=clinicSpan(x,y);
    sheet(t.warm,scene.face(e),-.337,rearWing.roof-.157,-e.width/2,e.width/2,0);
  }
  elevation(scene,t,b[1],b[2],rearWing.roof,3,7,'side',4);
  elevation(scene,t,b[3],b[0],rearWing.roof,3,8,'side',6);
  elevation(scene,t,e[0],e[1],eastWing.roof,4,3,'side');
  elevation(scene,t,e[1],e[2],eastWing.roof,4,5,'side');
  elevation(scene,t,e[2],e[3],eastWing.roof,4,3,'side');
  elevation(scene,t,e[3],e[0],eastWing.roof,4,5,'side');
  const stair=frame(scene,a[0],a[1]);
  box(stair,m.lime,0,20.393,-1.587,2.847,1.431,2.854);
  box(stair,t.grout,0,21.121,-1.587,3.012,.118,3.038);
  for(let j=0;j<5;j++)sheet(m.steel,stair,20.15+.079*j,20.194+.079*j,-.537,.537,-.135);
  const back=frame(scene,b[3],b[0]);
  for(let i=0;i<4;i++){
    const u=-8.31+i*4.647;
    box(back,t.grout,u,12.666,-2.679,1.836,1.062,1.316);
    for(let j=0;j<4;j++)sheet(m.steel,back,12.422+j*.139,12.488+j*.139,u-.653,u+.653,-1.966);
  }
}

function south(scene:FirstDistrict,t:Paint) {
  roof(scene,southWing,t.cool);
  // Match the sill and the horizontal screen around both corners.
  // Each bay is planar with its own opening. No dark wall is left
  // behind the glazing along this long street-facing facade.
  for(let i=1;i<clinicRibbon.length;i++)
    elevation(scene,t,clinicRibbon[i-1],clinicRibbon[i],southWing.roof,2,1,'ribbon',i);
  const r=southWing.ring;
  const n=r.length;
  elevation(scene,t,r[n-5],r[n-4],southWing.roof,2,2,'low');
  elevation(scene,t,r[n-4],r[n-3],southWing.roof,2,12,'low',5);
  for(const i of [n-3,n-2,n-1]){
    const e=clinicSpan(r[i],r[(i+1)%n]);
    sheet(t.cool,scene.face(e),-.113,southWing.roof-.103,-e.width/2,e.width/2,0);
  }
}

function identity(scene:FirstDistrict,t:Paint,font:Font) {
  const {site,m}=scene;
  const p=scene.face(clinicBoard);
  const width=clinicBoard.width;
  box(p,t.sand,0,1.811,-.312,width,3.871,.719);
  box(p,m.lime,0,3.757,-.304,width+.08,.162,.834);
  for(let i=0;i<12;i++)sheet(m.stone,p,.223+i*.284,.241+i*.284,-width*.5,width*.5,.072);
  box(p,t.blue,0,2.539,.103,width-.259,1.423,.155);
  box(p,t.white,-2.364,2.539,.137,1.002,1.425,.126);
  // The small plaque is a light blue house outline on a white field.
  const mark=shift(p,-2.366,.236);
  for(const side of [-1,1]){
    t.blue.strut(mark(.331*side,2.64),mark(.19*side,2.789),.066);
    box(mark,t.blue,.297*side,2.493,0,.056,.329,.051);
    box(mark,t.blue,.156*side,2.872,0,.099,.091,.052);
  }
  box(mark,t.blue,0,2.342,0,.596,.061,.052);
  printSign(site.g,p,font,signs.changqiaoLabel,[.19,2.973,.239],3.127,.151,t.white.material);
  printSign(site.g,p,font,signs.changqiaoClinic,[.504,2.547,.239],4.07,.433,t.white.material);
  printSign(site.g,p,font,'COMMUNITY HEALTH CENTER',[.504,2.093,.239],4.059,.111,t.white.material);
  for(const x of [1.173,2.256])box(p,m.ochre,x,1.489,.117,.999,.403,.119);
}

function entry(scene:FirstDistrict,t:Paint,font:Font) {
  const {m}=scene;
  identity(scene,t,font);
  for(const [i,edge] of gateSegments.entries()){
    const f=scene.face(edge),w=edge.width;
    if(!i) {
      box(f,t.sand,0,1.092,-.224,w,2.428,.305);
      box(f,m.lime,0,2.362,-.218,w,.161,.412);
      continue;
    }
    const n=Math.ceil(w/4.087),span=w/n;
    box(f,t.sand,0,.313,-.261,w,.714,.343);
    for(const y of [.721,1.863])box(f,t.charcoal,0,y,-.239,w,.043,.069);
    for(let j=0;j<n;j++){
      const g=shift(f,-w/2+j*span,0);
      box(g,t.sand,0,1.105,-.247,.441,2.216,.463);
      box(g,t.warm,0,2.22,-.246,.531,.125,.537);
      box(g,m.stone,0,2.281,-.244,.595,.095,.589);
      const count=Math.max(6,Math.round(span/.191));
      for(let k=1;k<count;k++){
        const x=k*span/count;
        if(x<.214||x>span-.22)continue;
        sheet(t.charcoal,g,.562,1.976,x-.019,x+.019,-.231);
        t.charcoal.triangle(g(x-.042,1.962,-.231),g(x+.042,1.962,-.231),g(x,2.069,-.231));
      }
    }
  }
  const {u,d,w,length}=gateCage;
  const r=frame(scene,[u-w/2,d],[u+w/2,d]);
  for(let k=0;k<=8;k++){
    const v=(k/8-.5)*length;
    box(r,k===0||k===8?m.iron:m.aluminium,0,.748,v,.231,1.266,.105);
    if(k===0)continue;
    for(const s of [-1,1]){
      const x=w*.413*s;
      m.aluminium.strut(r(x,.202,v-length/8),r(x,1.372,v),.041);
      m.aluminium.strut(r(x,1.372,v-length/8),r(x,.202,v),.041);
    }
  }
  for(const [i,pt] of clinicEntry.plants.entries()) {
    const [x,z]=scene.local(pt);
    const h=6.76+Math.cos(i*4.77)*1.256;
    if(i%3===1)scene.trees.plants.tree('plane',x,.046,z,h,h*.319);
    else scene.trees.tree([x,.038,z],h,h*.311,6);
  }
}

function clinic(plot:FirstGround,draw:(scene:FirstDistrict,t:Paint,font:Font)=>void):ShanghaiSite {
  return {
    key:plot.key,ways:[],
    build(lots,material,font) {
      const site=block(plot.key,plot.anchor,lots,material);
      const scene=firstDistrict(site,plot,neighboringTrees(material,font,'Changqiao clinic'));
      const t=trim(scene);
      draw(scene,t,font);
      for(const batch of Object.values(t))batch.flush();
      return scene.finish();
    },
  };
}
export const changqiaoSites=[
  clinic(clinicNorth,north),clinic(clinicHall,hall),clinic(clinicSouth,south),clinic(clinicEntry,entry),
];
