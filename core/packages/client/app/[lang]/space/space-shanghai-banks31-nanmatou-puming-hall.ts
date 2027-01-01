import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { pavementBottom } from './space-shanghai-banks31-nanmatou-axes';
import { hallFrame, type HallFrame } from './space-shanghai-banks31-nanmatou-puming-frames';
import {
  hallEaves, hallFloor, hallKey, hallPlan, hallPoint, hallRear, hallWay, hallWidth,
} from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

// Seven long windows south of the skylight. The two bays at the other
// end flank the narrower flight of steps leading to the upper room.
const frontBays=[3.58,19.279,...Array.from({length:7},(_,j)=>34.681+j*6.579)];
const spring=8.341;

function archBay(f:HallFrame,u:number,v:number,r:number,back=false,door=false) {
  const {box,fan,arc,spokes}=f;
  const face=(d:number)=>v+(back?d:-d);
  const pane=back?'bay-window':'silk';
  const bottom=hallFloor+(door?.04:.238);
  box('mullion',u,face(.051),(bottom+spring)/2,2*r+.129,.137,spring-bottom+.066);
  box(pane,u,face(.133),(bottom+spring)/2,2*r,.042,spring-bottom);
  fan(pane,u,face(.16),spring,r,back);
  // Four radial glazing bars in each fan. Frame the upper section
  // separately from the tall panes and their paired stone piers.
  arc('mullion',u,face(.191),spring,r-.063,.117,back);
  arc('mullion',u,face(.183),spring,r*.621,.061,back);
  arc('rose-joint',u,face(.123),spring,r+.104,.035,back);
  spokes('mullion',u,face(.224),spring,.655*r,r-.032,.062,6);
  for (let i=-2;i<=2;i++) {
    const thick=Math.abs(i)===2?.083:.054;
    box('mullion',u+i*r/2,face(.183),(bottom+spring)/2,thick,.113,spring-bottom);
    if (i&&Math.abs(i)!==2) {
      const top=Math.sqrt((r*.635)**2-(i*r/2)**2);
      box('mullion',u+i*r/2,face(.203),spring+top*.5,.045,.083,top);
    }
  }
  for (const h of [1.778,4.078,6.362,spring])
    box('mullion',u,face(.179),h,2*r,.139,.054);
  for (const sign of [-1,1]) {
    const t=u+sign*(r+.336);
    box('dressed',t,face(.112),2.912,.374,.315,6.946);
    box('blush',t,face(.264),2.863,.261,.057,6.762);
    box('dressed',t,face(.213),6.32,.621,.491,.249);
    box('rose-joint',t,face(.211),6.141,.54,.41,.092);
    box('dressed',t,face(.276),-.157,.597,.452,.828);
    box('mullion',u+sign*r*.928,face(.19),3.949,.068,.18,4.599);
    if (!back) {
      box('bay-window',u+sign*r*.756,face(.156),2.871,.448*r,.018,6.121);
      box('honey',t,face(.462),6.446,.416,.123,.078);
      box('honey',u+sign*(r+.064),face(.112),8.204,.071,.142,3.379);
    }
  }
  box('dressed',u,face(.1),spring+r+.387,.251,.234,.636);
  box('rose-joint',u,face(.223),spring+r+.561,.094,.043,.271);
  if (door) {
    box('mullion',u,face(.849),2.986,2*r+.498,1.563,.171);
    box('zinc',u,face(1.639),2.917,2*r+.538,.079,.119);
    for (const sign of [-1,1]) box('zinc',u+sign*.177,face(.269),.917,.053,.076,.551);
  } else box('dressed',u,face(.103),-.391,2*r+.179,.295,.259);
}

function parapets(f:HallFrame) {
  const {box}=f;
  // Roof terraces on either side of the glass barrel. Keep the opening
  // free through both parapets. Flashings stand proud of the roof gravel.
  for (const [a,b,d] of [[.562,22.647,23.317],[31.071,hallWidth-.221,hallRear-.126]]) {
    const u=(a+b)/2,w=b-a;
    box('mullion',u,d/2,hallEaves+.108,w,d,.233);
    box('slate',u,d/2,hallEaves+.244,w-.56,d-.806,.071);
    for (const v of [0,d]) {
      box('dressed',u,v,hallEaves+.323,w+.246,.388,.715);
      box('zinc',u,v,hallEaves+.71,w+.364,.493,.104);
      box('honey',u,v-.19,hallEaves+.55,w-.649,.071,.052);
    }
    for (const x of [a,b]) {
      box('dressed',x,d/2,hallEaves+.338,.191,d-.359,.668);
      box('zinc',x,d/2,hallEaves+.661,.29,d-.299,.054);
    }
    const count=Math.ceil(w/3.038);
    for (let i=0;i<count;i++) {
      const x=a+(i+.5)*w/count;
      box('mullion',x,d/2,hallEaves+.274,.049,d-.884,.037);
    }
    for (const end of [.34,.69]) {
      const x=a+end*w,v=d-3.489;
      box('zinc',x,v,hallEaves+.473,3.077,2.856,.413);
      for (let i=-4;i<=4;i++) box('mullion',x+i*.298,v,hallEaves+.702,.175,2.542,.109);
      box('zinc',x+2.174,v,hallEaves+.432,1.584,.848,.254);
    }
  }
}

