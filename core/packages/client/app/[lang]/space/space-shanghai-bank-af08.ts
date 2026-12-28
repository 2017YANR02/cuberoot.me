import { IcosahedronGeometry } from 'three';
import { between, block, front, length, localFace, panel, planPoint, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Long diagonal slab inside Jiyang Third Village, Lane 114 Xiying Road.
// https://www.openstreetmap.org/way/862247371
// https://www.openstreetmap.org/way/1431116172
// https://sh.zu.anjuke.com/fangyuan/4841641633260546 (six floors)
// https://m.fang.com/xiaoqu/photo/sh/1210756796.html (end walls and porches)
// Esri World Imagery shows the red continuous pitch and short bright stacks.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214329/439060
// Heights, four stair positions and individual window infills are estimates.
export const bankAF08: ShanghaiSite = {
  key: 'bankAF08',
  ways: [862247371],
  build(lots, material) {
    const { g, finish, outline, group } = block('Jiyang east Xiying terrace',[-1900,9349],lots,material);
    const [sw,nw,ne,se] = outline(862247371);
    const x=(length(sw,se)+length(nw,ne))/4, z=length(sw,nw)/2;
    const axis=localFace(...between(sw,ne,.5),Math.atan2(se[1]-sw[1],se[0]-sw[0]));
    const back=-z+.31, line=z-1.23, depth=line-back, mid=(line+back)/2;
    const a=planPoint(axis,-x,line), b=planPoint(axis,x,line);
    const c=planPoint(axis,x,back), d=planPoint(axis,-x,back);
    const frontRow=front(b,a), rear=front(d,c);
    const pitch=2.805, first=.039, cornice=first+6*pitch+.16;
    const buff=exteriorFinish(finish('Butter yellow render',0xe1c792,.04,.81,.043),'dash');
    const concrete=finish('Dove grey base',0x9ca09b,.08,.76,.032);
    const ivory=finish('Stone trim and casings',0xebe6d4,.11,.58,.064);
    const red=exteriorFinish(finish('Red clay roofing',0xa04c37,.047,.76,.035),'tile');
    const dark=finish('Dark reveals and iron',0x373c42,.28,.51,.019);
    const glazing=curtain(finish('Window infill',0x526875,.17,.205),'apartment');
    const lamp=finish('Lit interiors',0xf8bd76,.063,.39,.93);
    const opal=finish('Stair lights',0x8da5ab,.15,.32,.33);
    const leaf=bedding(finish('Evergreen beds',0x416b3b,.015,.813,.047));
    const sill=new Members(g,ivory), grey=new Members(g,concrete), steel=new Members(g,dark);
    const rooms=new Members(g,glazing), tile=new Members(g,red);
    const warm=new Members(g,lamp), cool=new Members(g,opal), stucco=new Members(g,buff);

    const slab=(w:number,h:number,y:number,out:number,m:Members)=>
      panel(g,axis,[w,h,depth+2*out],[0,y,mid],m.material);
    slab(2*x, cornice+.42,(cornice-.42)/2,0,stucco);
    slab(2*x+.054,4.81,1.985,.027,grey);
    slab(2*x+.068,.08,4.415,.034,sill);
    slab(2*x+.48,.245,cornice-.063,.24,sill);

    // Hip rafters and white return fascia visibly separate the pitched
    // roof from the six inhabited levels below it.
    const y0=cornice+.06, high=y0+2.124, span=x+.355;
    const l=axis(3.225-x,high,mid), r=axis(x-3.225,high,mid);
    const fore=z+.115, aft=back-.369;
    const fl=axis(-span,y0,fore), fr=axis(span,y0,fore);
    const bl=axis(-span,y0,aft), br=axis(span,y0,aft);
    tile.quad(fl,fr,r,l);
    tile.quad(br,bl,l,r);
    tile.triangle(bl,fl,l);
    tile.triangle(fr,br,r);
    tile.strut(l,r,.191,6);
    for (const pt of [fl,bl]) tile.strut(pt,l,.114);
    for (const pt of [fr,br]) tile.strut(pt,r,.114);
    const rim=.173;
    for (const edge of [fore,aft]) panel(g,axis,[2*span+rim,rim,rim],[0,y0,edge],ivory);
    for (const end of [-span,span]) {
      sill.strut(axis(end,y0,aft+rim/2),axis(end,y0,fore-rim/2),rim);
    }
    sill.quad(bl,br,fr,fl);

    function panelFace(m:Members,f:Face,u:number,y:number,w:number,h:number,out:number,
      id=0,row=0,panes=1) {
      const left=u-w/2, right=u+w/2;
      m.quad(f(right,y,out),f(right,y+h,out),f(left,y+h,out),f(left,y,out),
        5*id+panes,row,5*id,row+1);
    }
    function opening(f:Face,u:number,y:number,w:number,h:number,id:number,j:number,
      m=rooms,out=0) {
      // Offset the metal head, jambs and sill independently of the glass.
      const v=out+.041, rim=out+.137, t=y+h, l=u-w/2, r=u+w/2;
      steel.quad(f(l,y,v),f(l,t,v),f(l-.068,t+.065,rim),f(l-.068,y-.06,rim));
      steel.quad(f(r+.068,y-.06,rim),f(r+.068,t+.065,rim),f(r,t,v),f(r,y,v));
      steel.quad(f(l,t,v),f(r,t,v),f(r+.068,t+.065,rim),f(l-.068,t+.065,rim));
      sill.quad(f(l-.068,y-.06,rim),f(r+.068,y-.06,rim),f(r,y,v),f(l,y,v));
      panelFace(sill,f,u,y-.118,w+.203,.06,rim);
      panelFace(m,f,u,y,w,h,v,id,j,w>2.5?5:2);
      panelFace(sill,f,u,y,.054,h,v+.016);
      panelFace(steel,f,u,t-.311,w,.045,v+.02);
    }
    function condenser(f:Face,u:number,y:number,out:number) {
      panel(g,f,[.781,.525,.383],[u,y,out+.214],ivory);
      const cx=u-.082, r=.205;
      for (let n=0;n<8;n++) {
        const v=(j:number)=>f(cx+r*Math.cos(j*Math.PI/4),y+r*Math.sin(j*Math.PI/4),out+.419);
        steel.triangle(f(cx,y,out+.419),v(n),v(n+1));
      }
      panelFace(grey,f,u+.246,y-.156,.085,.311,out+.422);
    }
    function windowGuard(f:Face,u:number,y:number,w:number,h:number) {
      for (let i=-3;i<=3;i++) panelFace(steel,f,u+i*w/7,y,.033,h,.235);
      for (const v of [.06,h-.06]) {
        steel.quad(f(u-w/2,y+v,.239),f(u+w/2,y+v,.239),
          f(u+w/2,y+v,.044),f(u-w/2,y+v,.044));
        panelFace(sill,f,u,y+v,w,.064,.243);
      }
    }

    // In the estate photographs the gables are mostly blank. The small
    // service windows and outdoor condensers hug the north drainpipe.
    for (const [i,end] of [front(a,d),front(c,b)].entries()) {
      const hand=i?-1:1, u=-hand*(depth/2-1.73);
      sill.strut(end(u-hand*.976,-.31,.118),end(u-hand*.976,cornice,.118),.135);
      grey.strut(end(u+hand*.807,-.3,.087),end(u+hand*.807,cornice,.087),.072);
      steel.chain([end(-depth/2,3.155,.097),end(0,3.061,.097),end(depth/2,3.155,.097)],.045);
      for (let j=0;j<6;j++) {
        const y=first+j*pitch;
        opening(end,u,y+.866,1.062,1.495,80+i,j);
        if (j<2) windowGuard(end,u,y+.789,1.184,1.656);
        if (j>0) {
          const bracket=u+(j===2?hand*.91:0);
          condenser(end,bracket,y+.421,.022);
          for (const n of [-1,1]) {
            const p=bracket+n*.256;
            steel.strut(end(p,y-.063,.035),end(p,y+.17,.357),.043);
          }
        }
        if (j>1) panelFace(grey,end,0,y+.027,depth,.036,.032);
      }
    }

    // A solid spandrel and recessed sliding panels alternate with the
    // deeper, open clothes-drying recesses along the south elevation.
    function loggia(u:number,y:number,k:number,j:number) {
      const f=frontRow, w=3.446, l=u-w/2, r=u+w/2, edge=1.242;
      const body=j<2?grey:stucco;
      const open=(k+3*j)%9===1;
      const out=open ? .061 : edge-.103;
      const m=(k*11+j*4)%17===9?warm:(k+7*j)%13===2?cool:rooms;
      panelFace(body,f,u,y,w,.862,edge);
      panelFace(sill,f,u,y+.862,w,.119,edge+.014);
      panelFace(steel,f,u,y+pitch-.169,w,.169,edge);
      panelFace(m,f,u,y+.981,w,pitch-1.15,out,k,j,5);
      for (const side of [-1,1]) {
        const t=side<0?l:r;
        const lo=side<0 ? edge : .019, hi=side<0 ? .019 : edge;
        body.quad(f(t,y,lo),f(t,y+pitch,lo),f(t,y+pitch,hi),f(t,y,hi));
        panelFace(sill,f,t-side*.047,y,.094,pitch,edge+.017);
        if (open) {
          const inner=t-side*.084;
          grey.quad(f(inner,y+.981,hi),f(inner,y+pitch-.169,hi),
            f(inner,y+pitch-.169,lo),f(inner,y+.981,lo));
        }
      }
      const hi=y+pitch-.169;
      sill.quad(f(l,y+.981,edge+.014),f(r,y+.981,edge+.014),f(r,y+.981,out),f(l,y+.981,out));
      grey.quad(f(l,hi,out),f(r,hi,out),f(r,hi,edge),f(l,hi,edge));
      if (!j) grey.quad(f(l,y,.019),f(r,y,.019),f(r,y,edge),f(l,y,edge));
      if (j===5) sill.quad(f(l,y+pitch,edge),f(r,y+pitch,edge),f(r,y+pitch,.011),f(l,y+pitch,.011));
      for (const shift of [-1,0,1]) panelFace(sill,f,u+shift*.868,y+.981,.049,pitch-1.15,out+.021);
      if (open) steel.strut(f(l,y+1.135,edge),f(r,y+1.135,edge),.064);
      else panelFace(sill,f,u,y+pitch-.506,w,.054,out+.024);
      if ((k+2*j)%5===0) {
        for (const offset of [-1.25,1.25]) steel.strut(f(u+offset,hi,edge-.042),f(u+offset,hi+.155,edge+.739),.043);
        sill.strut(f(u-1.53,hi+.152,edge+.724),f(u+1.53,hi+.152,edge+.724),.041);
      } else if ((k+j*3)%7===4) {
        const shade=k%2?grey:steel;
        const a=f(l,hi-.217,edge+.547), b=f(r,hi-.217,edge+.547);
        const c=f(r,hi+.072,edge-.022), d=f(l,hi+.072,edge-.022);
        shade.quad(a,b,c,d);
        shade.quad(f(l,hi+.034,edge-.022),f(r,hi+.034,edge-.022),
          f(r,hi-.255,edge+.547),f(l,hi-.255,edge+.547));
        panelFace(sill,f,u,hi-.296,w,.079,edge+.547);
      }
    }

    for (let i=0;i<4;i++) {
      const u=(i-1.5)*x/2;
      const entry=-u;
      // The utility conduits share one service run from stair to stair.
      const half=x/4;
      for (const h of [2.84,2.986]) steel.chain([rear(entry-half,h,.123),
        rear(entry-4.33,h-.111,.134),rear(entry-1.5,h,.419),rear(entry+1.5,h,.419),
        rear(entry+4.33,h-.146,.134),rear(entry+half,h,.123)],.041);
      panel(g,rear,[2.824,cornice+.355,.497],[entry,(cornice-.437)/2,.153],concrete);
      panel(g,rear,[2.97,.15,.581],[entry,cornice-.044,.214],ivory);
      panel(g,rear,[2.092,2.308,.239],[entry,1.163,.469],dark);
      panel(g,rear,[2.917,.16,1.384],[entry,2.425,.968],ivory);
      panel(g,rear,[2.82,.258,.768],[entry,-.101,.705],concrete);
      panel(g,rear,[3.023,.228,.416],[entry,-.298,1.255],concrete);
      panelFace(warm,rear,entry,2.119,1.626,.139,.602);
      for (let j=0;j<5;j++) opening(rear,entry,first+j*pitch+3.058,1.467,1.638,
        72+i,j,(i+j*3)%4===0?warm:cool,.399);
      for (const sign of [-1,1]) {
        const k=i*2+(sign>0?1:0)+24;
        const living=u+sign*5.903, bed=u+sign*1.972;
        panelFace(cool,rear,entry+sign*.437,.598,.805,1.327,.603);
        steel.strut(rear(entry+sign*1.205,2.484,1.394),rear(entry+sign*1.205,2.906,.396),.067);
        sill.strut(frontRow(u+sign*3.872,-.248,.075),frontRow(u+sign*3.872,cornice,.075),.092);
        sill.strut(rear(entry-sign*1.643,-.316,.086),rear(entry-sign*1.643,cornice,.086),.115);
        grey.strut(rear(entry-sign*4.927,-.296,.074),rear(entry-sign*4.927,cornice,.074),.082);
        for (let j=0;j<6;j++) {
          const y=first+j*pitch;
          loggia(living,y,k,j);
          opening(frontRow,bed,y+.745,2.366,1.536,k+10,j,(k+3*j)%11===0?warm:rooms);
          opening(rear,entry-sign*3.46,y+1.135,1.631,1.121,k+20,j);
          const utility=entry-sign*6.425;
          opening(rear,utility,y+.853,1.98,1.446,k+30,j,(3*k+5*j)%13===1?warm:rooms);
          if (j===0 || (j===1 && k%2===0)) windowGuard(rear,utility,y+.756,2.097,1.61);
          if ((k*7+3*j)%5<2) condenser(frontRow,bed+sign*.677,y+.377,.023);
          if ((k*5+7*j)%9<5) condenser(rear,utility-sign*.579,y+.399,.033);
          if (j===0) windowGuard(frontRow,bed,y+.694,2.49,1.658);
        }
        panel(g,axis,[.676,1.243,.524],[u+sign*3.682,high-.643,mid-1.487],ivory);
        panel(g,axis,[.765,.162,.616],[u+sign*3.682,high+.012,mid-1.487],dark);
      }
      panel(g,frontRow,[x/2-.56,.511,.93],[u,-.118,1.91],leaf);
      for (let n=-2;n<=2;n++) {
        const radius=.53+((i+n+2)%3)*.139;
        g.add(new IcosahedronGeometry(1).scale(1.773,radius,.665),leaf,
          frontRow(u+n*2.994,.226,1.893));
      }
    }
    for (const m of [sill,grey,steel,rooms,tile,warm,cool,stucco]) m.flush();
    return group();
  },
};
