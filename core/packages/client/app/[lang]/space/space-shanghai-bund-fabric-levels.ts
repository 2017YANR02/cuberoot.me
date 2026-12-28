import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { level, pi, postcardWall, type Market } from './space-shanghai-bund-fabric-kit';
import { opening } from './space-shanghai-bund-fabric-shell';
import { inscription } from './space-shanghai-bund-fabric-signs';
import type { Members } from './space-shanghai-tower-members';

function escalators(k: Market) {
  const {m,rect} = k;
  const [[west,north],,[east,south]]=opening;
  const mid=(north+south)/2, count=24, run=(east-west)/count;
  const lanes=[(north+mid)*.5,(south+mid)*.5];

  for (let storey=0;storey<2;storey++) {
    const lo=level[storey], hi=level[storey+1], rise=(hi-lo)/count;
    for (const z of lanes) {
      const l=z-.587,r=z+.587;
      // Parallel, stationary flights. The 187.5 mm risers are walkable with
      // the ordinary BundWalk geometry, including the upper comb plates.
      for (let j=0;j<count;j++) {
        const x=west+j*run, y=hi-j*rise;
        m.silver.quad([x,y,l],[x,y,r],[x+run,y,r],[x+run,y,l]);
        m.steel.quad([x+run,y,l],[x+run,y,r],[x+run,y-rise,r],[x+run,y-rise,l]);
        m.gold.quad([x+run-.025,y+.002,l],[x+run-.025,y+.002,r],[x+run-.006,y+.002,r],[x+run-.006,y+.002,l]);
      }
      m.steel.quad([west,hi-.462,l],[east,lo-.462,l],[east,lo-.462,r],[west,hi-.462,r]);
      for (const v of [l,r]) {
        const outside=v+(v<z?-.046:.046);
        m.silver.quad([west,hi-.462,v],[west,hi+.221,v],[east,lo+.221,v],[east,lo-.462,v]);
        m.glass.quad([west,hi+.15,v],[west,hi+1.048,v],[east,lo+1.048,v],[east,lo+.15,v]);
        for (const h of [.071,.184,1.01]) m.steel.strut([west,hi+h,v],[east,lo+h,v],.064);
        m.ink.chain([[west-.57,hi+.23,v],[west-.57,hi+.836,v],[west-.38,hi+1.056,v],
          [west,hi+1.056,v],[east,lo+1.056,v],[east+.38,lo+1.056,v],[east+.57,lo+.836,v],[east+.57,lo+.23,v]],.072,6);
        for (const [x,y,s] of [[west,hi,-1],[east,lo,1]]) {
          m.glass.quad([x,y,v],[x,y+1.029,v],[x+.53*s,y+.852,v],[x+.53*s,y,v]);
          m.lamp.strut([x+s*.12,y+.103,outside],[x+s*.42,y+.103,outside],.021,4);
        }
      }
      for (const [x,y] of [[west-.277,hi],[east+.277,lo]]) {
        rect(m.silver,x,y+.011,z,.541,.022,1.171);
        for (let d=-3;d<=3;d++) rect(m.steel,x,y+.024,z+d*.133,.406,.005,.008);
      }
    }
    // Close the slot next to each flight. The gallery guard stands on the
    // upper floor, independently of the handrail travelling up the incline.
    for (const z of [north+.025,mid,south-.025]) {
      m.steel.quad([west,hi-.314,z],[west,hi+.149,z],[east,lo+.149,z],[east,lo-.314,z]);
    }
    for (const z of [north-.042,south+.042]) {
      m.glass.quad([west,hi,z],[west,hi+1.056,z],[east,hi+1.056,z],[east,hi,z]);
      for (const h of [.055,1.067]) m.steel.strut([west,hi+h,z],[east,hi+h,z],.067);
      for(let j=0;j<=6;j++) m.silver.strut([west+1.36*j,hi,z],[west+1.36*j,hi+1.055,z],.043);
    }
    if (storey===1) {
      m.silver.strut([east,hi+1.065,north],[east,hi+1.065,south],.087);
      m.glass.quad([east,hi,north],[east,hi+1.037,north],[east,hi+1.037,south],[east,hi,south]);
    } else {
      rect(m.steel,west-.06,(hi+lo-.02)/2,mid,.12,hi-lo-.02,south-north);
    }
  }
}

