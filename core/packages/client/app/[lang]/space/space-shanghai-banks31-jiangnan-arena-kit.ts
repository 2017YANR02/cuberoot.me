import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import type { Face } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import { sheet } from './space-shanghai-residential';
import { arenaAngle } from './space-shanghai-banks31-jiangnan-arena-plan';
import { signs, type Yard } from './space-shanghai-banks31-jiangnan-kit';

export function arenaKit(k:Yard,bearing=arenaAngle) {
  const {paint}=k;
  const {build}=k.axes([0,0],[Math.cos(bearing),Math.sin(bearing)]);
  const ribs=paint('Anodised fins',0xaaaeb2,.551,.343,.167,'aluminium');
  const trim=paint('Satin aluminium',0x777d85,.562,.417,.114);
  const face=paint('Black facade',0x30333c,.351,.591,.039,'cladding');
  const iron=paint('Powder coating',0x23262f,.361,.549,.031);
  const white=paint('Porcelain enamel',0xdbdbce,.191,.575,.315);
  const paving=paint('Forecourt',0x716f70,.092,.787,.063,'promenade');
  const glass=paint('Curtain glazing',0x345365,.497,.312,.038,'glass');
  const clear=paint('Shop glass',0xa8c0c1,.232,.185,.001);
  architecturalGlass(clear.material);
  const red=paint('Vermilion lettering',0xe16543,.193,.436,.934);
  const light=paint('White lightbox',0xfff2d9,.143,.495,1.576);
  return {...k,build,ribs,trim,face,iron,white,paving,glass,clear,red,light};
}
export type ArenaKit=ReturnType<typeof arenaKit>;

// The public city font subset does not include 竞. Complete this one
// glyph using the same outward face as the neighbouring enamel letters.
function jing(k:ArenaKit,f:Face,x:number,y:number,h:number,z:number) {
  const rows=[
    [7,0,7.6,1.46],[1.1,2.1,12.9,2.1],[3.3,2.6,4.4,5.15],[10.74,2.6,9.5,5.15],
    [.4,5.19,13.6,5.19],[2.33,6.71,11.82,6.71,11.82,9.72,2.33,9.72,2.33,6.4],
    [5.16,9.73,4.89,11.58,3.68,12.95,.44,14.06],[8.328,9.61,8.328,13.14,8.867,13.84,12.478,13.84,13.118,13.31,13.488,11.816],
  ];
  for(const [i,row] of rows.entries()) {
    const at=(a:number)=>f(x+h*((row[a]-7)/14+.092*(7-row[a+1])/14),y+h*(7-row[a+1])/14,z+i*.002);
    for(let j=2;j<row.length;j+=2)k.red.strut(at(j-2),at(j),.089*h,4,.027);
  }
}

// Static venue name only. Both elevations carry a framed display,
// a perforated lower lip and a run of uplights above the screen.
// https://www.jfdaily.com/news/detail?id=859680
export function arenaScreen(k:ArenaKit,f:Face,font:Font,main:boolean) {
  const {g,box,light,red,ribs,iron,trim}=k;
  const width=main?15.756:14.66,ht=main?8.482:7.681;
  const centre=main?11.942:11.43;
  box(iron,0,centre,.411,width+.183,ht+.184,.388,f);
  box(trim,0,centre,.628,width+.093,ht+.081,.086,f);
  box(iron,0,centre,.685,width,ht,.075,f);
  for(const s of signs) {
    const y=centre+s*(ht/2+.087);
    box(ribs,0,y,.471,width+.317,.089,.587,f);
    box(iron,s*width/2,centre,.433,.105,ht+.213,.637,f);
  }
  if(!main)return;
  printSign(g,f,font,'KING PRO LEAGUE',[0,centre+2.218,.752],5.619,.584,light.material);
  const row='上海KPL电竞中心';
  const pitch=1.543;
  for(const [j,c] of [...row].entries()) {
    const x=(j-4)*pitch,y=centre+.56;
    if(c==='竞')jing(k,f,x,y,1.361,.765);
    else {
      const latin=j>=2&&j<=4;
      printSign(g,f,font,c,[x,y,.758],1.365,latin?1.876:1.436,
        c==='电'?red.material:light.material,latin ? .145 : .093);
    }
  }
  for(let i=0;i<12;i++)box(trim,(i-5.5)*1.25,centre-ht/2-.16,.374,1.203,.125,.301,f);
}

export function doors(k:ArenaKit,f:Face,count:number,pitch:number) {
  const {box,trim,ribs,iron,clear,light,white}=k;
  const width=pitch*count;
  box(iron,0,.066,.267,width+.323,.136,.631,f);
  box(ribs,0,.138,.313,width+.345,.046,.642,f);
  box(iron,0,3.119,.177,width+.193,.163,.225,f);
  for(let i=0;i<count;i++) {
    const x=pitch*(i-(count-1)/2);
    const a=x-pitch/2;
    for(const h of [.266,2.977])box(trim,x,h,.248,pitch-.062,.137,.081,f);
    for(const s of signs) {
      const u=x+s*pitch/4;
      sheet(clear,f,.193,3.019,u-pitch/4+.029,u+pitch/4-.029,.234);
      box(ribs,x+s*.043,1.615,.252,.053,2.736,.076,f);
      box(white,u,1.163,.263,pitch/2-.123,.081,.052,f);
      const v=x+s*.183;
      ribs.strut(f(v,1.196,.379),f(v,1.902,.379),.056,7);
      for(const h of [1.223,1.875])ribs.strut(f(v,h,.219),f(v,h,.383),.054,6);
    }
    box(trim,a,1.604,.219,.132,3.139,.182,f);
    box(light,x,3.379,.331,pitch-.482,.044,.071,f);
  }
  box(trim,width/2,1.604,.219,.136,3.139,.182,f);
}
