import * as THREE from 'three';
import { furniture } from './space-shanghai-south-stregis-furniture';
import { both, pi, terrace, type Hotel } from './space-shanghai-south-stregis-kit';

// The last storey is a recessed restaurant with a generous open corner.
// Only a thin outer granite rim continues above the glass balustrades.
export function spago(k: Hotel) {
  const { at, m, pane, box, disc, add, rod }=k;
  const { chair, table, sofa, flowers }=furniture(k);
  const h=5.233;
  function rail(length:number,n:number) {
    box(m.frame,0,.115,0,length,.218,.186);
    box(m.frame,0,1.22,0,length,.106,.129);
    box(m.bronze,0,1.284,0,length,.027,.157);
    pane(m.clear,0,.665,0,length,1.03);
    for(let i=1;i<n;i++) box(m.frame,length*(i/n-.5),.69,0,.065,1.072,.102);
  }
  function diningWindow(w:number,n:number,closed=false) {
    pane(closed?m.public:m.clear,0,2.376,0,w,4.751,0,17,n,1);
    box(m.frame,0,1.089,-.043,w,.067,.132);
    box(m.walnut,0,4.427,-.076,w,.527,.179);
    for(let i=0;i<=n;i++) box(m.bronze,w*(i/n-.5),2.406,.027,.141,4.788,.239);
  }
  function globe(x:number,z:number) {
    disc(m.frame,x,4.355,z,.019,1.2,.019,1,7);
    disc(m.bronze,x,3.731,z,.118,.082,.118,1,9);
    disc(m.lamp,x,3.574,z,.12,.256,.097,1,9);
    disc(m.lamp,x,3.407,z,.093,.088,.053,1,9);
  }
  function olive(x:number,z:number) {
    disc(m.pearl,x,.297,z,.533,.581,.426);
    disc(m.noir,x,.611,z,.493,.061);
    rod(m.walnut,[x,.523,z],[x-.077,2.178,z],.139);
    for(let i=0;i<10;i++) {
      const t=i*2.4, radius=.483+.592*(i%3)/2;
      const u=x+Math.sin(t)*radius, v=z+Math.cos(t)*radius, y=3.986-radius+.354*Math.cos(i*4.58);
      rod(m.walnut,[x-.061,1.519,z],[u,y,v],.055);
      for(let j=0;j<4;j++) {
        const a=t+j*2.775, b=u+.32*Math.cos(a), d=v+.32*Math.sin(a);
        const h=y+.268*Math.cos(3.01*i+j);
        if(j%2===0) rod(m.walnut,[u,y,v],[b,h,d],.031);
        add(m.leaf,new THREE.IcosahedronGeometry(.441).scale(.92,.652+.128*(j%3),1.164).rotateY(a),b,h,d);
      }
    }
  }
  function outsideTable(x:number,z:number,square=false) {
    disc(m.frame,x,.043,z,.297,.074,.322,1,10);
    disc(m.bronze,x,.371,z,.098,.648,.129,1,8);
    if(square) box(m.deck,x,.702,z,1.029,.091,.969);
    else disc(m.deck,x,.702,z,.556,.091,.54,1,16);
    disc(m.bronze,x,.773,z,.096,.052,.12,1,8);
    disc(m.gold,x,.871,z,.014,.151,.023,1,6);
    disc(m.lamp,x,.981,z,.061,.139,.062,1,8);
    for(const s of both) {
      const dz=square?0:s*.941, dx=square?s*.924:0;
      chair(x+dx,z+dz,square?s*pi/2:s>0?pi:0,m.silk);
    }
  }

  at(0,terrace,0,0,()=>{
    box(m.stone,38.123,-.218,-38.495,43.178,.339,22.923);
    // Metre UVs carry the planking across the open threshold.
    const floor=new THREE.PlaneGeometry(43.076,22.858).rotateX(-pi/2);
    const uv=floor.getAttribute('uv');
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*43.076,uv.getY(i)*22.858);
    add(m.deck,floor,38.125,0,-38.488);
    box(m.stone,38.121,h-.249,-38.488,43.165,.513,23.019);
    box(m.silk,34.136,h-.544,-38.507,34.431,.099,22.541);
    box(m.frame,55.37,h-.544,-38.507,8.034,.099,22.541);
    for (const s of both) {
      box(m.trace,38.12,h-.087,-38.49+s*11.535,43.134,.066,.053);
      box(m.trace,38.12+s*21.61,h-.088,-38.489,.053,.064,23.023);
      for(const t of both) box(m.stone,38.12+s*21.269,2.353,-38.49+t*11.166,.655,4.742,.702);
    }
    at(24.13,0,-27.156,0,()=>diningWindow(14.372,5,true));
    at(41.411,0,-27.164,0,()=>diningWindow(20.039,7));
    at(16.73,0,-38.476,pi/2,()=>diningWindow(22.198,8,true));
    at(34.185,0,-49.836,pi,()=>diningWindow(34.491,12,true));
    at(59.317,0,-38.486,-pi/2,()=>rail(22.761,10));
    for(const s of both) at(55.3,0,-38.49+s*11.134,0,()=>rail(7.971,4));
    box(m.pearl,31.389,2.363,-32.152,.23,4.767,10.038);
    box(m.blue,41.54,2.383,-37.14,20.201,4.748,.253);
    // Open door from the lounge to the outdoor tables.
    at(51.504,0,-28.963,-pi/2,()=>diningWindow(3.617,2));
    at(51.506,0,-35.003,-pi/2,()=>diningWindow(4.385,2));
    box(m.bronze,51.513,3.858,-31.795,.238,1.876,2.028);
    box(m.walnut,51.536,2.347,-43.489,.267,4.731,12.75);
    for(let i=0;i<6;i++) {
      const z=-28.006-i*4.219;
      box(m.bronze,55.502,4.61,z,8.043,.316,.227);
      for(const x of [52.923,57.485]) globe(x,z);
    }
    for(const z of [-29.503,-34.352,-39.778,-45.124]) outsideTable(57.681,z);
    outsideTable(53.824,-28.353,true);
    outsideTable(57.436,-31.931,true);
    // Low banquette against the glazed north end.
    box(m.frame,58.734,.154,-29.353,.662,.307,1.917);
    box(m.rug,58.715,.348,-29.353,.787,.276,2.083,.109);
    box(m.rug,59.021,.654,-29.355,.221,.629,2.071,.089);
    for(const z of [-35.032,-39.941,-45.036]) {
      sofa(52.531,z,-pi/2,2.309,m.rug);
      table(53.784,z,.583,.621);
    }

    // Glass-fronted wine racks and a veined marble return at the far end.
    at(31.537,0,-32.132,-pi/2,()=>{
      box(m.walnut,0,2.087,.14,6.046,4.164,.329);
      box(m.frost,0,2.135,.313,5.802,3.857,.089);
      for(let i=-3;i<=3;i++) box(m.bronze,i*.961,2.1,.396,.084,3.868,.089);
      for(let i=0;i<11;i++) {
        const y=.336+.337*i;
        box(m.frame,0,y,.417,5.689,.047,.076);
        if (i%2===0) box(m.lamp,0,y+.16,.373,5.712,.041,.012);
      }
    });
    // Cobalt chairs, round marble tables and the bar's suspended brass hoop.
    for(const x of [34.115,38.311,46.144,49.157]) {
      table(x,-29.034,.673);
      for (const s of both) chair(x+s*.925,-29.034,s*pi/2,m.blue);
      flowers(x,.744,-29.026,.243);
      for(const s of both) {
        disc(m.linen,x+.409*s,.746,-29.034,.156,.019,.118,1,12);
        box(m.gold,x+.41*s,.745,-29.263,.203,.009,.018);
      }
    }
    olive(42.459,-29.294);
    sofa(35.114,-34.73,0,3.471,m.blue);
    table(35.198,-33.601,.661);
    for(let i=0;i<9;i++)
      box(m.pearl,32.91+2.16*i,4.578,-32.313,.117,.2,9.403);
    box(m.frost,44.226,.554,-34.632,8.012,1.084,1.181,.21);
    box(m.pearl,44.22,1.142,-34.646,8.162,.141,1.326,.062);
    box(m.bronze,44.22,.181,-33.981,7.879,.117,.076);
    box(m.gold,44.22,1.061,-33.976,7.906,.042,.036);
    box(m.frost,44.23,2.426,-36.931,7.264,2.362,.138);
    for(let i=-2;i<=2;i++)
      box(m.bronze,44.23+1.821*i,2.401,-36.679,.063,2.568,.421);
    for(let i=0;i<6;i++) {
      const x=41.067+i*1.227;
      disc(m.frame,x,.038,-33.299,.24,.078,.24,1,10);
      disc(m.gold,x,.433,-33.299,.033,.784,.033,1,7);
      disc(m.blue,x,.824,-33.299,.254,.128,.254,1,12);
      add(m.frame,new THREE.TorusGeometry(.253,.038,4,8,2.338).rotateZ(.402).rotateX(pi/2),
        x,1.104,-33.291);
      for(const s of both) rod(m.bronze,[x+s*.187,.839,-33.203],[x+s*.218,1.106,-33.164],.025);
      disc(m.bronze,x,1.351,-34.607,.029,.288,.068,1,8);
      disc(m.lamp,x,1.531,-34.607,.116,.111,.116,1,10);
    }
    // Varied neck heights and tapered shoulders behind the counter.
    for(const shelf of [1.797,2.4,3.039]) {
      box(m.gold,44.23,shelf,-36.692,7.32,.051,.41);
      for(let i=0;i<12;i++) {
        const x=41.513+(i%3)*.198+Math.floor(i/3)*1.712, h=.174+.034*((i+Math.floor(shelf*11))%4);
        const profile=[[.064,0],[.064,h-.052],[.028,h],[.027,h+.092],[.004,h+.094]];
        const bottle=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),6);
        add([m.jade,m.walnut,m.red,m.blue,m.noir][i%5],bottle,x,shelf+.021,-36.642);
        pane(m.silk,x,shelf+h*.5,-36.577,.077,.057);
      }
    }
    add(m.bronze,new THREE.TorusGeometry(2.303,.049,6,36).rotateX(pi/2),44.166,3.007,-34.395);
    for(let i=0;i<8;i++) {
      const x=44.166+2.303*Math.cos(i*pi/4), z=-34.395+2.303*Math.sin(i*pi/4);
      disc(m.bronze,x,3.832,z,.014,1.739,.014,1,6);
      disc(m.lamp,x,2.886,z,.074,.241,.057,1,8);
    }
  });
}