function soffits(k:Market, floor:number) {
  const {m} = k;
  const y=level[floor]+3.29;
  function tile(b:Members,x:number,z:number,dx:number,dz:number,h:number) {
    b.quad([x-dx/2,h,z-dz/2],[x+dx/2,h,z-dz/2],[x+dx/2,h,z+dz/2],[x-dx/2,h,z+dz/2]);
  }
  function grid(x0:number,x1:number,z0:number,z1:number) {
    const n=Math.round((x1-x0)/.62), t=Math.round((z1-z0)/.63);
    for(let i=1;i<n;i++) tile(m.silver,x0+i*(x1-x0)/n,(z0+z1)/2,.013,z1-z0,y-.009);
    for(let i=1;i<t;i++) tile(m.silver,(x0+x1)/2,z0+i*(z1-z0)/t,x1-x0,.013,y-.01);
  }
  function lamp(x:number,z:number,w=.584,d=.568) {
    tile(m.silver,x,z,w+.081,d+.081,y-.017);
    tile(m.lamp,x,z,w,d,y-.029);
  }
  function grille(x:number,z:number) {
    tile(m.steel,x,z,.56,.54,y-.018);
    for(let i=0;i<6;i++) tile(m.silver,x,z-.21+.084*i,.533,.043,y-.034);
  }
  grid(24.0,floor===0?61:57.6,21.055,24.063);
  grid(34,floor===1 ? postcardWall : 47.92,15.06,17.65);
  grid(34,37.98,17.67,21.034);
  grid(46.19,47.92,17.67,21.034);
  for (let i=0;i<11;i++) {
    const x=25.66+3.082*i;
    lamp(x,22.55);
    if (i%3===0) grille(x+1.258,22.55);
    if (floor===0) lamp(x,33.041);
  }
  lamp(36.26,16.36);
  lamp(42.17,16.36);
  lamp(45.6,16.36);
  lamp(35.95,19.78,.391,.365);
  if (floor===0) {
    grid(24,57.6,31.55,34.54);
    grid(37.77,41.03,24.086,31.528);
    grid(37.77,41.03,34.552,40.593);
    lamp(59.28,22.55);
    lamp(39.4,25.58);
    lamp(39.4,29.05);
    lamp(39.4,35.79);
    lamp(39.4,39.09);
    grille(39.4,27.46);
    grille(39.4,37.47);
  }
}

