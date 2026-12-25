import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Plants } from './space-xuhui-botany';
import { panel, segment } from './space-xuhui-dome-mall-common';
import { facade } from './space-xuhui-elements';
import { offset, tau } from './space-xuhui-kit';
import { slidingDoors } from './space-xuhui-lumina-gateway';
import { garden } from './space-xuhui-lumina-planting';
import type { Plot } from './space-xuhui-plot';
import { between, right } from './space-xuhui-survey';

function skylight(p:Plot,y:number){
  // Six triangular facets on a hexagonal curb. Each straight bar spans
  // a complete row of cells, avoiding a separate mesh per glass triangle.
  const n=6;
  const center:Point=[-182.84,338.49];
  const pts=(r:number):Plan=>Array.from({length:6},(_,j)=>offset(...center,.162+j*tau/6,r,0));
  const foot=pts(11.419),glass=pts(10.948);
  p.slab('panel',foot,y-.039,y+.437);
  p.slab('graphite',glass,y+.413,y+1.196);
  p.line('light',foot,y+.477,.122,.096,true);
  for(let i=0;i<6;i++){
    const a=glass[i],b=glass[(i+1)%6];
    const f=segment(p,b,a),r=f.width/2;
    panel(p,f,'pane',-r,r,y+.492,y+1.195,.018);
    for(let j=0;j<n;j++)f.box('silver',-r+f.width*j/n,y+.859,.051,.068,.79,.083);
    const xyz=(s:number,t:number):Vec3=>{
      const [x,z]=between(center,between(a,b,t/(s+t||1)),(s+t)/n);
      return [x,y+2.831-(s+t)*1.557/n,z];
    };
    for(let j=0;j<n;j++){
      for(let k=0;k<n-j;k++){
        const A=xyz(k,j),B=xyz(k+1,j),C=xyz(k,j+1);
        p.tri('panel',A,C,B);
        if(k+j<n-1)p.tri('panel',C,xyz(k+1,j+1),B);
      }
      p.beam('steel',xyz(j,0),xyz(j,n-j),.098);
      if(j>0)p.beam('steel',xyz(0,j),xyz(n-j,j),.079);
      p.beam('steel',xyz(0,n-j),xyz(n-j,0),j===0?.171:.079);
    }
    for(const s of [.161,.503,.843]){
      const [x,z]=between(foot[i],foot[(i+1)%6],s);
      p.box('light',x,y+1.109,z,.151,.212,.149);
      p.pole('steel',x,z,y+.413,y+1.046,.045,4);
    }
  }
}

function screen(p:Plot,y:number,x:number,z:number,a:number,w:number,d:number,h:number,vents=false){
  const f=facade(p,x,z,a);
  f.box('graphite',0,y+h/2,0,w,h+.021,d);
  f.box('panel',0,y+h+.047,0,w+.161,.139,d+.169);
  f.box('graphite',0,y+h+.122,0,w-.518,.065,d-.451);
  for(const s of [-1,1]){
    for(let j=1;j<=7;j++)
      f.box('steel',0,y+h*j/8,s*(d/2+.087),w,.108,.192);
    for(let j=-2;j<=2;j++)
      f.box('silver',w*j/5,y+h/2,s*(d/2+.192),.081,h,.066);
    f.box('light',0,y+.135,s*(d/2+.203),w,.197,.097);
    f.box('panel',s*w/2,y+h/2,0,.13,h,d);
    f.box('steel',s*(w/2+.08),y+h*.561,0,.106,h*.753,d-.703);
    for(let i=1;i<6;i++)
      f.box('panel',s*(w/2+.156),y+h*(.204+i*.118),0,.065,.079,d-.885);
    f.box('light',s*(w/2+.078),y+.155,0,.05,.153,d-.056);
  }
  for(let i=0;i<=12;i++)f.box('steel',w*(i/12-.5),y+h+.174,0,.065,.045,d-.32);
  for(let i=-2;i<=2;i++)f.box('steel',0,y+h+.189,d*i/6,w-.271,.041,.066);
  if(!vents)return;
  const length=6.784;
  for(const s of [-1,1]){
    const u=s*length/2;
    f.box('panel',u,y+h+.319,0,length-.242,.191,2.99);
    for(let i=-1;i<=1;i++){
      const k=u+2.096*i;
      f.pole('steel',k,0,y+h+.352,y+h+.48,2.012,12);
      f.pole('graphite',k,0,y+h+.477,y+h+.503,1.761,12);
      for(let j=0;j<3;j++)f.box('steel',k,y+h+.538,0,1.632,.047,.107,j*Math.PI/3);
    }
  }
}

function stair(p:Plot,y:number){
  const f=facade(p,-201.2,345.373,-.342-right);
  f.box('pane',0,y+2.108,0,10.061,4.286,5.433);
  f.box('silver',0,y+4.229,0,10.303,.214,5.712);
  f.box('graphite',0,y+4.331,0,9.772,.143,5.131);
  for(const s of [-1,1]){
    f.box('panel',s*2.357,y+4.627,0,3.316,.494,3.729);
    for(const t of [-1,1])f.pole('steel',s*2.357,t*.887,y+4.817,y+5.013,1.323,8);
  }
  for(let i=-3;i<=3;i++)f.box('steel',i*1.58,y+2.066,2.75,.091,4.188,.131);
  slidingDoors(p,f,0,y,3.315,1.684);
  f.box('panel',0,y+3.626,3.191,5.216,.22,2.407);
  f.box('light',0,y+3.546,4.408,5.177,.112,.056);
}

export function roofGarden(p:Plot,plants:Plants,y:number){
  skylight(p,y);
  screen(p,y,-195.031,368.366,-.004,31.278,12.869,2.519,true);
  screen(p,y,-159.331,341.23,1.351,21.353,8.636,2.372);
  screen(p,y,-191.283,316.955,-.326,32.201,9.47,3.937,true);
  stair(p,y);
  const bed=(a:Point,b:Point,c:Point,d:Point)=>garden(p,plants,y,[a,b,c,d],'stripes');
  bed([-211.32,358.93],[-202.71,352.85],[-190.35,359.94],[-209.75,360.817]);
  bed([-177.41,360.99],[-166.06,355.08],[-160.87,364.65],[-174.78,368.87]);
  bed([-162.79,354.35],[-153.01,352.57],[-153.69,356.77],[-158.23,363.196]);
  bed([-174.21,327.508],[-163.42,321.12],[-160.83,327.31],[-169.87,331.39]);
  bed([-168.12,314.78],[-162.51,312.34],[-160.49,319.71],[-165.41,318.27]);
  bed([-210.239,330.19],[-196.494,325.619],[-196.155,332.118],[-207.008,337.912]);
  bed([-195.362,348.11],[-193.63,347.522],[-183.64,352.715],[-184.617,357.044]);
  bed([-179.874,352.177],[-169.11,343.557],[-167.437,351.5],[-178.941,356.624]);
}
