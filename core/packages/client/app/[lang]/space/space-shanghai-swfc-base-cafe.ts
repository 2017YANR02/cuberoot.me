import { localFace } from './space-shanghai-block';
import { type Hall, cafeNorth, cafeSouth, floor, lite, panel, spot } from './space-shanghai-swfc-base-kit';

function bar(k: Hall) {
  const {m}=k;
  // Shelving visible through the glazed shopfront. The narrow reveal ends
  // at the existing side door, so equipment stays on the lobby side of it.
  panel(k,m.wood,0,1.787,1.874,13.296,3.488,.145);
  panel(k,m.graphite,0,.57,2.893,11.996,1.031,.69);
  panel(k,m.wood,0,.606,3.237,11.966,.801,.098);
  panel(k,m.chalk,0,1.097,2.911,12.095,.088,.806);
  for(let j=0;j<10;j++) {
    const x=(j-4.5)*1.171;
    panel(k,m.brass,x,.609,3.294,.037,.778,.027);
    panel(k,m.nickel,x,1.018,3.292,1.141,.031,.043);
    if(j%2===0)spot(k,x,3.401,2.849,.056);
  }
  for(const dir of [-1,1]) {
    const x=dir*4.218;
    panel(k,m.bronze,x,1.939,1.987,3.255,1.728,.108);
    for(let j=0;j<4;j++) {
      const y=1.248+j*.401;
      panel(k,m.wood,x,y,2.146,3.215,.067,.314);
      if(j>0)panel(k,m.ivory,x,y-.043,2.284,3.067,.02,.038);
      for(let i=0;i<6;i++) {
        const t=x-.967+i*.389;
        panel(k,[m.brass,m.chalk,m.wood,m.enamel,m.mesh][(i+j)%5],t,y+.179,2.171,.193,.276,.157);
        panel(k,m.linen,t,y+.183,2.257,.128,.094,.015);
      }
    }
  }
  for(let j=0;j<3;j++) {
    const x=(j-1)*1.357;
    panel(k,m.graphite,x,2.431,1.981,1.285,.849,.046,0,-.137);
    panel(k,m.brass,x,2.736,2.057,1.041,.038,.018);
    for(let i=0;i<5;i++) {
      const w=.644+.189*Math.sin(i*1.341+j);
      panel(k,m.linen,x-.523+w*.5,2.611-i*.099,2.041-i*.014,w,.028,.015);
    }
  }
  panel(k,m.steel,-.64,1.397,2.877,1.014,.479,.489,.035);
  panel(k,m.graphite,-.64,1.53,3.122,.898,.126,.025);
  panel(k,m.nickel,-.64,1.189,3.157,.989,.061,.22);
  for (const side of [-1,1]) {
    const x=-.64+.267*side;
    k.disc(m.nickel,x,1.709,2.878,.124,.142,.124,1,10);
    k.disc(m.bronze,x,1.879,2.878,.099,.191,.099,1.24,10);
    k.disc(m.graphite,x,1.985,2.878,.126,.024,.126,1,10);
    k.rod(m.nickel,[x,1.423,3.126],[x+.06*side,1.405,3.336],.041);
    k.disc(m.chalk,x,1.287,3.192,.051,.129,.051,1.2,10);
  }
  panel(k,m.nickel,2.493,1.168,2.965,1.558,.05,.641);
  for(let j=0;j<2;j++) {
    const y=1.205+j*.193;
    panel(k,m.steel,2.493,y,2.965,1.457,.022,.565);
    for(let i=0;i<5;i++)k.ball(k.m.brass,1.96+i*.267,y+.065,3.006,.111,.069,.099,7,0,.029);
  }
  lite(k,2.493,3.277,1.556,1.186,1.657,.027,.038,m.nickel);
  k.pane(2.493,1.649,2.962,1.535,.588,true);
}

export function cafe(k: Hall) {
  const {m}=k;
  const heading=Math.atan2(cafeNorth[1]-cafeSouth[1],cafeNorth[0]-cafeSouth[0]);
  const face=localFace((cafeSouth[0]+cafeNorth[0])/2,(cafeSouth[1]+cafeNorth[1])/2,heading);
  k.span(cafeSouth,cafeNorth,w=>{
    const faceZ=3.706;
    bar(k);
    panel(k,m.bronze,0,3.476,2.81,13.443,.151,1.976);
    panel(k,m.wood,0,3.894,faceZ,13.239,.93,.356);
    panel(k,m.bronze,0,4.402,faceZ,13.548,.103,.461);
    panel(k,m.brass,0,3.439,faceZ,13.259,.064,.436);
    panel(k,m.graphite,0,9.551,faceZ-.139,13.44,10.199,.179);
    for(let j=0;j<=17;j++) {
      const y=4.746+j*.568;
      panel(k,m.nickel,0,y,faceZ-.053,13.451,.021,.111);
    }
    for(let j=0;j<9;j++) {
      const x=(j-4)*1.487;
      panel(k,m.bronze,x,9.641,faceZ-.021,.035,10.415,.133);
      lite(k,x,faceZ,1.478,floor,3.407,.039,.082,m.bronze);
      panel(k,m.wood,x,.218,faceZ,1.426,.302,.115);
      if(Math.abs(j-4)<2)panel(k,m.steel,x+.599,1.298,faceZ+.081,.04,.804,.071);
    }
    for(const dir of [-1,1]) {
      const x=dir*7.576;
      panel(k,m.graphite,x,7.376,3.463,1.729,14.642,.681);
      panel(k,m.brass,x,7.422,3.876,1.674,14.762,.149);
      panel(k,m.nickel,x,7.449,3.962,.029,14.669,.034);
      for(let i=0;i<25;i++)panel(k,m.bronze,x,.472+i*.581,3.959,1.667,.023,.031);
      const end=x+dir*.817;
      panel(k,m.brass,end,7.464,1.943,.147,14.826,3.988);
      panel(k,m.bronze,end,7.469,3.968,.159,14.829,.078);
      panel(k,m.nickel,end,7.469,.171,.176,14.829,.118);
      panel(k,m.bronze,dir*8.531,7.466,2.118,.244,14.854,3.944);
      panel(k,m.brass,dir*(w/2-.383),7.442,.145,.741,14.801,.193);
      panel(k,m.wood,dir*6.624,2.409,2.826,.131,4.704,1.937);
    }
    // A small round enamel blade and plain raised lettering are readable
    // from the office hall; no bitmap or commercial logo is embedded.
    panel(k,m.nickel,-5.93,3.873,4.218,.093,.128,.754);
    k.place(-5.93,3.867,4.703,Math.PI/2,()=>{
      k.rod(m.enamel,[0,0,-.062],[0,0,.062],.924,.924,true);
      for(const dir of [-1,1]) {
        k.ring(m.ivory,0,0,dir*.069,.349,.017,.349,true,20);
        panel(k,m.ivory,0,-.071,dir*.075,.237,.157,.026,0);
        panel(k,m.ivory,0,-.169,dir*.073,.317,.026,.021);
        for (const d of [-1,1])panel(k,m.ivory,d*.048,.099,dir*.074,.026,.091,.022,0,0,-.32);
      }
    });
  });
  k.sign('STARBUCKS',face(0,3.912,3.894),heading,4.471,.413);
}
