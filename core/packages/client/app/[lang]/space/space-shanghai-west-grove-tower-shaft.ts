import type { Plan } from './space-shanghai-block';
import { ring, tau } from './space-xuhui-kit';
import { polar3 } from './space-xuhui-survey';
import { grade, up } from './space-shanghai-west-grove-tower-plan';
import type { Maritime } from './space-shanghai-west-grove-tower-kit';

// About 20 m² in the district's record. The mapped 9 m circle encloses
// the pavement collar too. The observable inner cylinder is narrower.
const wall=Math.sqrt(20/Math.PI),phase=-1.618,sector=tau/12;
const h=(n:number)=>n+grade;
const at=(r:number,t:number,y:number)=>polar3(0,0,r,t,h(y));

function vent(p:Maritime,center:number,y0:number,y1:number) {
  const cy=(y0+y1)/2;
  const outer:Plan=[];
  for(let j=0;j<6;j++)outer.push([-sector/2+j*sector/6,y0]);
  for(let j=0;j<6;j++)outer.push([sector/2,y0+(y1-y0)*j/6]);
  for(let j=0;j<6;j++)outer.push([sector/2-j*sector/6,y1]);
  for(let j=0;j<6;j++)outer.push([-sector/2,y1-(y1-y0)*j/6]);
  const rim=(i:number,r:number,d:number)=>{
    const a=(i-9)*tau/24;
    return at(wall+d,center+r*Math.cos(a)/wall,cy+r*Math.sin(a));
  };
  const edges=outer.map(([a,y])=>at(wall,center+a,y));
  for(let j=0;j<24;j++) {
    const k=(j+1)%24;
    p.quad('enamel',edges[j],edges[k],rim(k,.58,0),rim(j,.58,0));
    p.quad('silver',rim(j,.58,0),rim(k,.58,0),rim(k,.554,.024),rim(j,.554,.024));
    p.quad('enamel',rim(j,.554,.024),rim(k,.554,.024),rim(k,.502,-.135),rim(j,.502,-.135));
    p.quad('ink',rim(j,.502,-.135),rim(k,.502,-.135),rim(k,.49,-.26),rim(j,.49,-.26));
    p.tri('ink',rim(j,.49,-.26),rim(k,.49,-.26),at(wall-.261,center,cy));
  }
  for(let i=-6;i<=6;i++) {
    const y=i*.073,half=Math.sqrt(.501**2-y*y);
    const low=wall-.113-.056*(half/.501)**2;
    p.radial('silver',0,0,low,center,h(cy+y),half*1.92,.022,.108);
  }
}

function entrance(p:Maritime) {
  // A recessed maintenance door with a setback threshold. The shaft is
  // operational. No visitor interior is exposed behind the doors.
  const t=phase+sector,left=t-sector,right=t+sector;
  const jamb=wall*Math.cos(sector),half=wall*Math.sin(sector);
  const atDoor=(s:number,y:number,d:number)=>[
    Math.sin(t)*(jamb+d)+Math.cos(t)*s,h(y),Math.cos(t)*(jamb+d)-Math.sin(t)*s,
  ] as [number,number,number];
  for (const sign of [-1,1]) {
    const a=sign*half,b=sign*.884;
    const pts=(v:number,w:number)=>v<0?[v,w]:[w,v];
    const [lo,hi]=pts(a,b);
    p.quad('enamel',atDoor(lo,.078,0),atDoor(hi,.078,0),atDoor(hi,2.81,0),atDoor(lo,2.81,0));
    const [s,e]=sign<0?[0,-.194]:[-.194,0];
    p.quad('concrete',atDoor(b,.078,s),atDoor(b,.078,e),atDoor(b,2.81,e),atDoor(b,2.81,s));
    p.beam('ink',atDoor(sign*.875,.051,-.152),atDoor(sign*.875,2.591,-.152),.074);
    const near=sign<0?-.839:.018,far=sign<0?-.018:.839;
    p.quad('silver',atDoor(near,.081,-.188),atDoor(far,.081,-.188),atDoor(far,2.571,-.188),atDoor(near,2.571,-.188));
    p.beam('ink',atDoor(sign*.114,1.08,-.097),atDoor(sign*.114,1.526,-.097),.037,6);
    for(const y of [1.087,1.514])p.beam('ink',atDoor(sign*.114,y,-.188),atDoor(sign*.114,y,-.097),.027);
    for(let j=0;j<6;j++) {
      const y=.267+.085*j;
      p.beam('ink',atDoor(near+.057,y,-.174),atDoor(far-.057,y,-.174),.03,4,.041);
    }
  }
  p.radial('ink',0,0,jamb-.225,t,h(1.398),1.812,2.776,.044);
  p.radial('concrete',0,0,jamb-.039,t,h(2.702),1.778,.25,.288);
  p.radial('silver',0,0,jamb+.311,t,h(2.754),2.123,.071,1.029);
  p.radial('opal',0,0,jamb+.724,t,h(2.704),1.572,.05,.061);
  p.radial('granite',0,0,jamb+.346,t,h(.059),2.423,.118,1.257);
  for(let j=0;j<12;j++) {
    const a=left+(right-left)*j/12,b=left+(right-left)*(j+1)/12;
    p.tri('concrete',at(wall,b,2.81),at(wall,a,2.81),atDoor(0,2.81,-.22));
  }
}

