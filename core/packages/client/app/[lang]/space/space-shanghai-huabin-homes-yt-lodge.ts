import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import type { block, Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { huabinProjection, huabinReturns } from './space-shanghai-huabin-homes-windows';
import { yingtaiAnnex, yingtaiFenceV, yingtaiShop, yingtaiShopWalls } from './space-shanghai-huabin-homes-yt-court-plan';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Materials=Record<'stone'|'warm'|'pane'|'bronze'|'steel'|'lamp',Members>;

// The solid plinth and three stone posts per side are visible from the
// street. Slender rails leave gaps to the greenery on the courtyard side.
function railings(f:Face,m:Materials) {
  const {west,width,front}=yingtaiShop;
  const face:Face=(x,y,d=0)=>f(west+width/2-x,y,front-yingtaiFenceV-d);
  for (const {left,right,inset} of yingtaiShopWalls) {
    const mid=(left+right)/2, span=right-left;
    box(face,m.stone,mid,.134,0,span,.972,.321);
    for (const y of [2.363,2.511]) box(face,m.steel,mid,y,0,span,.042,.066);
    const piers=[left+inset,mid,right-inset];
    for (const x of piers) {
      box(face,m.stone,x,1.284,0,.436,3.252,.428);
      box(face,m.bronze,x,2.914,0,.481,.079,.476);
      box(face,m.steel,x,2.613,-.238,.184,.643,.131);
      box(face,m.lamp,x,2.613,-.291,.11,.452,.077);
    }
    const edges=[left,...piers,right];
    for (let i=1;i<edges.length;i++) {
      const a=edges[i-1]+(i===1 ? 0 : .218), b=edges[i]-(i===edges.length-1 ? 0 : .218);
      const bars=Math.round((b-a)/.218);
      for(let j=0;j<bars;j++){
        const x=a+(j+.5)*(b-a)/bars;
        m.steel.strut(face(x,.612),face(x,2.521),.043,3);
      }
      if (i===1 || i===edges.length-1) continue;
      const x=(a+b)/2;
      box(face,m.steel,x,2.251,-.028,.523,.481,.085);
      const arc=(j:number,r:number)=>face(x+r*Math.cos(j*Math.PI/6),2.25+r*Math.sin(j*Math.PI/6),-.081);
      for (let j=0;j<12;j++) m.warm.quad(arc(j,.109),arc(j+1,.109),arc(j+1,.168),arc(j,.168));
    }
  }
}

// The perpendicular view fixes the rear roof corners. The oblique
// view puts them well above ground level. The six grilles below the
// western eave are pitched along the wall, as in the rectified view.
function rearWing(f:Face,m:Materials,wall:Members,green:Members,base:number,plinth:number) {
  const shop=yingtaiShop, u=shop.west+shop.width/2, joint=shop.front+shop.depth;
  const {west,east,front,back,height:h}=yingtaiAnnex;
  const at:Face=(x,y,z=0)=>f(u-x,y,shop.front-z);
  const westWall:Face=(v,y,d=0)=>at(west-d,y,v);
  const eastWall:Face=(v,y,d=0)=>at(east+d,y,-v);
  const north:Face=(x,y,d=0)=>at(-x,y,front-d);
  const south:Face=(x,y,d=0)=>at(x,y,back+d);
  // The short leg turns around the shop's west corner. Meet the two
  // wall faces on the same edge, including the underside of the eaves.
  const lip=.087, lo=h-.117;
  green.quad(at(west-lip,h,back+lip),at(east+lip,h,back+lip),at(east+lip,h,joint),at(west-lip,h,joint));
  green.quad(at(west-lip,h,joint),at(shop.west,h,joint),at(shop.west,h,front-lip),at(west-lip,h,front-lip));
  const outside=(face:Face,a:number,b:number,l:number,r:number,vents=false)=>{
    sheet(m.stone,face,base,plinth,a,b,0);
    if (!vents) sheet(wall,face,plinth,h,a,b,0);
    sheet(m.warm,face,lo,h,l,r,lip);
    m.stone.quad(face(a,lo),face(b,lo),face(r,lo,lip),face(l,lo,lip));
  };
  outside(north,-shop.west,-west,-shop.west,lip-west);
  outside(eastWall,-back,-joint,-back-lip,-joint);
  outside(south,west,east,west-lip,east+lip);
  outside(westWall,front,back,front-lip,back+lip,true);
  // Batch all jambs with the tiled wall. The same returns close the
  // openings in the distant mesh after the grille bars have gone.
  const sill=1.09,head=2.479;
  sheet(wall,westWall,plinth,sill,front,back,0);
  sheet(wall,westWall,head,h,front,back,0);
  let edge=front;
  for (let j=0;j<6;j++) {
    const v=(back+front)/2+(j-2.5)*3.15;
    const l=v-.667,r=v+.667,d=-.128;
    sheet(wall,westWall,sill,head,edge,l,0);
    huabinReturns(wall,westWall,l,r,sill,head,d);
    wall.quad(westWall(l,sill),westWall(r,sill),westWall(r,sill,d),westWall(l,sill,d));
    wall.quad(westWall(l,head,d),westWall(r,head,d),westWall(r,head),westWall(l,head));
    sheet(m.steel,westWall,sill,head,l,r,d);
    for (let i=1;i<4;i++) {
      const y=sill+(head-sill)*i/4;
      const high=y+.029, low=y-.029;
      sheet(m.stone,westWall,low,high,l,r,-.033);
      m.warm.quad(westWall(l,high,-.033),westWall(r,high,-.033),westWall(r,high,-.116),westWall(l,high,-.116));
      m.stone.quad(westWall(l,low,-.116),westWall(r,low,-.116),westWall(r,low,-.033),westWall(l,low,-.033));
    }
    const upright:Face=(u,y,z=0)=>westWall(v+u,y,z-.121);
    sheet(m.warm,upright,sill,head,-.027,.027,.102);
    huabinReturns(m.warm,upright,-.027,.027,sill,head,.102);
    if(j>=1 && j<=3)
      huabinProjection(westWall,m.warm,m.warm,m.stone,l-.042,r+.042,3.798,4.156,.102);
    edge=r;
  }
  sheet(wall,westWall,sill,head,edge,back,0);
}

// February 2020, looking south from Longrui Road. The wide opening has
// two sidelights. The narrow outer openings have the same canopy brackets.
export function yingtaiShopFront({g,finish}:ReturnType<typeof block>,face:Face,m:Materials,font:Font) {
  const {width,depth,height}=yingtaiShop, half=width/2;
  const f:Face=(x,y,d)=>face(x,y+yingtaiShop.base+.65,d);
  const wall=new Members(g,exteriorFinish(finish('Ivory shop tile',0xdfd5c9,.057,.751,.054),'cladding'));
  const cap=new Members(g,finish('Green parapet',0x486f5e,.105,.713,.166));
  const rim=new Members(g,finish('Lime fascia edge',0xbccb59,.181,.586,.078));
  const roof=new Members(g,finish('Blue service roof',0x526985,.144,.716,.041));
  const green=new Members(g,exteriorFinish(finish('Green roof',0x758766,.043,.853,.058),'tarmac'));
  const glass=new Members(g,architecturalGlass(finish('Canopy glass',0x93aaab,.38,.231,.001)));
  // The white lettering and the light behind the three transoms share a
  // batch. At distance only the panes survive, with no isolated strokes.
  const opal=new Members(g,finish('Shop opal',0xe4ecea,.243,.393,.487));
  // Keep the load-bearing rails with the roof lip so the distant shop
  // still carries all three canopies after the fittings drop out.
  const trim=new Members(g,finish('Canopy arms',0xacaea8,.427,.412,.06));
  const base=-.593,plinth=.563,head=4.049,eave=height-.209;
  // Close the wall around the three door openings. The glass, sill,
  // transom and opaque panels all meet the same recessed jambs.
  const pier=(l:number,r:number)=>{
    sheet(m.stone,f,base,plinth,l,r,0);
    sheet(wall,f,plinth,head,l,r,0);
  };
  const shopfront=(centre:number,w:number,sidelights=false)=>{
    const l=centre-w/2,r=centre+w/2,d=-.146;
    huabinReturns(wall,f,l,r,0,head,d);
    sheet(m.stone,f,base,0,l,r,0);
    m.stone.quad(f(l,0),f(r,0),f(r,0,d),f(l,0,d));
    sheet(m.pane,f,0,2.158,l,r,d);
    sheet(m.bronze,f,2.158,3.329,l,r,d);
    sheet(opal,f,3.329,head,l,r,d);
    sheet(glass,f,3.329,3.847,l,r,d+.048);
    box(f,m.bronze,centre,.034,-.097,w,.068,.109);
    box(f,m.bronze,centre,(3.847+head)/2,-.097,w,head-3.847,.109);
    for (const y of [2.16,3.328,3.842]) box(f,m.steel,centre,y,-.097,w,.063,.126);
    for (const s of [-1,1]) {
      box(f,m.steel,centre+s*(w/2-.034),head/2,-.083,.068,head,.135);
      if (sidelights) box(f,m.bronze,centre+s*.931,head/2,-.06,.451,head,.184);
      const x=centre+s*.638;
      box(f,trim,x,3.116,.426,.051,.073,1.128);
      m.steel.strut(f(x,3.116,.91),f(x,3.512,-.067),.031);
      box(f,m.steel,x,3.512,-.081,.087,.107,.139);
      if (sidelights) {
        const handle=centre+s*.154;
        m.bronze.strut(f(handle,.867,-.041),f(handle,1.361,-.041),.034);
        for (const y of [.896,1.332]) m.bronze.strut(f(handle,y,-.15),f(handle,y,-.041),.026);
      }
    }
    if (sidelights) box(f,m.steel,centre,1.1,-.102,.038,2.131,.108);
    // The canopy uses the same clear sheet as the transom cover.
    const canopy=.888;
    glass.quad(f(centre-canopy,3.156,1.02),f(centre+canopy,3.156,1.02),
      f(centre+canopy,3.156,-.13),f(centre-canopy,3.156,-.13));
    box(f,trim,centre,3.151,1.02,2*canopy,.046,.031);
  };
  let edge=-half;
  for (const [x,w,centre] of [[-4.846,1.668,false],[-.13,4.004,true],[4.474,1.668,false]] as const) {
    pier(edge,x-w/2);
    shopfront(x,w,centre);
    edge=x+w/2;
  }
  pier(edge,half);
  for (const x of [-6.694,-3.117,2.708,6.47]) {
    box(f,m.bronze,x,3.2,.043,.262,.097,.107);
    box(f,m.lamp,x,3.157,.072,.196,.031,.051);
  }
  // The roof has a narrow green cap all round. Only the short
  // returns of the fascia itself carry the dark green sign colour.
  const fascia=1.433, band=4.867, lip=.071;
  huabinReturns(m.stone,f,half,-half,base,plinth,-depth);
  huabinReturns(wall,f,half,-half,plinth,head,-depth);
  const back:Face=(x,y,d=0)=>f(-x,y,-depth-d);
  sheet(m.stone,back,base,plinth,-half,half,0);
  sheet(wall,back,plinth,eave,-half,half,0);
  const end:Face=(x,y,d=0)=>f(x,y,d-fascia);
  huabinReturns(wall,end,half,-half,head,eave,fascia-depth);
  const inset=.214, length=depth-fascia;
  const inner=half-inset, rear=inset-depth;
  roof.quad(f(-inner,eave,-fascia),f(inner,eave,-fascia),f(inner,eave,rear),f(-inner,eave,rear));
  // Mitre the overhangs to keep the coping and inner returns closed
  // around both corners. The lower band meets the pipe at the west.
  function parapet(at:Face,a:number,b:number,left:boolean,right:boolean) {
    const l=(y:number,d:number)=>at(a-(left ? d : 0),y,d);
    const r=(y:number,d:number)=>at(b+(right ? d : 0),y,d);
    sheet(wall,at,eave,height,a,b,0);
    wall.quad(r(eave,-inset),l(eave,-inset),l(height,-inset),r(height,-inset));
    const d=.064, low=height-lip;
    m.warm.quad(l(low,d),r(low,d),r(height,d),l(height,d));
    m.stone.quad(l(low,0),r(low,0),r(low,d),l(low,d));
    rim.quad(l(height,d),r(height,d),r(height,-inset),l(height,-inset));
  }
  for (const s of [-1,1]) {
    const side:Face=(u,y,d=0)=>f(s*(half+d),y,-s*u);
    const a=s>0 ? fascia : -depth, b=s>0 ? depth : -fascia;
    parapet(side,a,b,s<0,s>0);
    huabinProjection(side,m.warm,m.warm,m.stone,a,b,band-.043,band+.044,.061);
  }
  parapet(back,-half,half,true,true);
  huabinProjection(back,m.warm,m.warm,m.stone,-half-.061,half+.061,band-.043,band+.044,.061);
  for (let i=1;i<6;i++) {
    const d=fascia+(length-inset)*i/6;
    m.warm.quad(f(-inner,eave+.017,.021-d),f(inner,eave+.017,.021-d),
      f(inner,eave+.017,-d-.021),f(-inner,eave+.017,-d-.021));
  }
  // A pipe can be seen against the west wall in both oblique views.
  // Seat it close enough to the wall to clear the walking camera.
  const pipe=half+.063;
  const drop=(y:number)=>f(pipe,y,-5.15);
  m.warm.strut(drop(-.373),drop(band-.104),.106,8);
  box(f,m.warm,half+.091,band-.097,-5.15,.188,.276,.232);
  for (const y of [.36,2.13,4.26])
    box(f,m.stone,pipe,y,-5.15,.131,.043,.136);
  box(f,rim,0,head+.054,(.2-fascia)/2,width+.068,.108,fascia+.2);
  box(f,cap,0,(head+height+.108)/2,(.186-fascia)/2,width+.057,height-head-.108,fascia+.186);
  box(f,trim,0,height-.029,(.19-fascia)/2,width+.104,.06,fascia+.242);
  printSign(g,f,font,'Lianjia',[-1.081,5.156,.211],2.813,.862,opal.material);
  printSign(g,f,font,'链家',[1.416,5.152,.211],1.682,.771,opal.material);
  rearWing(f,m,wall,green,base,plinth);
  railings(f,m);
  for (const a of [wall,cap,rim,roof,green,glass,opal,trim]) a.flush();
}
