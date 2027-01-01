import { counterclockwise, front, length, lettering, sides, type Face, type Plan } from './space-shanghai-block';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { haixiFront, haixiRows } from './space-shanghai-banks31-haichao-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import signs from './space-shanghai-inscriptions.json';

// Each roof spans its actual four corners. A hip at each end leaves
// enough room for the five paired vents visible along the long ridge.
function tiledRoof(k:StreetBlock,p:Plan,y:number,ridge:number,seed:number) {
  const {m}=k;
  const tile=new Members(k.g,k.finish('Clay tiles',[0x875345,0x845143,0x794d43,0x815043][seed],.01,.79,.038));
  const f=front(p[1],p[2]), half=length(p[1],p[2])/2;
  const d=(length(p[0],p[1])+length(p[2],p[3]))/4;
  const e=half-3.45,h=ridge-.123;
  const left=f(-e,h,-d),right=f(e,h,-d);
  const ne=f(half+.39,y,-2*d-.44),se=f(half+.39,y,.44);
  const nw=f(-half-.39,y,-2*d-.44),sw=f(-half-.39,y,.44);
  tile.quad(sw,se,right,left);
  tile.quad(ne,nw,left,right);
  tile.triangle(nw,sw,left);
  tile.triangle(se,ne,right);
  m.roof.strut(left,right,.198,6);
  for(const [tip,a,b] of [[left,nw,sw],[right,se,ne]]) {
    m.roof.strut(tip,a,.125);
    m.roof.strut(tip,b,.125);
    m.iron.strut(a,b,.137);
  }
  m.roof.strut(nw,ne,.177);
  m.roof.strut(sw,se,.177);
  for(let i=0;i<5;i++){
    const x=(i-2)*(half-5)/2;
    // Roof hatches have a narrow grille and a projecting slate cap.
    const z=-d-.51, lo=h-.94, hi=h-.063;
    box(m.trim,x,(lo+hi)/2,z-.735,1.35,hi-lo,1.62,f);
    panel(m.plant,x,h-.363,z+.082,.946,.422,f);
    box(m.roof,x,h,z-.735,1.563,.125,1.871,f);
  }
  tile.flush();
}

function compressor(k:StreetBlock,f:Face,x:number,base:number,z:number) {
  const {m}=k;
  box(m.trim,x,base+.228,z,.751,.498,.352,f);
  panel(m.plant,x-.088,base+.228,z+.179,.459,.415,f);
  box(m.iron,x,base-.053,z,.843,.056,.431,f);
}
function elevation(k:StreetBlock,f:Face,w:number,edge:number,base:number,roof:number,seed:number) {
  const {m}=k, end=edge%2===0,sun=edge===1;
  const count=end?4:Math.round(w/3.12), pitch=(w-(end?1.92:.97))/count;
  const rise=(roof-base)/5;
  for(let b=0;b<count;b++){
    const x=(b+.5-count/2)*pitch, stair=edge===3&&b%4===1;
    const bay=sun&&b%3!==1, small=end&&(b===1||b===2);
    if(small&&b===2)continue;
    const u=small?0:x,depth=bay?.503:stair?.163:.084;
    const width=small?.961:bay?pitch-.25:stair?1.22:end?1.602:1.793;
    const l=u-width/2,r=u+width/2;
    if(bay||stair) box(m.trim,u,(base+roof)/2,depth/2-.01,width+.196,roof-base,depth,f);
    for(let j=0;j<5;j++){
      const y=base+j*rise, high=y+(small?2.295:2.482),low=y+(small?1.079:bay?.843:.917);
      sheet(stair?m.plant:m.glass,f,low,high,l,r,depth,0,j%4,small?1:bay?3:2,j%4+1);
      box(m.trim,u,low-.044,depth-.012,width+.164,.108,.284,f);
      if(bay) {
        box(m.roof,u,y+.096,depth-.075,width+.323,.113,.386,f);
        for(const s of [-1,1]) panel(m.trim,u+s*width/6,(high+low)/2,depth+.024,.052,high-low,f);
      } else if((b+j+seed)%3!==0&&!stair&&!(edge===0&&seed>=2)){
        compressor(k,f,r+.091,y+.314,.24);
      }
      if(end&&!small) {
        box(m.roof,u,high+.149,.208,width+.437,.096,.48,f);
        if(j<2||((j+seed+b)%5===1)){
          for(let t=0;t<=9;t++)panel(m.iron,l+width*t/9,(high+low)/2,.364,.029,high-low,f);
          for(const a of [low+.036,high-.036])box(m.iron,u,a,.302,width+.12,.059,.156,f);
        }
      }
    }
    if(!end || edge===0 || seed>=2) {
      if(stair) {
        sheet(m.door,f,.049,2.592,u-1.03,u+1.03,.064,0,0,2,1);
        box(m.trim,u,2.726,.457,2.548,.159,1.134,f);
      } else if(!small){
        sheet(m.glass,f,.861,2.397,l,r,depth,0,1,bay?3:2,2);
        box(m.roof,u,.804,depth-.017,width+.143,.125,.274,f);
      }
    }
  }
  for(const a of [-1,1])box(m.trim,a*(w/2-.268),(roof+.12)/2,.058,.154,roof-.12,.183,f);
  box(m.trim,0,base-.014,.092,w+.094,.218,.252,f);
}