function shaft(p:Maritime) {
  const lifts=[-.135,2.81,6.366,9.922,13.478,17.034,20.59,24.146,25.256];
  for(let j=0;j<12;j++) {
    const t=phase+j*sector;
    for(let k=1;k<lifts.length;k++) {
      const low=lifts[k-1],high=lifts[k];
      if(k===1&&j<2)continue;
      if((j===3||j===9)&&k>=2&&k<=7)vent(p,t+sector/2,low,high);
      else for(let i=0;i<6;i++) {
        const a=t+i*sector/6,b=a+sector/6;
        p.skin('porcelain',[a,h(low),wall],[b,h(low),wall],[b,h(high),wall],[a,h(high),wall]);
      }
    }
    const brace=t+.081;
    for(const y of [2.88,9.931,17.044,24.125])
      p.beam('silver',at(wall-.032,brace,y),at(y>23?3.856:2.914,brace,y),.074,4,.092);
  }
  entrance(p);
  // Compression bands and paired drain pipes visible between the lower ribs.
  for(const y of [2.887,9.923,17.038,24.124])
    p.band('silver',0,0,wall+.113,h(y),.129,.116,48);
  for(const a of [phase+2.536*sector,phase+8.536*sector]) {
    p.beam('enamel',at(wall+.114,a,.193),at(wall+.114,a,25.49),.122,9);
    for(let y=1.32;y<24.9;y+=2.33) {
      p.beam('silver',at(wall+.114,a,y),at(wall+.114,a,y+.061),.161,8);
      p.beam('ink',at(wall-.021,a,y+.04),at(wall+.144,a,y+.04),.051);
    }
  }
  // Short, discontinuous blue and ochre sweeps behind the mesh.
  for(const [y,t,extent,key] of [[20.76,.08,2.93,'lagoon'],[21.53,.09,2.47,'lagoon'],
    [22.57,.364,1.86,'ochre'],[20.77,3.29,1.946,'lagoon'],[21.64,3.63,2.08,'ochre']] as const) {
    const pos=(u:number,s:number)=>at(wall+.014,t-extent/2+extent*u,
      y+u*1.44+s*(.023+.542*Math.sin(u*Math.PI)));
    for(let j=0;j<18;j++)p.quad(key,pos(j/18,0),pos((j+1)/18,0),pos((j+1)/18,1),pos(j/18,1));
  }
}

