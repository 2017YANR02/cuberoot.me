import * as THREE from 'three';
import { furniture } from './space-shanghai-south-stregis-furniture';
import type { Plan } from './space-shanghai-block';
import { both, entrance, pi, street, type Hotel } from './space-shanghai-south-stregis-kit';

// Two distinct, original reliefs in the positions of the hotel's large
// canvases. The lobby is a colourful river collage, the desk a night Bund.
function cityPanel(k:Hotel, width:number, height:number, night=false) {
  const {m, box, relief, rim}=k;
  box(m.indigo,0,height/2,0,width,.001+height,.088);
  rim(m.bronze,0,height/2,.019,width+.063,height+.064,.086,.14);
  // Separate the overlapping shapes by layer. Sub-millimetre offsets
  // disappear in the depth buffer when seen through the entrance glazing.
  let layer=0;
  const stroke=(ink:THREE.Material, path:Plan, level=layer)=>{
    relief(ink,path.map(([x,y])=>[(x-.5)*width,y*height]),.047+.0023*level);
  };
  const daub=(ink:THREE.Material,x:number,y:number,w:number,h:number,slant:number,level=layer)=>{
    stroke(ink,[[x,y],[x+w,y+h*.176],[x+w+slant,y+h],[x+slant,y+h*.836]],level);
  };
  const ellipse=(ink:THREE.Material,x:number,y:number,a:number,b:number, level=layer)=>{
    stroke(ink,Array.from({length:16},(_,i)=>[x+a*Math.cos(i*pi/8), y+b*Math.sin(i*pi/8)]),level);
  };
  const arc=(ink:THREE.Material, axis:(t:number)=>number, x:number, end:number, w:number, level=layer)=>{
    const path:Plan=[];
    for(const s of both) for(let i=0;i<=12;i++) {
      const t=.5+s*(i/12-.5);
      path.push([x+(end-x)*t,axis(t)-s*w*(1-.724*t)]);
    }
    stroke(ink,path,level);
  };
  const colours = night ? [m.gold,m.walnut,m.bronze,m.blue,m.pearl] : [m.red,m.gold,m.blue,m.blush,m.silk];
  const noise=(n:number)=>{
    const v=43758.5453*Math.sin(27.31*n+8.04);
    return v-Math.floor(v);
  };
  stroke(m.blue,[[0,.81],[.403,.658],[.75,.918],[1,.706],[1,.342],[0,.29]]);
  layer++;
  stroke(night?m.noir:m.red,[[0,0],[1,0],[1,.347],[.62,.52],[.42,.391],[0,.622]]);
  layer++;
  for(let i=0;i<17;i++) {
    const x=.025+i*.056, y=night ? .31+x*.387 : .572+.078*Math.sin(i*.712);
    const h=.121+noise(i+3)*(night ? .107 : .195);
    const w=.033+.019*noise(14+i);
    daub(colours[i%5],x,y,w,h,.01);
    daub(m.frame,x+w*.64,y,.012,h,.018,layer+1);
    for(let j=0;j<4;j++) daub(j%2?m.silk:m.gold,x+.007,y+h*(.2+j*.21),w*.56,.008,.002,layer+2);
  }
  layer=5;
  // Fluted shafts and two globes tie the larger panel to the view outside.
  if (!night) {
    for (const side of both) {
      daub(m.gold,.518+side*.063,.473,.011,.277,-side*.056);
      daub(m.pearl,.516+side*.016,.705,.008,.177,-side*.012);
    }
    for(const [y,r] of [[.628,.052],[.844,.033]]) {
      ellipse(m.red,.526,y,r,r,6);
      daub(m.gold,.513,y-r*.71,.014,r*1.28,-.009,7);
    }
    daub(m.silk,.523,.864,.005,.129,0);
    for(let i=0;i<19;i++) {
      const a=i*2*pi/19, r=.065+.044*noise(i);
      stroke(i%3?m.gold:m.silk,[[.142,.877],[.142+r*Math.cos(a),.877+r*Math.sin(a)],
        [.142+.913*r*Math.cos(a+.097),.877+.913*r*Math.sin(a+.097)]],8);
    }
    stroke(m.indigo,[[0,.561],[.34,.436],[.698,.558],[.426,.371],[0,.359]],7);
    arc(m.bronze,t=>.244+.09*Math.sin(t*6.45),0,.732,.088,8);
    arc(m.gold,t=>.267+.065*Math.sin(t*6.45),0,.732,.033,9);
    arc(m.silk,t=>.236+.067*Math.sin(t*6.45),0,.732,.007,10);
    arc(m.blue,t=>.323+.251*t-.023*Math.sin(t*7.27),.051,.87,.047,9);
    arc(m.jade,t=>.314+.251*t-.023*Math.sin(t*7.27),.051,.87,.018,10);
  } else {
    ellipse(m.gold,.197,.713,.078,.081,5);
    daub(m.gold,.161,.608,.069,.073,-.001,6);
    daub(m.lamp,.191,.78,.009,.083,0,6);
    arc(m.walnut,t=>.192+.316*t+.195*t*t,0,1,.114,6);
    arc(m.gold,t=>.273+.297*t+.138*t*t,0,1,.037,7);
    arc(m.lamp,t=>.294+.28*t+.148*t*t,0,1,.011,8);
    arc(m.indigo,t=>.184+.316*t+.195*t*t,0,1,.053,9);
  }
  // Hand-coloured slivers follow the direction of each waterfront.
  for(let i=0;i<249;i++) {
    const x=.037+.876*noise(i*1.314), y=.017+noise(23*i+.8)*(night ? .21+x*.382 : .562);
    const w=.006+.036*noise(i*3.14), h=.009+.065*noise(i*5.1);
    daub(i%7===0?m.noir:colours[i%5],x,y,w,h,night ? .011 : .032*Math.sin(3.1*i+.607),11+i%6);
  }
  if (!night) {
    // A ribbon and a figure in profile emerge from the river collage.
    ellipse(m.indigo,.797,.594,.062,.083,17);
    ellipse(m.silk,.772,.589,.041,.058,18);
    stroke(m.indigo,[[.724,.61],[.753,.655],[.829,.629],[.805,.563],[.782,.611]],19);
    stroke(m.gold,[[.488,.038],[.601,.289],[.695,.361],[.725,.522],[.826,.521],[.879,.303],
      [.926,.227],[.963,.033],[.841,.024],[.749,.137],[.624,.023]],18);
    stroke(m.blush,[[.628,.061],[.709,.314],[.728,.513],[.805,.423],[.838,.319],[.759,.204]],19);
    arc(m.red,t=>.445-.286*t+.118*Math.sin(t*6.174),.586,.962,.028,20);
    arc(m.pearl,t=>.464-.276*t+.118*Math.sin(t*6.174),.586,.962,.013,21);
    for(let i=0;i<33;i++)
      daub(i%2?m.indigo:m.blush,.693+.148*noise(i),.172+.216*noise(167-i),.012,.023,.018,22+i%3);
  } else {
    for(let i=0;i<29;i++) {
      const x=(i+.5)/30, y=.184+.316*x+.195*x*x;
      daub(i%3?m.gold:m.lamp,x,y,.017,.018,.005,17);
      daub(m.red,x,y-.041,.011,.012,.007,17);
    }
  }
}

