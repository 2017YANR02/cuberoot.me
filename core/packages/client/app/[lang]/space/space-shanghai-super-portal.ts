import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry } from './space-shanghai-geometry';
import { length,lettering,localFace,panel,planPoint,wall,wordmark,type Face,type Plan } from './space-shanghai-block';
import { screen } from './space-shanghai-advert';
import { mallDoors } from './space-shanghai-super-brand-door';
import { apron } from './space-shanghai-plaza';
import { crownCourse,stripes,type BrandKit } from './space-shanghai-super-cladding';
import names from './space-shanghai-inscriptions.json';

// Public pedestrian bridge level, lower glazed entrance and L3 escalators
// are separate thresholds. The mapped node at p2 is central to the two
// piers. Coordinates on this elevation run left to right from the ring.
export function superPortal(g:CityGeometry,ring:Plan,font:Font,kit:BrandKit) {
  const {bronze,gold,dark,metal,white,steel,glass,lamps,warm,cream,display,paving}=kit;
  const [l,o,r]=ring.slice(1,4);
  const f=localFace(...o,Math.atan2(r[1]-l[1],r[0]-l[0]));
  const left=-length(l,o),right=length(o,r);
  const band=(u:number,w:number,y:number,h:number,d:number,m:THREE.Material,thick=.648)=>{
    panel(g,f,[w,h,thick],[u,y,d-thick*.5],m);
  };
  const slots=(u:number,w:number,y:number,h:number,n:number,d:number)=>{
    wall(g,[planPoint(f,u+w*.5,d),planPoint(f,u-w*.5,d)],y,y+h,glass,undefined,false);
    for(let j=0;j<=n;j++)band(u+w*(j/n-.5),.091,y+h*.5,h,d+.111,steel,.168);
  };

  // Flanking stone piers are clad in courses. The two LED apertures have
  // different return widths but mirror each other on the elevation.
  for(const s of [-1,1]) {
    const end=s<0?left:right;
    const edge=s*8.969,w=Math.abs(end-edge),mid=(edge+end)*.5;
    // The 3F covered approach ends at the middle of the left pier.
    // Carry the same opening through the stone and the striped facing.
    const gapL=-13.69,gapR=-11.81,head=13.21;
    if(s<0){
      const cap=21.665+43.383/2,foot=21.665-43.383/2;
      for(const [x0,x1,y0,y1] of [[end,gapL,foot,cap],[gapR,edge,foot,cap],
        [gapL,gapR,foot,10.0],[gapL,gapR,head,cap]]){
        band((x0+x1)/2,x1-x0,(y0+y1)/2,y1-y0,-.077,cream,1.253);
      }
      stripes(g,f,end,gapL,9.274,13.38,kit);
      stripes(g,f,gapR,edge,9.274,13.38,kit);
      stripes(g,f,gapL,gapR,head,13.38,kit);
    }else band(mid,w,21.665,43.383,-.077,cream,1.253);
    const half=(s*5.326+edge)*.5;
    band(half,3.643,33.512,19.622,-.077,cream,1.253);
    stripes(g,f,edge,end,s<0?13.38:9.274,43.207,kit);
    stripes(g,f,s*5.326,edge,23.794,43.207,kit);
    const offset=s===1?15.932:-16.865;
    screen(g,f,offset,29.072,14.29,24.065,.434,dark,display);
    band(offset,14.73,16.872,.091,.481,bronze);
    band(edge-.067*s,.176,11.963,23.85,.032,metal,.947);
    const geo=new THREE.CylinderGeometry(1.347,1.347,23.716,36,1,true);
    const uv=geo.getAttribute('uv');
    for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)+6);
    g.add(geo,display,f(7.3*s,11.856,1.3));
    for(const y of [.287,23.626]){
      g.add(new THREE.CylinderGeometry(1.406,1.431,.412,36),bronze,f(7.3*s,y,1.3));
    }
  }
  // The upper three slots have folded, faceted metal fins. Lower levels
  // show a continuous recessed glazed stairwell between the two piers.
  slots(0,10.673,23.611,21.692,8,-.928);
  // Carry the street doorway through the recessed curtain and use
  // clear glass only between the two existing 3F bakery window sills.
  for(const [a,b,lo] of [[-8.967,.045,.023],[.045,3.005,3.483],[3.005,8.967,.023]]){
    wall(g,[planPoint(f,b,-1.179),planPoint(f,a,-1.179)],lo,10.22,glass,undefined,false);
  }
  for(const [lo,hi,pane] of [[10.22,12.54,kit.clear],[12.54,23.716,glass]] as const){
    wall(g,[planPoint(f,8.967,-1.179),planPoint(f,-8.967,-1.179)],lo,hi,pane,undefined,false);
  }
  for(let i=0;i<=14;i++){
    const u=17.934*(i/14-.5),lo=u>=0 && u<3.005?3.483:.023;
    band(u,.091,(lo+23.716)/2,23.716-lo,-1.068,steel,.168);
  }
  for(const side of [-1,1]){
    band(side*9.019,.142,11.831,23.723,.036,bronze,1.455);
    band(side*5.352,.162,34.477,21.691,.059,bronze,1.114);
  }
  for(const [lo,hi] of [[9.716,10.22],[12.54,13.35],[15.484,15.961],[18.531,20.108],
    [23.778,25.434],[28.692,30.57],[33.761,35.473],[39.241,41.15]]){
    band(0,lo<23.7?15.287:10.737,(lo+hi)*.5,hi-lo,-.278,gold,1.074);
  }
  for(let j=-2;j<=2;j++){
    for(const y of [37.34,43.247]) {
      const x=j*2.089,h=y>40?4.107:3.736;
      const fold:Plan=[[x-.45,-.897],[x+.45,-.897],[x+.457,-.426],[x-.135,.014],[x-.45,-.303]]
        .map(([a,d])=>planPoint(f,a,d));
      g.extrude({points:fold},y-h*.5,h,metal);
    }
  }
  crownCourse(g,f,left,-5.299,43.181,kit);
  crownCourse(g,f,5.299,right,43.181,kit);
  crownCourse(g,f,-5.299,5.299,45.224,kit);
  for(let j=0;j<=10;j++){
    band(left+(right-left)*j/10,.047,46.662,6.41,.564,bronze,.047);
  }
  apron(g,f,paving,left-.332,right+.181,-2.227,4.51,.021,5.31,.991,4.35);
  const lobby:Face=(u,y,d=0)=>f(u,y,d-.214);
  mallDoors(g,lobby,.041,12.2,4,3.689,3.338,kit,2,gold);
  band(0,16.18,4.261,.698,3.187,bronze,.422);
  band(0,15.756,4.598,.092,3.308,warm,.307);
  for(const u of [-5.954,-3.573,-1.192,1.192,3.573,5.954]) {
    band(u,.037,5.412,1.894,2.362,dark,1.328);
  }
  lettering(g,f,font,names.superBrand,[0,5.654,2.427],10.626,1.789,lamps,.171);
  wordmark(g,f,font,names.superBrandEn,[0,4.226,3.337],13.728,.805,lamps,
    {weight:.018,spacing:.075,depth:.129});
  // Adjacent L3 doors line up with the straight final threshold, clear of
  // the stair down to the glass entrance centred at street level.
  const upper:Face=(u,y,d=0)=>f(-12.75+u,y,d+.045);
  mallDoors(g,upper,10.01,5.798,3,3.395,1.21,kit,1);
  slots(-12.75,5.785,13.57,1.236,4,.134);
  band(-12.75,6.05,14.883,.131,.293,metal);
  for(const u of [12.33]){
    const w=5.42;
    slots(u,w,8.19,6.096,3,.061);
    for(const h of [10.32,12.038])band(u,w,h,.148,.175,metal,.195);
    band(u,w+.517,14.48,.297,.12,white,.143);
  }
  for(const [u,w] of [[(left-9.016)*.5,-left-9.016],[(right+9.019)*.5,right-9.019]]){
    slots(u,w,.038,7.133,5,.028);
    band(u,w,7.654,1.119,.361,bronze,.403);
    for(let j=-2;j<=2;j++)band(u+w*j/5,.166,3.513,7.047,.245,warm,.201);
  }
}