function heritageWall(k:Market) {
  const {m,facePanel,box,across}=k, y=level[1];
  const f=localFace(34,15.074,0);
  facePanel(m.ivory,f,6.96,y+1.634,.012,13.907,3.257);
  box(m.steel,f,6.96,y+.065,.032,13.91,.13,.061);
  inscription(k,m.wine,f,'南外滩量身定制中心',1.983,y+2.634,.044,3.05,.246,true);
  inscription(k,m.wine,f,'South Bund Custom Tailoring Center',1.983,y+2.394,.046,2.966,.092);
  inscription(k,m.wine,f,'DONGJIADU',5.222,y+2.616,.046,1.942,.203);
  across(m.steel,f,.1,13.8,y+3.103,.648,.057);
  for(let i=0;i<6;i++) {
    const u=1.147+2.213*i;
    m.silver.strut(f(u,y+3.127,.648),f(u,y+2.953,.493),.096,8);
    m.lamp.strut(f(u,y+2.951,.489),f(u,y+2.932,.467),.087,8);
  }
  // Dated subjects, in order: the original market, the 2006 move to
  // Lujiabang and the 2026 renewal. This is a simplified gallery timeline.
  for(const [i,date] of ['1996','2006','2026'].entries()) {
    const u=1.246+i*1.99, cy=y+1.713;
    const disc=(r:number,d:number,b:Members)=>{
      for(let j=0;j<20;j++){
        const at=(n:number)=>f(u+r*Math.cos(pi*n/10),cy+r*Math.sin(pi*n/10),d);
        b.triangle(f(u,cy,d),at(j),at(j+1));
      }
    };
    disc(.505,.035,m.wine);
    disc(.482,.042,m.taupe);
    // Three medallions show the lane, the covered hall and the corner
    // drum. These are small architectural reliefs, not copies of the photos.
    if(i===2) {
      facePanel(m.copper,f,u,cy-.034,.057,.743,.331);
      facePanel(m.ivory,f,u+.062,cy+.065,.069,.31,.463);
      facePanel(m.band,f,u+.062,cy+.298,.077,.339,.064);
      for(const offset of [-.294,-.164,.282]) facePanel(m.navy,f,u+offset,cy-.039,.074,.083,.19);
    } else {
      for(const side of [-1,1]) {
        m.ink.quad(f(u+side*.39,cy+.13,.054),f(u+side*.075,cy-.04,.054),f(u+side*.075,cy-.224,.054),f(u+side*.39,cy-.181,.054));
        m.wine.triangle(f(u+side*.45,cy+.165,.072),f(u+side*.214,cy+.324,.072),f(u+side*.026,cy-.052,.072));
        for(let j=0;j<4;j++) facePanel(m.box,f,u+side*(.118+j*.067),cy-.109+j*.027,.069,.04,.046);
      }
      if (i===1) across(m.steel,f,u-.306,u+.306,cy+.219,.088,.057);
    }
    inscription(k,m.wine,f,date,u,y+.985,.043,.567,.151);
  }
  // Garment pattern, Shanghai skyline and swatches on the right panel.
  box(m.box,f,9.835,y+1.686,.062,6.948,1.526,.069);
  for(let i=0;i<23;i++) {
    const h=.087+.027*((i*3)%7);
    facePanel(m.taupe,f,7.822+.219*i,y+2.57+h*.5,.058,.18,h);
  }
  inscription(k,m.ink,f,'SHANGHAI',11.615,y+1.682,.111,2.64,.294);
  for(let j=0;j<6;j++) facePanel(k.cloth[j],f,6.963+.56*j,y+1.7,.113,.497,1.04-.083*j);
  const stitch=(t:number)=>f(t,y+.519+.146*Math.cos(.922*t),.046);
  for(let i=0;i<59;i++) m.wine.strut(stitch(.17+.233*i),stitch(.276+.233*i),.012);
}

function exchange(k:Market) {
  const {m,box,facePanel}=k, y=level[1];
  const f=localFace(34.062,16.365,-pi/2);
  box(m.plaster,f,0,y+1.142,.19,1.802,2.284,.38);
  box(m.navy,f,0,y+2.08,.423,1.825,.394,.144);
  inscription(k,m.box,f,'交通银行',-.232,y+2.131,.499,.678,.179,true);
  inscription(k,m.box,f,'EXCHANGE',.55,y+2.054,.499,.441,.088);
  box(m.silver,f,-.367,y+.926,.461,.822,1.83,.138);
  box(m.ink,f,-.367,y+1.047,.543,.672,.844,.091);
  facePanel(m.navy,f,-.367,y+1.107,.598,.594,.433);
  facePanel(m.box,f,-.367,y+1.222,.604,.516,.065);
  for(let j=0;j<3;j++) facePanel(m.teal,f,-.533+j*.167,y+1.016,.604,.14,.074);
  for(const x of [-.576,-.153]) {
    box(m.ink,f,x,y+.537,.549,.302,.167,.091);
    facePanel(m.silver,f,x,y+.59,.598,.237,.03);
  }
  box(m.silver,f,-.365,y+.222,.553,.676,.283,.194);
  facePanel(m.ink,f,-.365,y+.242,.656,.424,.091);
  box(m.plaster,f,-.367,y+1.658,.579,.917,.156,.287);
  facePanel(m.lamp,f,-.367,y+1.635,.726,.32,.051);
  facePanel(m.navy,f,.401,y+1.308,.393,.696,.858);
  for(let j=0;j<8;j++)facePanel(m.ivory,f,.396,y+1.598-.083*j,.407,.56-.027*(j%3),.015);
}