function inlay(k:Hotel) {
  const {at, box, border, m}=k;
  box(m.noir,0,-.016,11.946,19.21,.032,23.92);
  // Cut the two sets of long diagonals at the border rather than running
  // the inlaid brass through the revolving door or into the reception.
  for (const s of both) for (let i=-5;i<16;i++) {
    const a=i*2.132+.249;
    const start=Math.max(-9.53,.034-a), end=Math.min(9.53,23.864-a);
    if(end-start<.02) continue;
    const x=(start+end)/2;
    at(s*x,.002,.001+a+x,s*pi/4,()=>{
      box(m.gold,0,.001*s,0,Math.SQRT2*(end-start),.003,.036);
    });
  }
  for(let row=0;row<11;row++) for(let i=-4;i<=4;i++) {
    if((row+i)%2) continue;
    at(i*2.132,.006,1.303+row*2.132,pi/4,()=>border(m.pearl,0,0,0,1.141,1.141,.031,.005));
  }
}

function torch(k:Hotel,x:number,y:number,z:number) {
  const { m, box, petal, at }=k;
  at(x,y,z,0,()=>{
    box(m.bronze,0,0,0,.194,3.35,.162);
    for (let i=0;i<5;i++) {
      const v=(i-2)*.608;
      for (const s of [-1,0,1]) {
        petal(m.lamp,s*.079,v,.154,.056,.36,.088,-s*.178);
        petal(m.gold,s*.081,v-.233,.165,.071,.173,.078,s*.121);
      }
    }
  });
}

