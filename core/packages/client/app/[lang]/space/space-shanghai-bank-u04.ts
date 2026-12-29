import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, front, length, offsetPoint, onFace, panel, planPoint, removeCollinearCaps,
  type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Unnamed wedge behind the Yangshupu Road frontage, way 1371845612.
// The district describes lime blue brick, timber, narrow dressed doors:
// https://www.shhk.gov.cn/xwzx/002006/20190508/7199b7c0-1af5-4569-b321-b3e6f25eeab3.html
// Two floors at the south end, https://blog.sina.com.cn/s/blog_5d1bdf480102w2n8.html
// Neighbourhood brick arches and casements, https://www.sohu.com/a/208203636_556717
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214186/439103
// The light grey roof has a straight north edge and five setbacks on the south.
// Two floors, parapet, openings and occupancy are estimates for this row.
// The named lane gate is on the other end of the block.
const way = 1371845612;
const signs = [-1,1];
const eave = 6.92, sill = .014;
type Cut = [x:number, width:number, bottom:number, top:number];

export const bankU04: ShanghaiSite = {
  key: 'bankU04', ways: [way],
  build(lots,material) {
    const {g,outline,finish,group} = block('Yangshupu inner lane wedge', [890,1], lots,material);
    const survey = outline(way);
    const [a,b,c,d] = survey;
    const rear=front(d,c), west=front(a,d), back=length(c,d);
    // Stations measured on the straight back wall at about 3.92 px/m.
    // Keep the short east return on the diagonal lot boundary.
    const at=(u:number,v:number)=>planPoint(rear,back/2-u,-v);
    const tip=between(c,b,.863), east=front(c,tip);
    const edge:Plan=[a,at(8.71,5.34),at(8.71,6.78),at(14.69,7.33),at(14.69,8.08),
      at(17.92,8.19),at(17.92,9.05),at(21.54,9.23),at(21.54,9.84),
      at(25.07,10.34),at(25.07,10.84),tip];
    const plan:Plan=[...edge,c,d];
    const brick=heritageFinish(finish('pale blue brick',0x99a39f,.03,.82,.052),'brick');
    const red=heritageFinish(finish('brick arches',0xa95d47,.04,.78,.061),'brick');
    const coping=heritageFinish(finish('stone dressings',0xd4c9b6,.06,.74,.104),'granite');
    const roof=heritageFinish(finish('grey roof',0x938c81,.052,.86,.024),'granite');
    const wood=heritageFinish(finish('chestnut joinery',0x57352d,.035,.67,.053),'wood');
    const paint=finish('green casements',0x375759,.09,.59,.083);
    const iron=finish('ironwork',0x302d29,.38,.53,.038);
    const shaded=heritageFinish(finish('shaded glass',0x405762,.21,.25,.045),'window');
    const warm=heritageFinish(finish('curtains at dusk',0xab8b65,.11,.28,.745),'window');
    const bars=new Members(g,iron), stone=new Members(g,coping);
    const box=(f:Face,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,t:number)=>
      panel(g,f,[w,h,t],[x,y,z],m);
    function mould(f:Face,p:Plan,z:number,t:number,m:THREE.Material,cuts:Cut[]=[]) {
      const shape=new THREE.Shape(p.map(([x,y])=>new THREE.Vector2(x,y)));
      for (const [u,w,lo,hi] of cuts) {
        const l=u-w/2, r=u+w/2;
        shape.holes.push(new THREE.Path([new THREE.Vector2(l,lo),new THREE.Vector2(l,hi),
          new THREE.Vector2(r,hi),new THREE.Vector2(r,lo)]));
      }
      const geo=new THREE.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false});
      removeCollinearCaps(geo);
      onFace(g,f,geo.translate(0,0,z),m);
    }
    function wall(f:Face,w:number,cuts:Cut[]) {
      // Return the opening to the woodwork. Keep door leaves in the reveal
      // rather than projecting into the narrow lane beyond the street wall.
      mould(f,[[-w/2,-.069],[w/2,-.069],[w/2,eave],[-w/2,eave]],-.226,.226,brick,cuts);
      box(f,red,0,3.426,.014,w,.157,.091);
      box(f,coping,0,3.54,.037,w,.086,.124);
      box(f,wood,0,eave-.161,.037,w,.135,.116);
    }
    g.extrude({points:survey},-.42,.113,roof);
    g.extrude({points:plan},-.334,.355,coping);
    g.extrude({points:plan},eave-.158,.188,wood);
    g.extrude({points:plan},eave+.018,.112,roof);

    function sash(f:Face,cut:Cut,seed:number,arch=false) {
      const [x,w,lo,hi]=cut, y=(lo+hi)/2, h=hi-lo;
      const lit=seed%7===0 || seed%7===3 || seed%7===4;
      const frame=seed%3===1 ? paint : wood;
      const count=w>1.51 ? 3 : 2;
      box(f,lit ? warm : shaded,x,y,-.195,w+.051,h+.049,.071);
      for (const side of signs) {
        box(f,frame,x+side*(w/2-.035),y,-.092,.097,h+.063,.165);
        box(f,frame,x,y+side*(h/2-.041),-.087,w-.129,.103,.163);
      }
      for (let j=1;j<count;j++) box(f,frame,x+w*(j/count-.5),y,-.103,.055,h-.104,.149);
      box(f,frame,x,hi-.412,-.082,w-.096,.069,.156);
      box(f,coping,x,lo-.073,.013,w+.32,.141,f===west ? .155 : .348);
      if (arch) {
        const r=w/2+.156;
        const head:Plan=Array.from({length:9},(_,j)=>{
          const u=j/4-1;
          return [x+u*r,hi+.243+.181*(1-u*u)];
        });
        mould(f,[[x-r,hi+.004],[x+r,hi+.004],...head.reverse()],-.07,.132,red);
        mould(f,[[x-.084,hi+.136],[x+.084,hi+.136],[x+.139,hi+.454],[x-.139,hi+.454]],.043,.071,coping);
        for (const s of signs) {
          for (const t of [.33,.68]) {
            stone.strut(f(x+s*r*t*.916,hi+.014,.061),f(x+s*r*t,hi+.227+.181*(1-t*t),.061),.017);
          }
        }
      } else box(f,red,x,hi+.108,.017,w+.297,.185,.114);
      if (seed%4===1) {
        // One louvred leaf folded flat against the wall.
        const side=seed%8===1 ? -1 : 1, u=x+side*(w/2+.359);
        box(f,paint,u,y,.049,.594,h,.112);
        for (let j=0;j<9;j++) box(f,wood,u,lo+(j+1)*h/10,.109,.48,.04,.059);
      }
    }
    function doorway(f:Face,cut:Cut,formal:boolean,lit:boolean) {
      const [x,w,lo,hi]=cut, door=hi-.433;
      box(f,wood,x,(lo+door)/2,-.157,w+.023,door-lo+.046,.095);
      box(f,lit ? warm : shaded,x,(hi+door)/2,-.163,w+.026,hi-door,.116);
      box(f,wood,x,door,-.087,w,.088,.126);
      box(f,iron,x,(lo+door)/2,-.093,.038,door-lo,.051);
      box(f,coping,x,lo-.051,.022,w+.31,.11,.302);
      box(f,roof,x,-.273,.306,w+.307,.191,.589);
      box(f,coping,x,-.143,.169,w+.237,.173,.323);
      for (const side of signs) {
        const u=x+side*(w/2+.078);
        box(f,coping,u,(lo+hi)/2,.014,.195,hi-lo+.124,.204);
        box(f,red,u,lo+.169,.037,.251,.379,.24);
        bars.strut(f(x+side*w*.168,door,-.097),f(x+side*w*.168,hi,-.097),.041);
        const handle=x+side*.105;
        bars.chain([f(handle,1.052,-.132),f(handle,1.052,-.022),
          f(handle,1.261,-.022),f(handle,1.261,-.132)],.028);
        const leaf=x+side*w*.239;
        for (const y of [.739,1.657]) {
          const corner=w*.168;
          bars.chain([f(leaf-corner,y-.327,-.098),f(leaf+corner,y-.327,-.098),
            f(leaf+corner,y+.327,-.098),f(leaf-corner,y+.327,-.098)],.032,4,true);
        }
      }
      box(f,coping,x,hi+.098,.048,w+.511,.208,.247);
      if (!formal) return;
      // Shallow broken pediment kept entirely over the threshold.
      box(f,red,x,hi+.25,.057,w+.633,.124,.271);
      for (const side of signs) {
        const l=x+side*(w/2+.297), r=x+side*.153;
        mould(f,[[l,hi+.302],[r,hi+.302],[r,hi+.558]],-.03,.145,coping);
        stone.strut(f(l,hi+.325,.132),f(r,hi+.579,.132),.091,4,.188);
      }
      box(f,coping,x,hi+.426,.076,.277,.305,.228);
    }
    const door=(x:number,w=1.267):Cut=>[x,w,sill+.039,2.648];
    const upper=(x:number,w:number):Cut=>[x,w,4.145,6.025];

    // The short transverse walls form the actual recesses. Doors and
    // windows follow each frontage rather than floating on the lot chord.
    for (let i=0;i<edge.length-1;i++) {
      const f=front(edge[i+1],edge[i]), w=length(edge[i],edge[i+1]);
      const cuts:Cut[]=[];
      if (i%2===0 && w>3) {
        const n=i===0 ? 2 : 1, pitch=w/n;
        for (let j=0;j<n;j++) {
          const pos=pitch*(j+.5-n/2), id=i===0 ? j : i/2+1;
          const hand=id%2 ? 1 : -1, narrow=pitch<4;
          const gate=door(pos+hand*(narrow ? .689 : .868),narrow ? .956 : 1.163);
          const pane:Cut=[pos-hand*(narrow ? .801 : .983),narrow ? .851 : 1.144,.946,2.681];
          const room=upper(pos,narrow ? 1.69 : 2.012);
          cuts.push(gate,pane,room);
          doorway(f,gate,true,id%3===1);
          sash(f,pane,8*id+2);
          sash(f,room,10+id,true);
        }
        if (i===0) box(f,red,0,3.44,.023,.242,6.886,.099);
      } else if (w>1.78) {
        const light=upper(0,.896), lower:Cut=[0,.866,1.209,2.523];
        cuts.push(light,lower);
        sash(f,light,8);
        sash(f,lower,10);
        for (const x of [-.286,-.097,.097,.286]) {
          bars.strut(f(x,1.172,.034),f(x,2.566,.034),.035);
        }
      }
      wall(f,w,cuts);
      if (i%2===0) {
        for (const s of signs) box(f,red,s*(w/2-.086),3.422,.018,.147,6.899,.107);
      } else {
        bars.strut(f(0,-.268,.041),f(0,eave,.041),.116,8);
        for (const h of [.62,3.176,5.865]) box(f,iron,0,h,.044,.186,.065,.143);
      }
    }
    const backCuts:Cut[]=[];
    for (let i=0;i<6;i++) {
      const y=(i-2.5)*back/6;
      const hand=i%2 ? 1 : -1;
      const service=upper(y+.116,1.543);
      backCuts.push(service);
      sash(rear,service,15+i);
      if (hand>0) {
        const postern=door(y,1.081);
        backCuts.push(postern);
        doorway(rear,postern,false,i===3);
      } else {
        const casement:Cut=[y,1.38,1.16,2.612];
        backCuts.push(casement);
        sash(rear,casement,20+i);
      }
    }
    wall(rear,back,backCuts);
    const end=upper(0,1.323);
    const low:Cut=[0,1.086,1.162,2.427];
    wall(west,length(a,d),[end,low]);
    sash(west,low,14);
    sash(west,end,10,true);
    const eastCuts:Cut[]=[];
    for (const s of signs) {
      const l:Cut=[s*2.782,1.53,1.095,2.743], h=upper(s*2.782,1.855);
      eastCuts.push(l,h);
      sash(east,l,s+17);
      sash(east,h,s+9,true);
    }
    wall(east,length(tip,c),eastCuts);
    // Each red return wraps the exposed corner facing the end of the lane.
    // The opposite corner has almost no margin to the road and stays flush.
    const last=front(tip,edge[edge.length-2]);
    for (let j=0;j<15;j++) {
      const y=.294+j*.441;
      const w=j%2 ? .231 : .417;
      box(last,red,length(tip,edge[edge.length-2])/2-w/2,y,.04,w,.186,.145);
      box(east,red,-length(tip,c)/2+w/2,y,.044,w,.186,.151);
    }
    for (let i=0;i<=6;i++) {
      const u=(i-3)*(back-.286)/6;
      box(rear,i%2 ? brick : red,u,3.442,.027,.249,6.898,.117);
      if (i>0 && i<6 && i%2===0) {
        bars.strut(rear(u,-.113,.113),rear(u,6.863,.113),.101,8);
        for (const h of [1.14,4.77]) box(rear,iron,u,h,.076,.124,.076,.209);
      }
    }
    // Mitre both faces around the short return walls so no cap ends hang
    // over the court or leave open joints at the five changes of direction.
    const loop=[d,...plan,a];
    const offset=(out:number)=>plan.map((_,i)=>offsetPoint(loop,i+1,out));
    g.extrude({points:offset(.013),holes:[offset(-.181)]},eave-.079,.617,brick);
    g.extrude({points:offset(.088),holes:[offset(-.209)]},eave+.465,.142,coping);
    for (const m of [stone,bars]) m.flush();
    return group();
  },
};