function shopfront(k:StreetBlock,p:Plan,depth:number,market:boolean,base:number) {
  const {m}=k, f=front(p[2],p[3]);
  const {plinth,width,steps}=haixiFront(p,depth);
  k.footing(plinth,base-.093,m.roof);
  for(const step of steps) k.footing(step.points,step.y,m.trim);
  const green=new Members(k.g,k.finish('Shop sign',market?0x078458:0x404f32,.17,.474,.375));
  const fabric=new Members(k.g,k.finish('Canopy',market?0x137d61:0x973c30,.042,.672,.109));
  const white=k.finish('Opal letters',0xfffbe7,.159,.292,1.217);
  const face:Face=(u,y,z=0)=>f(u,y,z+depth);
  const w=width/2;
  for(const side of [-1,1]){
    box(m.trim,w*side,.5*base,depth/2,.162,base,depth+.204,f);
    for(let i=0;i<3;i++){
      const x=(i+.5)*side*w/3, glass=w/3-.153;
      sheet(m.door,face,.445,2.883,x-glass/2,x+glass/2,.044,i,0,i+2,1);
      box(m.iron,x,1.644,.096,.057,2.413,.088,face);
      if(i===0)box(m.trim,x-.108*side,1.39,.174,.033,.497,.073,face);
      const post=(i+1)*side*w/3;
      box(m.trim,post,1.678,.173,.192,2.516,.362,face);
      box(m.iron,post,.729,.185,.216,.619,.375,face);
      if(!market)continue;
      for(let j=0;j<5;j++){
        const pad=side*((i+j/5)*w/3), end=pad+side*w/15;
        const a=Math.min(pad,end),b=Math.max(pad,end);
        fabric.quad(face(a,2.824,1.429),face(b,2.824,1.429),face(b,3.067,.31),face(a,3.067,.31));
        const mid=(a+b)/2;
        fabric.quad(face(a,2.755,1.43),face(mid,2.688,1.43),face(mid,2.826,1.43),face(a,2.826,1.43));
        fabric.quad(face(mid,2.688,1.43),face(b,2.755,1.43),face(b,2.826,1.43),face(mid,2.826,1.43));
      }
      m.iron.strut(face(post,2.596,.257),face(post,2.808,1.406),.044);
    }
  }
  if(market){
    m.iron.strut(face(-w,2.811,1.414),face(w,2.811,1.414),.061,6);
    // Lined underside prevents the awning disappearing from the top step.
    fabric.quad(face(-w,3.044,.312),face(w,3.044,.312),face(w,2.801,1.425),face(-w,2.801,1.425));
  }else{
    box(fabric,0,2.847,.796,width,.126,1.654,face);
  }
  box(m.iron,0,3.572,.185,width+.247,1.201,.448,face);
  box(green,0,3.579,.403,width+.092,1.046,.105,face);
  box(m.trim,0,4.121,.226,width+.318,.096,.682,face);
  const name=market?signs.haixiMarket:signs.haixiGreat;
  lettering(k.g,face,k.font,name,[market?.604:0,3.581,.49],market?8.873:5.81,.713,white,.076);
  if(market) {
    const x=-4.61;
    for(const sign of [-1,1]){
      m.letter.strut(face(x,3.251,.528),face(x+.389*sign,3.515,.528),.077);
      m.letter.strut(face(x,3.434,.524),face(x+.233*sign,3.841,.524),.164);
    }
  } else {
    for(const side of [-1,1]) {
      const x=side*5.32;
      box(fabric,x,3.581,.479,3.929,.987,.081,face);
      lettering(k.g,face,k.font,side<0?signs.haixiFood:signs.haixiFresh,[x,3.58,.554],side<0?3.236:1.748,.522,white,.065);
    }
  }
  green.flush(); fabric.flush();
}

export const haixiSites:ShanghaiSite[]=haixiRows.map((house,i)=>({
  key:house.key, ways:[house.way],
  build(lots,material,font) {
    const k=streetBlock(house.key,house.at,lots,material,font,[0xc2baaa,0xb7ae9c,0xbab6aa,0xb7b0a6][i],'apartment','cladding');
    const p=counterclockwise(k.outline(house.way)),y=house.top-2.42, base=house.shops?4.15:3.28;
    if(p.length!==4)throw Error('Check Haixi roof');
    k.footing(p,y);
    k.slab(p,y-.138,.188,k.m.trim);
    sides(p,(a,b,edge,width)=>elevation(k,front(a,b),width,edge,base,y,i));
    if(house.shops)shopfront(k,p,house.shops,i===0,base);
    tiledRoof(k,p,y,house.top,i);
    return k.complete();
  },
}));