function flutedHall(k:Hotel) {
  const { at, box, border, m }=k;
  // Double-height shell, with the desk chamber open on the right.
  box(m.pearl,0,4.866,-.164,19.382,9.732,.335);
  box(m.pearl,-9.759,4.871,11.976,.371,9.747,24.21);
  box(m.pearl,9.757,4.871,2.933,.368,9.745,5.924);
  box(m.pearl,9.771,4.879,22.227,.378,9.735,3.734);
  box(m.pearl,9.775,6.912,13.126,.383,5.648,14.496);
  box(m.silk,0,9.919,12.011,19.864,.376,24.261);
  for(const s of both) {
    box(m.jade,6.393*s,4.857,.069,.824,9.719,.186);
    torch(k,6.393*s,4.43,.206);
    for (let i=0;i<6;i++) box(m.bronze,s*(4.848+i*.163),4.857,.055,.037,9.69,.059);
    if(s<0) box(m.noir,-9.526,.142,11.956,.139,.274,23.908);
    else {
      box(m.noir,9.526,.142,2.878,.139,.274,5.751);
      box(m.noir,9.526,.142,22.179,.139,.274,3.421);
    }
    const x=4.637*s;
    at(x,0,11.774,0,()=>{
      box(m.pearl,0,4.867,0,1.787,9.743,1.916);
      for(let face=0;face<4;face++) at(0,0,0,face*pi/2,()=>{
        const d=face%2 ? .897 : .963;
        for(let i=-4;i<=4;i++) {
          box(m.jade,i*.15,4.852,d,.021,9.709,.03);
          box(m.pearl,i*.15+.052,4.858,d,.059,9.708,.049);
        }
      });
      border(m.bronze,0,.091,0,1.847,1.995,.082,.182);
      border(m.gold,0,9.537,0,1.878,2.038,.116,.192);
    });
    for(const z of [5.441,15.486,21.277]) {
      // Reception occupies the middle bay on the right.
      if(s>0 && z===15.486) continue;
      box(m.jade,s*9.45,4.84,z,.223,9.705,1.348);
      at(s*9.307,0,z,s*pi/2,()=>torch(k,0,4.412,0));
    }
  }
  for (const z of [9.709,13.831,20.639]) {
    box(m.pearl,0,9.23,z,19.455,1.042,1.206);
    for(const s of both) {
      box(m.bronze,0,9.026,z+s*.601,19.328,.071,.04);
      box(m.lamp,0,9.41,z+s*.596,19.334,.052,.093);
    }
  }
  for(const z of [11.779,17.22]) {
    box(m.walnut,0,9.619,z,19.122,.23,3.202);
    for(let i=-5;i<=5;i++) at(i*1.68,0,z,pi/4,()=>{
      border(m.gold,0,9.447,0,1.864,1.864,.071,.137);
      border(m.bronze,0,9.451,0,1.317,1.317,.086,.142);
    });
  }
  for(const z of [1.014,7.279,15.152,22.63]) for(let i=-4;i<=4;i++)
    box(m.lamp,i*1.836,9.729,z,.127,.041,.127);
}

