import { printSign } from './space-bund-chen-square-inscriptions';
import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { typeOnGround } from './space-shanghai-banks31-nanmatou-greenway-ink';
import {
  entranceKey, gateApron, gateColumns, laneLevel, lodgeWalls, runmaoAxis,
} from './space-shanghai-banks31-nanmatou-weishan-lanes-plan';
import { weishanBlocks } from './space-shanghai-banks31-nanmatou-weishan-plan';
import type { Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

export const weishanGate:ShanghaiSite={
  key:entranceKey,ways:[],requires:weishanBlocks.map(b=>b.way),
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(runmaoAxis)(94,48),'Runmao entrance and service roofs').palette();
    p.surface('rose-hip','enamel',0xaa4942,.178,.564,.022);
    p.surface('district-sign','enamel',0x15665d,.141,.566,.074);
    p.surface('grille-frame','aluminium',0x516069,.321,.446,.062);
    p.paint('gate-yellow',0xe7b440,.062,.692,.121);
    const {point,box,slab}=stations(p,runmaoAxis),h=laneLevel;
    const xyz=(u:number,v:number,y:number):Vec3=>{
      const [x,z]=point(u,v);
      return [x,y,z];
    };
    const outside:Face=(u,y,v=0)=>p.point(...xyz(-u,-v,y));
    slab('granite-pavers',gateApron,h);
    // The two small buildings facing Runmao Road and the two red-roof
    // sheds to the east all run along the cadastral boundary.
    for (const [i,[x0,v0,x1,v1,lift]] of lodgeWalls.entries()) {
      const w=x1-x0,d=v1-v0,x=(x0+x1)/2,v=(v0+v1)/2;
      const roof=h+lift,top=roof-(i===2?1.701:1.143),long=i<2;
      box('precast',x,v,(h+top)/2-.261,w,d,top-h+.523);
      box('lip',x,v,h+.274,w+.153,d+.154,.723);
      box('shell',x,v,top-.041,w+.796,d+.799,.187);
      const a=xyz(x0-.287,v0-.284,top),b=xyz(x1+.287,v0-.284,top);
      const c=xyz(x1+.287,v1+.284,top),e=xyz(x0-.287,v1+.284,top);
      const l=long?xyz(x0+.942,v,roof):xyz(x,v0+.965,roof);
      const r=long?xyz(x1-.942,v,roof):xyz(x,v1-.965,roof);
      if (long) {
        p.quad('rose-hip',a,l,r,b);p.quad('rose-hip',c,r,l,e);
        p.tri('rose-hip',b,r,c);p.tri('rose-hip',e,l,a);
      } else {
        p.quad('rose-hip',e,r,l,a);p.quad('rose-hip',b,l,r,c);
        p.tri('rose-hip',a,l,b);p.tri('rose-hip',c,r,e);
      }
      p.beam('rose-hip',l,r,.173,5);
      const n=Math.round((long?w:d)/3.318);
      for (let j=0;j<n;j++) {
        const q=(j+.5)/n;
        if (long) {
          const u=x0+w*q;
          box('ink',u,v0,.946,2.412,.161,1.758);
          box('pane',u,v0-.096,.941,2.262,.065,1.61);
          box('ink',u,v0-.152,.965,.066,.091,1.611);
          box('grille-frame',u,v1,1.446,1.717,.147,.664);
        } else {
          const s=v0+d*q;
          box('ink',x0,s,.659,.163,2.367,2.447);
          box('pane',x0-.103,s,.682,.081,2.211,2.297);
          box('ink',x0-.14,s,.697,.126,.089,2.368);
          box('grille-frame',x1,s,1.389,.183,1.851,.689);
        }
      }
    }

    box('ink',40.143,10.334,.988,.176,6.092,1.851);
    box('pane',40.04,10.339,.977,.106,5.947,1.692);
    for (const z of [8.773,10.335,11.894]) box('ink',39.974,z,1.017,.121,.085,1.708);
    box('ink',40.022,10.342,2.124,1.558,6.514,.117);
    box('light',39.421,10.339,2.046,.087,6.06,.053);
    for (const u of gateColumns) {
      box('precast',u,7.172,.471,.573,.614,2.691);
      box('lip',u,7.172,-.139,.656,.679,1.023);
      box('shell',u,7.172,1.821,.681,.713,.126);
    }
    box('precast',29.444,6.513,.274,1.944,.42,2.583);
    box('district-sign',29.352,6.261,1.427,1.143,.117,.331);
    printSign(p.g,outside,font,'1-34号',[-29.352,1.43,-6.188],.843,.187,p.finishMaterial('shell'));
    box('ink',29.352,6.283,.881,1.967,.079,.724);
    printSign(p.g,outside,font,'微山三村',[-29.352,.882,-6.224],1.652,.437,p.finishMaterial('shell'));
    // Leave the boom raised. Only its pivot, card readers and posts
    // touch the ground. Two pedestrian bollards protect the side gate.
    for (const u of [36.471,39.202]) for (let j=0;j<5;j++)
      box(j%2?'signal':'shell',u,8.842,h+.113+j*.213,.154,.164,.215);
    box('gate-yellow',35.344,8.593,.007,.358,.433,1.236);
    box('ink',35.344,8.593,.623,.328,.466,.287);
    for (let j=0;j<12;j++)
      box(j%2?'gate-yellow':'ink',35.173-j*.036,8.598,.678+j*.358,.119,.131,.37);
    for (const u of [35.844,36.855,38.965]) {
      box('grille-frame',u,7.796,.141,.284,.336,1.531);
      box('ink',u,7.787,.941,.313,.364,.268);
      box('light',u,7.598,.96,.228,.042,.06);
    }
    // One small parasol and table stand to the side of the guard room.
    // The canopy overhang is above the pedestrian approach to the readers.
    const su=38.818,sv=11.994;
    box('ink',su,sv,.726,.078,.078,2.679);
    box('lip',su,sv,.22,.867,.624,.088);
    const edge=(m:number,y:number)=>xyz(su+1.082*Math.cos(m*Math.PI/5),sv+1.082*Math.sin(m*Math.PI/5),y);
    for (let i=0;i<10;i++) {
      const mat=['gate-yellow','pane','signal','pane','district-sign'][i%5];
      p.tri(mat,xyz(su,sv,2.112),edge(i+1,1.665),edge(i,1.665));
      p.quad(mat,edge(i,1.542),edge(i,1.665),edge(i+1,1.665),edge(i+1,1.542));
      p.beam('shell',xyz(su,sv,2.079),edge(i,1.644),.028);
    }
    // Four stacked pairs of characters face motorists leaving the gate.
    const yellow='gate-yellow',Y=h+.021;
    for (const dx of [-1,1]) {
      for (const x of [32.759+dx*1.349,32.759+dx*1.842])
        box(yellow,x,12.036,Y,.073,5.692,.025);
      for (let i=0;i<9;i++) for (const dir of [-1,1]) {
        const x=32.759+1.582*dx,z=9.592+.605*i;
        p.beam(yellow,xyz(x-.253,z-.253*dir,Y),xyz(x+.253,z+.253*dir,Y),.082,4,.019);
      }
      box(yellow,32.759,12.035+dx*2.793,Y,3.758,.083,.029);
    }
    const words=['消防','通道','禁止','停车'];
    for (const [i,label] of words.entries())
      typeOnGround(p,font,(x,z)=>xyz(32.759+x,12.046-z,h+.037),label,1.931,.848,1.977-1.306*i,yellow);
    for (let i=0;i<15;i++) box(i%2?'ink':yellow,30.957+i*.305,13.338,Y+.044,.305,.329,.087);
    return p.finish();
  },
};