function lookout(p:Maritime) {
  p.lathe('porcelain',0,0,[[wall,h(25.256)],[2.62,h(25.564)],[3.67,h(26.203)],
    [3.959,h(26.504)],[4.024,h(26.715)]],48);
  const levels=[26.715,29.942,33.174,36.402];
  for(let i=0;i<3;i++) {
    const y=levels[i],top=levels[i+1],sill=y+.572,head=top-.916;
    const r=[4.024,4.303,4.191][i],next=[4.303,4.191,3.783][i];
    p.lathe('porcelain',0,0,[[r,h(y)],[r,h(sill)],[r-.226,h(sill)]],48);
    p.lathe('porcelain',0,0,[[r-.226,h(head)],[r+.063,h(head)],[r+.063,h(head+.107)],
      [next,h(top-.149)],[next,h(top)]],48);
    p.lathe('lens',0,0,[[r-.211,h(sill)],[r-.211,h(head)]],48);
    p.lathe('ink',0,0,[[2.11,h(y)],[2.11,h(top)]],24);
    p.band('silver',0,0,r+.027,h(sill-.065),.074,.086,48);
    p.band('honey',0,0,r-.102,h(head-.042),.079,.071,48);
    for(let j=0;j<24;j++) {
      const a=phase+j*tau/24;
      p.radial('silver',0,0,r-.172,a,h((sill+head)/2),.086,head-sill+.027,.162);
      if(j%4===i) {
        p.radial('enamel',0,0,r-.658,a,h((sill+head)/2),.158,top-y,.184);
        p.radial('opal',0,0,r-1.107,a+.073,h(head-.29),.782,.082,.128);
      }
    }
    p.top('concrete',ring(0,0,r-.074,48),h(sill-.072));
    p.lathe('concrete',0,0,[[2.08,h(head)],[r-.226,h(head)]],48);
  }
  p.top('concrete',ring(0,0,3.783,48),h(36.402));
  p.band('silver',0,0,3.717,h(36.475),.194,.172,48);
  for(const y of [36.874,37.345])p.hoop('silver',0,0,3.31,h(y),.054,36);
  for(let j=0;j<18;j++) {
    const t=j*tau/18;
    p.beam('silver',at(3.31,t,36.398),at(3.31,t,37.354),.064);
  }
}

function mast(p:Maritime) {
  p.box('enamel',-.329,h(37.066),.39,2.071,1.345,1.67,.143);
  p.box('ink',-.329,h(37.789),.39,2.19,.131,1.795,.143);
  p.pole('silver',0,0,h(37.813),h(41.267),.166,10);
  p.pole('silver',0,0,h(41.239),h(43.917),.066,8);
  for(const sign of [-1,1]) {
    p.pole('amber',.82*sign,.42,h(38.512),h(38.646),.152,8);
    p.pole('silver',.82*sign,.42,h(37.761),h(38.512),.096,8);
    for(let i=0;i<5;i++) {
      const y=41.721+i*.396;
      p.beam('silver',[0,h(y),0],[sign*(.574-.063*i),h(y),-.12*sign],.033,6);
    }
    const foot=at(1.913,sign*2.116,36.386);
    p.beam('silver',foot,[0,h(39.982),0],.058,6);
  }
  p.pole('ochre',0,0,h(43.907),h(44.069),.096,8);
  for(const [d,t,y] of [[2.68,-1.645,38.852],[1.74,1.142,39.733],[2.237,.197,38.28]]) {
    p.beam('silver',at(d,t,36.37),at(d,t,y),.086,8);
    p.beam('enamel',at(d,t,y-.439),at(d,t,y-.042),.144,9);
    p.beam('ochre',at(d,t,y-.074),at(d,t,y+.082),.129,8);
  }
}

export function beacon(p:Maritime,collar:Plan) {
  p.surface('porcelain','enamel',0xece6d9,.106,.59,.245);
  p.surface('lens','curtain',0x344450,.36,.23,.121,true);
  p.paint('lagoon',0x477c99,.263,.58,.362);
  p.paint('ochre',0xd1813b,.277,.484,.731);
  p.paint('honey',0xffd090,.138,.406,1.97);
  p.edge('concrete',collar,.091,grade+.084);
  p.top('granite',collar,grade+.084);
  for(const r of [3.18,3.34,3.76,4.29])p.band('silver',0,0,r,h(.091),.034,.026,48);
  for(let i=0;i<12;i++) {
    const a=tau*i/12;
    p.beam('ink',at(3.38,a,.087),at(4.38,a,.087),.029);
    p.glow.lamp(up([Math.sin(a)*3.61,Math.cos(a)*3.61],grade),3.721,.422);
  }
  shaft(p);
  lookout(p);
  mast(p);
}