function reception(k:Hotel) {
  const {m, at, box, rod, rim, petal}=k;
  const { chair, flowers, chandelier }=furniture(k);
  // Looking from the front door towards the artwork, the registration
  // gallery opens through a pair of brass fretwork screens on the right.
  at(12.704,0,5.87,0,()=>{
    box(m.walnut,0,-.017,7.247,6.266,.034,14.552);
    box(m.pearl,0,2.05,-.167,6.401,4.102,.362);
    box(m.pearl,0,2.05,14.678,6.392,4.12,.349);
    box(m.blue,3.231,2.04,7.249,.208,4.096,14.549);
    box(m.silk,0,4.231,7.227,6.329,.269,14.633);
    k.border(m.pearl,-.57,3.972,7.156,3.281,13.049,.319,.283);
    k.border(m.gold,-.57,4.001,7.156,2.936,12.702,.047,.219);
    at(-.292,.291,.041,0,()=>cityPanel(k,3.37,3.491,true));
    for(const z of [3.717,10.39]) chandelier(-.491,4.082,z,.83);
    for(let i=0;i<11;i++) {
      const z=.679+i*1.298;
      box(m.gold,3.058,2.012,z,.15,4.042,.052);
      if (i%3===2) {
        for(const s of both) {
          box(m.walnut,3.038,2.018,z+s*.32,.28,4.048,.497);
          box(m.bronze,2.866,2.007,z+s*.321,.154,4.043,.055);
        }
      }
    }
    for (const j of [0,1]) {
      const z=4.441+j*5.516;
      box(m.walnut,1.45,.508,z,1.037,.946,5.214,.074);
      box(m.noir,1.447,.113,z,1.107,.139,5.224);
      box(m.pearl,1.443,1.014,z,1.157,.108,5.31,.048);
      box(m.gold,.903,.901,z,.045,.053,5.122);
      for (const dz of [-1.185,1.185]) {
        chair(-.068,z+dz,-pi/2,m.rug);
        chair(2.532,z+dz,pi/2,m.noir);
        box(m.frame,1.75,1.176,z+dz,.09,.28,.433);
        box(m.gold,1.18,1.242,z+dz-.662,.14,.375,.142);
        box(m.lamp,1.183,1.178,z+dz-.662,.154,.136,.149);
      }
      flowers(1.285,1.068,z,.31);
    }
    for(const z of [.739,13.742,7.22]) at(-3.068,0,z,pi/2,()=>{
      rim(m.bronze,0,2.03,0,1.324,4.016,.064,.114);
      for(const s of both) {
        box(m.gold,s*.298,2.032,0,.033,4.006,.058);
        for(const y of [.663,2.02,3.376]) {
          rod(m.gold,[s*.077,y-.39,0],[s*.518,y,.007],.025);
          rod(m.gold,[s*.518,y,.007],[s*.077,y+.39,.008],.025);
        }
      }
    });
    // Bronze branch on the counter, below the blue silk wall.
    rod(m.jade,[1.161,.039,7.18],[1.043,1.71,7.22],.116);
    for(let i=-3;i<=3;i++) {
      const z=7.22+i*.268;
      rod(m.jade,[1.044,1.37,7.22],[1.08,2.14-Math.abs(i)*.072,z],.039);
      petal(m.jade,1.06,2.137-Math.abs(i)*.072,z,.057,.143,.076,.064,0,i*.175);
    }
  });
}

export function drawingRoom(k:Hotel) {
  const {at,disc,m}=k;
  const { sofa, chair, flowers, table }=furniture(k);
  at(28.111,street,entrance.z,-pi/2,()=>{
    inlay(k);
    flutedHall(k);
    at(0,.83,.058,0,()=>cityPanel(k,8.526,8.114));
    disc(m.rug,0,.014,5.163,4.996,.025,4.996,.708,52);
    disc(m.linen,0,.028,5.163,4.903,.011,4.903,.702,52);
    disc(m.noir,0,.445,5.163,.411,.827,.464);
    flowers(0,.861,5.163,1.659,true);
    for(const s of both) {
      sofa(s*1.026,5.163,-s*pi/2,2.815);
      table(s*2.329,5.163,.604,.64);
      flowers(2.329*s,.651,5.166,.361);
      for (const dz of [-.75,.75]) chair(3.308*s,5.163+dz,s*pi/2-dz*.616,m.silk);
      sofa(7.806*s,.943,0,2.734,m.rug);
      table(7.806*s,2.136,.546,.637);
      chair(7.2*s,2.806,pi-s*.61,m.silk);
      chair(8.396*s,2.806,pi+s*.61,m.silk);
    }
    reception(k);
  });
}
