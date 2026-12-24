import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { lettering, onFace, panel, type Face } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import labels from './space-shanghai-inscriptions.json';
import type { PanoramaPaint } from './space-bund-panorama';

const pair=[-1,1];
const seq=(length:number)=>Array.from({length},(_,i)=>i);
type Mat=THREE.Material;

// The ground-floor recess is cut in the main plinth. Limit the construction
// behind the glass to what is visible from Huangpu Road.
export function panoramaDoor(g:CityGeometry,f:Face,m:PanoramaPaint,font:Font,w:number) {
  const box=(u:number,y:number,d:number,width:number,height:number,depth:number,material:Mat)=>
    panel(g,f,[width,height,depth],[u,y,d],material);
  const pane=(u:number,y:number,d:number,width:number,height:number)=>
    onFace(g,f,new THREE.PlaneGeometry(width,height).translate(u,y,d),m.clear);
  const post=(u:number,y:number,d:number,diameter:number,height:number,material:Mat)=>
    g.add(new THREE.CylinderGeometry(diameter/2,diameter/2,height,10),material,f(u,y,d));
  const axis=w/6, far=w/2-2.61;
  const rise=.166, landing=rise*9, sill=rise*4;
  const beamWidth=w+2.62;

  // A deep glazed canopy with a narrow box edge, suspended by two
  // diagonal steel tension rods anchored in the stone piers above it.
  box(0,7.782,-.198,w,1.566,.747,m.pale);
  box(0,6.846,1.937,beamWidth-.194,.118,4.858,m.clear);
  for(const k of seq(11)) {
    const u=(k-5)*(beamWidth-.193)/10;
    box(u,6.581,1.942,.143,.443,4.911,m.anodised);
    box(u,6.356,1.937,.188,.047,4.927,m.zinc);
    if(k===10)continue;
    box(u+beamWidth*.049,6.765,4.518,.028,.58,.052,m.anodised);
    for(const s of pair) {
      const x=u+beamWidth*.049+s*.914;
      post(x,6.631,3.187,.211,.316,m.zinc);
      post(x,6.461,3.187,.183,.043,m.lamp);
    }
  }
  for(const z of [.131,2.451,4.293])box(0,6.625,z,beamWidth-.137,.322,.182,m.anodised);
  for(const s of pair) {
    const u=s*(axis+1.229);
    g.beam(f(u,9.252,.212),f(s*1.264*(axis+1.229),6.865,3.986),.098,m.cap,.098,true);
    box(u,9.26,.192,.32,.252,.19,m.anodised);
    box(u*1.264,6.934,3.986,.262,.218,.529,m.zinc);
    box(s*beamWidth*.496,6.691,1.938,.147,.644,4.935,m.zinc);
  }
  box(0,6.722,4.358,beamWidth,.798,.243,m.anodised);
  box(0,6.724,4.495,beamWidth-.037,.552,.094,m.foyer);
  for(const s of pair)box(0,6.735+s*.342,4.49,beamWidth+.036,.086,.149,m.zinc);
  lettering(g,f,font,'The Panorama Shanghai',[-1.556,6.73,4.565],4.678,.269,m.dark,.042);
  lettering(g,f,font,'上海'+labels.panoramaName,[2.449,6.734,4.569],2.83,.34,m.dark,.043);
  box(w/2+.866,4.132,.453,1.429,.842,.139,m.pale);
  lettering(g,f,font,'53',[w/2+.866,4.238,.536],.694,.286,m.bronze,.061);
  lettering(g,f,font,labels.huangpu,[w/2+.866,3.954,.539],.927,.192,m.bronze,.062);

  // Stone-faced columns and central flush glazed doors. Keep the
  // transoms and lower pull handles proud of the glass for close views.
  const half=axis-.961, underside=6.32;
  for(const s of pair) {
    box(s*axis,3.876,-.072,1.887,6.517,1.126,m.pale);
    box(s*(far+1.303),3.886,-.123,2.631,6.433,1.058,m.limestone);
    for(const u of [s*axis,s*(far+1.303)]) {
      const outer=Math.abs(u)>axis;
      box(u,1.073,.241,outer?2.682:1.947,.878,.573,m.planters);
      box(u,1.511,.335,outer?2.689:1.97,.097,.441,m.bevel);
    }
    box(s*axis,3.836,.548,.105,1.979,.179,m.bronze);
    box(s*axis,4.002,.661,.25,1.091,.171,m.lamp);
    for(const t of pair) {
      box(s*axis,4.002+t*.551,.661,.323,.096,.217,m.bronze);
      box(s*axis+t*.123,4.002,.731,.025,1.02,.041,m.brass);
    }
    for(const x of [half,axis+.94,far])box(s*x,3.917,-.149,.087,4.971,.239,m.bronze);
    const gap=far-axis-.94;
    pane(s*(far-gap*.5),(landing+underside)/2,-.187,gap,underside-landing);
    box(s*(far-.5*gap),4.251,-.112,gap,.046,.117,m.brass);
    box(s*(far-.5*gap),1.548,-.153,gap,.113,.166,m.bronze);
  }
  const step=2*half/4;
  for(const j of seq(4)) {
    const u=(j-1.5)*step;
    pane(u,5.313,-.173,step,2.033);
    pane(u,2.861,j===0||j===3?-.168:-.036,step,2.758);
    box(u-step*.5,5.317,-.142,.037,2.05,.066,m.anodised);
    box(u-step*.5,2.868,-.043,.051,2.781,.072,m.zinc);
    box(u,2.595,.038,step-.038,.072,.024,m.brass);
    box(u,1.581,-.034,step-.028,.16,.087,m.bronze);
  }
  box(0,4.307,-.076,2*half,.183,.313,m.zinc);
  box(0,4.326,.112,.492,.119,.076,m.dark);
  for(const s of pair) {
    post(s*.237,2.791,.16,.046,1.059,m.brass);
    for(const k of pair)g.beam(f(s*.237,2.789+k*.468,-.034),f(s*.237,2.789+k*.468,.159),.046,m.brass,.046,true);
  }

  // One bay of visible lobby, with a stone surround, dark slatted
  // wall panels and the low ring chandelier visible through the transom.
  box(0,landing-.082,-3.617,w,.163,8.371,m.paving);
  box(0,3.924,-7.317,w,5.011,.196,m.foyer);
  box(0,6.58,-3.703,w,.574,7.998,m.pale);
  box(0,6.279,-4.137,11.58,.143,5.251,m.oak);
  box(0,6.219,-4.124,10.767,.109,4.943,m.soffit);
  box(0,6.162,-4.119,10.51,.052,4.687,m.foyer);
  for(const s of pair) {
    box(s*far,3.919,-3.851,.271,5.017,7.092,m.foyer);
    box(s*6.15,3.862,-7.136,4.336,4.977,.292,m.oak);
    for(const k of seq(14))box(s*(4.247+k*.292),3.881,-6.971,.094,4.631,.077,m.brass);
    box(s*3.832,3.826,-7.046,.086,4.724,.164,m.brass);
    box(s*3.709,3.826,-7.055,.049,4.724,.146,m.lamp);
    box(s*5.296,2.051,-5.341,3.691,1.169,1.304,m.oak);
    box(s*5.296,2.657,-5.341,3.853,.121,1.362,m.bevel);
    box(s*5.296,2.136,-4.671,3.593,.744,.094,m.foyer);
    box(s*5.296,1.705,-4.662,3.526,.041,.077,m.soffit);
    box(s*5.683,2.934,-5.309,.686,.469,.076,m.dark);
    post(s*5.683,2.809,-5.317,.071,.241,m.bronze);
    for(const z of [-.991,-2.433,-5.938])for(const u of [1.938,6.873]) {
      const y=Math.abs(u)>6||z> -1.2?6.287:6.13;
      post(s*u,y,z,.239,.057,m.anodised);
      post(s*u,y-.031,z,.191,.028,m.lamp);
    }
  }
  // A second opening is visible in the back wall from the pavement.
  box(0,3.165,-7.122,5.049,3.362,.193,m.bronze);
  box(0,3.131,-7.005,4.426,3.212,.072,m.oak);
  box(0,4.625,-6.929,4.511,.048,.074,m.lamp);
  for(const s of pair) {
    box(s*1.114,3.032,-6.947,1.968,2.866,.069,m.foyer);
    for(const t of pair)box(s*(1.126+t*.939),3.04,-6.877,.051,2.867,.103,m.brass);
    post(s*.241,2.927,-6.811,.064,1.216,m.bronze);
  }
  post(0,5.778,-3.947,.077,.868,m.brass);
  post(0,5.296,-3.947,.667,.127,m.brass);
  post(0,5.163,-3.947,.606,.133,m.lamp);
  for(const radius of [.88,.557]) {
    const y=radius>.6?5.378:5.167;
    g.add(new THREE.TorusGeometry(radius,.041,5,28).rotateX(Math.PI/2),m.brass,f(0,y,-3.947));
    for(const j of seq(12)) {
      const a=j*Math.PI/6,x=radius*Math.cos(a),d=-3.947+radius*Math.sin(a);
      if(j%3===0)g.beam(f(0,5.661,-3.947),f(x,y,d),.027,m.brass,.027,true);
      post(x,y-.071,d,.073,.181,m.brass);
      g.add(new THREE.SphereGeometry(.072,6,4),m.lamp,f(x,y-.142,d));
    }
  }

  // Two flights with a flat central landing, brown granite edging and
  // handrails. The sides are kept inside the drop-off apron.
  for(const j of seq(9)) {
    const lower=j<4;
    const top=(j+1)*rise, end=lower?6.139-j*.369:2.598-(j-4)*.397;
    const width=lower?12.921:14.719;
    box(0,(top-.042)/2,(end-.668)/2,width,top-.038,end+.668,m.paving);
    box(0,top-.031,end-.061,width+.032,.068,.173,m.bevel);
    box(0,top-.067,end+.021,width-.051,.027,.031,m.bronze);
  }
  // Keep the landing inside its own riser. A protruding deck would
  // cover the third tread of the lower flight.
  box(0,sill-.179,3.889,18.846,.342,2.079,m.paving);
  for(const s of pair) {
    box(s*8.424,.349,3.151,2.04,.692,6.193,m.planters);
    box(s*8.424,.693,3.088,2.081,.089,6.297,m.bevel);
    box(s*6.976,.339,5.56,1.132,.696,1.419,m.planters);
    box(s*6.976,.697,5.56,1.152,.056,1.437,m.bevel);
    box(s*7.741,1.076,1.371,.713,.931,2.842,m.planters);
    box(s*7.741,1.563,1.371,.736,.082,2.937,m.bevel);
    for(const [a,b,start,end,u] of [[.493,2.92,2.423,1.582,7.127],[4.76,6.069,1.562,1.042,6.253]]) {
      for(const d of [a,b]) {
        const y=d===a?start:end;
        post(s*u,y-.441,d,.048,.935,m.zinc);
        post(s*u,y-.896,d,.109,.088,m.dark);
      }
      g.beam(f(s*u,start,a),f(s*u,end,b),.081,m.zinc,.081,true);
      g.beam(f(s*u,start-.516,a),f(s*u,end-.516,b),.038,m.zinc,.038,true);
    }
    box(s*7.865,1.222,5.261,.318,.987,.331,m.dark);
    box(s*7.865,1.399,5.431,.234,.449,.029,m.lamp);
    box(s*7.865,1.731,5.261,.339,.075,.346,m.bronze);
    for(const t of pair)post(s*(8.919+t*.404),.874,5.329,.106,.351,m.dark);
    g.beam(f(s*8.428,1.031,5.327),f(s*9.418,1.031,5.327),.117,m.brass,.117,true);
    for(const i of seq(2)) {
      const u=s*(8.631+.373*i),d=1.311+2.013*i;
      g.add(new THREE.CylinderGeometry(.436,.316,.683,8),m.planters,f(u,1.069,d));
      post(u,1.403,d,.901,.079,m.bevel);
      post(u,1.682,d,.089,.563,m.oak);
      for(const k of seq(11)) {
        const a=k*2.4,r=.453*Math.sqrt(k/11);
        const leaf=new THREE.DodecahedronGeometry(.316-.047*Math.sin(a),0).scale(1,.904,1.08);
        g.add(leaf.rotateY(a),m.leaf,f(u+r*Math.cos(a),2.196-.944*r,d+r*Math.sin(a)));
      }
    }
  }
}