function roofLetters(p:Plot,f:HallFrame,font:Font) {
  const {box,face,xyz,arc}=f;
  const sign=p.paint('porcelain',0x737575,.262,.438,5.922);
  p.paint('arch-gold',0xc18c4a,.418,.354,1.173);
  const u=57.683,v=.27,y=14.713;
  for (const d of [-5.979,-3.839,-1.699,.441,2.581,4.721,6.837]) {
    box('mullion',u+d,v+.384,14.021,.062,.076,2.935);
    p.beam('mullion',xyz(u+d,v+.391,15.054),xyz(u+d,v+1.967,12.567),.069,4);
  }
  for (const h of [13.423,14.169,15.123]) box('mullion',u+.324,v+.291,h,13.883,.081,.062);
  printSign(p.g,face(u-1.378,v),font,'花嫁丽舍',[0,y,.182],10.423,2.06,sign);
  // The gilded arch sits on the left of the lettering and is a little
  // taller than the text. Continue the supports down to the roof slab.
  for (const [x,r,h] of [[u+5.142,.714,15.354],[u+6.831,.977,15.309]]) {
    arc('arch-gold',x,v-.217,h,r,.127);
    arc('arch-gold',x,v-.218,h,r*.63,.081);
    for (const s of [-1,1]) {
      box('arch-gold',x+s*(r+.052),v-.215,14.201,.111,.123,2.278);
      box('arch-gold',x+s*r*.496,v-.214,14.239,.089,.091,1.637);
    }
  }
}

export const weddingHall:ShanghaiSite={
  key:hallKey,ways:[],requires:[hallWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...hallPoint(39.54,11.182),'Puming riverside event hall');
    const f=hallFrame(p),{point,box}=f;
    const wall=hallPlan.map(q=>point(...q));
    p.slab('blush',wall,pavementBottom,hallEaves);
    for (const [y,w,h,k] of [[-.311,.279,.459,'rose-joint'],[6.421,.213,.183,'dressed'],
      [11.682,.347,.118,'dressed'],[11.94,.491,.244,'dressed'],[12.193,.712,.179,'dressed'],
    ] as const) p.line(k,wall,y,w,h,true);

    // Narrow courses of stone on the front. The ribs disappear behind
    // the deep windows and the two projecting entrances.
    for (let i=0;i<19;i++) box('rose-joint',39.04,-.004,.144+i*.628,77.392,.034,.018);
    for (const [i,u] of frontBays.entries()) archBay(f,u,0,2.054,false,i===8);
    for (const u of [3.571,10.146,16.782,34.681,41.26,47.839,54.418,60.997,67.576,74.155]) {
      archBay(f,u,u<31?23.631:hallRear,1.943,true);
    }
    // Keep the ends secondary to the two long faces. Rows of smaller
    // windows under continuous drip rails turn onto the riverside.
    for (const side of [-1,1]) {
      const edge=side<0?.329:hallWidth;
      for (let j=0;j<4;j++) {
        const v=3.56+j*5.119;
        for (let i=0;i<3;i++) {
          const y=1.539+3.712*i;
          box('dressed',edge+side*.045,v,y,.179,3.011,2.976);
          box(i===2&&j===1?'silk':'bay-window',edge+side*.141,v,y,.082,2.695,2.759);
          box('mullion',edge+side*.196,v,y+.748,.079,2.716,.067);
          for (const d of [-.516,.516]) box('mullion',edge+side*.197,v+d,y,.074,.076,2.757);
          box('dressed',edge+side*.207,v,y-1.415,.338,3.24,.151);
        }
        for (const dv of [-2.329,2.329]) box('dressed',edge+side*.087,v+dv,5.52,.229,.196,12.061);
      }
      for (const v of [1.192,21.856]) box('zinc',edge+side*.227,v,5.57,.13,.172,12.11);
      box('dressed',edge+side*.193,11.368,3.298,.266,21.262,.127);
    }
    parapets(f);
    roofLetters(p,f,font);
    return p.finish();
  },
};