function postcards(k:Market) {
  const {m,box,facePanel}=k, y=level[1];
  const f=localFace(postcardWall-.029,16.36,pi/2);
  facePanel(m.rose,f,0,y+1.55,.011,2.447,3.075);
  facePanel(m.ivory,f,0,y+1.931,.017,2.419,1.979);
  inscription(k,m.ink,f,'POSTCARDS',0,y+2.418,.039,1.548,.198);
  for(const side of [-1,1]) {
    const c=.496*side;
    box(m.wood,f,c,y+1.596,.061,.963,.934,.076);
    facePanel(m.taupe,f,c,y+1.592,.106,.906,.888);
    for(let i=0;i<12;i++) {
      const u=c+(i%3-1)*.252+.049*Math.sin(i*1.82), v=y+1.279+.193*Math.floor(i/3)+.037*Math.cos(i*2.32);
      const w=i%3 ? .136 : .183;
      const a=i*.13+.1, p=(s:number,t:number)=>f(u+s*Math.cos(a)-t*Math.sin(a),v+s*Math.sin(a)+t*Math.cos(a),.121);
      k.cloth[(i+(side>0?1:3))%7].quad(p(-w/2,-.057),p(w/2,-.057),p(w/2,.057),p(-w/2,.057));
      facePanel(m.gold,f,u,v+.016,.125,.019,.022);
    }
    box(m.plaster,f,side*.862,y+.391,.393,.061,.782,.062);
  }
  box(m.plaster,f,0,y+.806,.274,1.934,.056,.485);
  box(m.ivory,f,-.477,y+.863,.31,.289,.057,.16);
  m.wine.strut(f(.163,y+.842,.282),f(.337,y+.842,.378),.017,6);
}

function coffee(k:Market) {
  const {m,box,facePanel,up} = k, f=localFace(39.1,15.09,0),y=level[0];
  box(m.wood,f,0,y+.487,.562,4.41,.974,.776);
  for(let i=0;i<26;i++)up(m.taupe,f,-2.06+.165*i,y+.058,y+.914,.966,.019);
  box(m.ivory,f,0,y+.995,.567,4.5,.072,.865);
  box(m.wood,f,0,y+2.201,.047,4.437,.857,.141);
  facePanel(m.steel,f,0,y+2.201,.12,4.4,.829);
  inscription(k,m.box,f,'COFFEE',0,y+2.204,.149,1.58,.292);
  for (const side of [-1,1]) {
    box(m.silver,f,side*.382,y+1.269,.556,.053,.467,.473);
    box(m.ink,f,side*.188,y+1.372,.668,.072,.191,.077);
    m.wood.strut(f(side*.188,y+1.32,.649),f(side*.188,y+1.32,.841),.042,6);
  }
  box(m.silver,f,0,y+1.503,.547,.852,.156,.496);
  box(m.ink,f,0,y+1.404,.455,.796,.228,.254);
  for(let i=0;i<4;i++) {
    const x=-1.65+.216*i;
    k.g.add(new THREE.CylinderGeometry(.069,.047,.176,8),m.ivory.material,f(x,y+1.119,.599));
    k.g.add(new THREE.CylinderGeometry(.074,.073,.019,8),m.steel.material,f(x,y+1.208,.599));
  }
  for (const x of [2.916,3.972,5.029]) {
    k.g.add(new THREE.CylinderGeometry(.248,.245,.11,12),m.wood.material,f(x,y+.466,.932));
    m.steel.strut(f(x,y+.014,.932),f(x,y+.425,.932),.058,8);
    k.g.add(new THREE.CylinderGeometry(.19,.226,.044,10),m.steel.material,f(x,y+.023,.932));
  }
  box(m.wood,f,3.97,y+.877,.309,3.519,.058,.595);
}

export function levels(k: Market) {
  escalators(k);
  for(let j=0;j<level.length;j++) soffits(k,j);
  heritageWall(k);
  exchange(k);
  postcards(k);
  coffee(k);
}
