import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ConventionMaterials } from './space-shanghai-convention';
import {
  corners,counterclockwise,front,length,lettering,localFace,onFace,panel,planPoint,ribbon,roundedPlan,wall,wordmark,
  type Face,type Plan,
} from './space-shanghai-block';
import { entry as hotelAxis,throat } from './space-shanghai-conference-lobby-plan';
import { bedding } from './space-shanghai-garden';
import { path } from './space-shanghai-plaza';
import { star } from './space-shanghai-globes';
import plan from './space-shanghai-convention-plan.json';
import labels from './space-shanghai-inscriptions.json';

const { rear } = plan;
export function hotelSeal(g:CityGeometry,f:Face,m:THREE.Material,x:number,y:number,d:number,h:number) {
  for(const side of [-1,1]) {
    const curve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(.184,.405,0),new THREE.Vector3(-.17,.39,0),
      new THREE.Vector3(-.341,.116,0),new THREE.Vector3(-.322,-.224,0),
      new THREE.Vector3(-.065,-.447,0),new THREE.Vector3(.298,-.199,0),
    ]);
    const geo=new THREE.TubeGeometry(curve,20,.058,6,false);
    geo.scale(h,h,h*.51).rotateZ(-.12).translate(x+side*h*.367,y,d);
    onFace(g,f,geo,m);
  }
}

// The south elevation is measured from the west end of the hotel.
// Positive d is across the driveway. Door thresholds lie 8.7 m behind it.
const base=rear.axis[0],end=rear.axis[1];
const street=localFace(base[0],base[1],Math.atan2(end[1]-base[1],end[0]-base[0]));
const face=(u:number,d=0):Face=>(x,y,z=0)=>street(u+x,y,d+z);

function hotelRooms(g:CityGeometry,m:ConventionMaterials,font:Font) {
  const f=street;
  panel(g,f,[118.9,28.44,.125],[69.78,21.244,.084],m.verde);
  rear.rooms.forEach(([x,z,w],index)=>{
    const at=localFace(x,z,Math.atan2(end[1]-base[1],end[0]-base[0]));
    rear.levels.forEach(([y,h],floor)=>{
      const width=w-.559;
      const glass=new THREE.PlaneGeometry(width,h-y);
      const uv=glass.getAttribute('uv');
      for(let i=0;i<4;i++)uv.setXY(i,index+uv.getX(i),floor+uv.getY(i));
      onFace(g,at,glass.translate(0,(y+h)/2,.127),m.rooms);
      for(const s of [-1,1]) {
        panel(g,at,[.08,h-y,.122],[s*width*.194,(y+h)*.5,.183],m.frame);
        panel(g,at,[.137,h-y,.159],[s*width*.5,(y+h)*.5,.193],m.frame);
      }
      for(const j of [y,h])panel(g,at,[w+.057,.102,.179],[0,j,.204],m.frame);
    });
  });
  for(const [y,t] of [[6.819,.3],[9.241,.15],[12.761,.168],[16.372,.315],[20.021,.131],[23.474,.374],[35.412,.415]]) {
    panel(g,f,[119,t,.473],[69.76,y,.354],m.profile);
    panel(g,f,[119,.065,.686],[69.76,y+.5*t,.365],m.frame);
  }
  for(let j=0;j<=15;j++) {
    const u=10.21+j*7.93;
    panel(g,f,[1.692,29.69,1.428],[u,20.611,.424],m.pier);
    for(const sign of [-1,1])panel(g,f,[.088,27.204,.115],[u+sign*.712,19.701,1.191],m.profile);
    for(const [y,w,h,d]of [[6.014,2.289,.349,1.839],[6.37,2.028,.296,1.812],[33.049,1.883,.169,1.594],
      [33.793,2.187,1.309,1.781],[34.433,2.478,.239,1.946],[34.989,2.769,.831,2.11],[35.44,3.129,.162,2.26]]){
      panel(g,f,[w,h,d],[u,y,.394],m.profile);
    }
    for(let i=-2;i<=2;i++){
      g.beam(f(u+.304*i,33.079,1.231),f(u+.519*i,34.756,1.574),.185,m.frame,.152,true);
    }
    for(const s of [-1,1]) {
      onFace(g,f,new THREE.TorusGeometry(.216,.078,6,14).translate(u+s*1.021,34.84,1.467),m.profile);
    }
    if(j===15)break;
    panel(g,f,[6.393,11.709,.107],[u+3.965,29.491,.169],m.salon);
    panel(g,f,[6.391,.181,.179],[u+3.965,24.72,.295],m.steel);
    for(let k=-2;k<=2;k++)panel(g,f,[.071,11.467,.133],[u+3.965+k*1.11,29.412,.283],m.steel);
    for(let k=0;k<5;k++) panel(g,f,[6.48,.063,.15],[u+3.965,25.49+k*1.974,.261],m.dark);
    // White grille in front of the hotel balconies, over the room grid.
    for(const sign of [-1,1]){
      const u0=u+3.965;
      g.beam(f(u0+sign*2.997,20.118,.445),f(u0+sign*.64,23.148,.445),.119,m.frame);
      panel(g,f,[.115,17.551,.181],[u0+2.964*sign,14.726,.506],m.frame);
    }
    for(const y of [8.66,11.4,14.741,18.643,21.865]){
      panel(g,f,[6.503,.066,.088],[u+3.965,y,.518],m.frame);
    }
  }
  for(const [u,w] of [[5.24,10.483],[133.58,10.013]]){
    panel(g,f,[w,39.71,1.662],[u,19.854,.463],m.block);
    for(const sign of [-1,1])panel(g,f,[.24,39.86,.191],[u+sign*(w/2-.262),19.932,1.301],m.profile);
    for(const h of [5.72,6.54,35.5,36.17,39.377])panel(g,f,[w+.048,.206,.346],[u,h,1.346],m.profile);
  }
  for(const [y,w,d]of [[35.486,.828,1.61],[36.052,.382,1.87],[39.629,.488,1.172],[39.905,.132,1.46]]) {
    panel(g,f,[119.17,w,d],[69.703,y,.488],m.profile);
  }
  for(let i=0;i<15;i++) {
    const u=14.18+i*7.93;
    panel(g,f,[7.781,2.622,.194],[u,37.829,.077],m.soffit);
    panel(g,f,[7.573,2.428,.205],[u,37.829,.136],m.block);
    onFace(g,f,new THREE.TorusGeometry(.39,.063,6,16).translate(u,37.813,.251),m.profile);
  }
  [...labels.sicc].forEach((c,j)=>lettering(g,f,font,c,[133.593,30.99-j*3.13,1.455],2.846,2.394,m.dark,.174));
  for(let i=0;i<3;i++){
    const r=1.695-.36*i;
    onFace(g,f,new THREE.TorusGeometry(r,.122,6,22,Math.PI).translate(133.605,33.071,1.514),m.blue);
  }
  panel(g,f,[4.202,.143,.265],[133.533,33.036,1.479],m.blue);
}

export const HOTEL_FOYER='pudong-riverside-entry-v1';
// Use the same lamp positions on the curved ceiling and granite. Absolute
// plan coordinates keep the pools of light continuous across the nosings.
export function entranceFinish(m:THREE.Material) {
  const compile=m.onBeforeCompile;
  m.userData.spaceShaderKey=HOTEL_FOYER;
  m.customProgramCacheKey=()=>HOTEL_FOYER;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    const vars='varying vec3 foyerP,foyerN;\n';
    shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec2 rel=position.xz-vec2(-21.,59.1);
      foyerP=vec3(dot(rel,vec2(.863045,-.505126)),position.y,dot(rel,vec2(.505126,.863045)));
      foyerN=normal;
    `);
    shader.fragmentShader=vars+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 pavingCell=foyerP.xz/vec2(1.262,.627);
      vec2 pavingGap=abs(fract(pavingCell+.5)-.5);
      vec2 pavingD=max(fwidth(pavingCell),.0001);
      vec2 edge=min(vec2(.008)/pavingD,clamp(.5+(.004-pavingGap)/pavingD,0.,1.));
      float entranceFloor=1.-smoothstep(.59,.76,foyerP.y);
      diffuseColor.rgb*=1.-max(edge.x,edge.y)*.296*entranceFloor;
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec2 support=vec2(abs(foyerP.x-46.56)-3.8635,foyerP.z+1.821);
      float lampDist=length(support);
      float radial=exp(-abs(lampDist-.468)*1.476);
      float warmPool=exp(-.133*abs(foyerP.x-46.56)-.246*abs(foyerP.z+5.464));
      float sign=exp(-.76*length(foyerP-vec3(39.44,2.786,-4.47)));
      float trim=pow(max(0.,foyerN.y),3.)*exp(-abs(foyerP.z+.283)*.473);
      float streak=exp(-abs(support.x)*6.)*trim;
      float led=.048+radial*(.226+.33*entranceFloor)+.59*streak;
      led*=mix(1.,.22+.78*abs(foyerN.y),entranceFloor);
      float grain=fract(sin(dot(floor(foyerP.xz*43.),vec2(2.45,29.669)))*17431.);
      led*=(1.+(grain-.5)*.109*entranceFloor);
      totalEmissiveRadiance+=cityNight*(vec3(1.,.81,.608)*led+vec3(1.,.485,.197)*(warmPool*.279+.921*sign));
    `);
  };
  return m;
}

// The flared supports are lofted through circular rise sections. Each seam
// of light continues over the tangent at the ceiling before it disappears.
function lightTree(g:CityGeometry,m:ConventionMaterials,u:number,d:number) {
  const f=face(u,d),stem=.437;
  const start=3.315,rise=1.411;
  g.add(new THREE.CylinderGeometry(stem,stem,start-.58,36),m.anodised,f(0,(start+.58)*.5));
  const circle=(r:number)=>Array.from({length:36},(_,i)=>planPoint(f,r*Math.cos(i*Math.PI/18),r*Math.sin(i*Math.PI/18)));
  const section=(i:number)=>{
    const a=i*Math.PI/20;
    return {r:stem+rise*(1-Math.cos(a)),y:start+rise*Math.sin(a)};
  };
  for(let i=1;i<=10;i++){
    const a=section(i-1),b=section(i);
    wall(g,circle(a.r),a.y,b.y,m.anodised,circle(b.r));
  }
  for(let j=0;j<4;j++){
    const direction=j*Math.PI/2;
    const line=(offset:number)=>{
      const pts=[f((stem+.01)*Math.cos(direction)+offset*Math.sin(direction),.594,
        (stem+.01)*Math.sin(direction)-offset*Math.cos(direction))];
      for(let i=0;i<=10;i++){
        const {r,y}=section(i);
        pts.push(f((r+.012)*Math.cos(direction)+offset*Math.sin(direction),y-.015,
          (r+.012)*Math.sin(direction)-offset*Math.cos(direction)));
      }
      return pts;
    };
    ribbon(g,line(-.021),line(.021),m.whiteLed);
  }
  g.add(new THREE.CylinderGeometry(.479,.483,.088,32),m.lamps,f(0,.64));
  g.add(new THREE.CylinderGeometry(.506,.552,.068,32),m.steel,f(0,.608));
  for(const [v,w,b]of [[0,3.722,2.22],[-4.364,3.722,2.076]]){
    const roof=roundedPlan(face(u,d+v),w,b,5.37,48);
    g.extrude({points:roof},4.727,.127,m.anodised);
    wall(g,counterclockwise(roof),4.814,4.873,m.white);
  }
}

function lobby(g:CityGeometry,m:ConventionMaterials,font:Font) {
  const f=street;
  for(const [[h,y],ring]of rear.stairs){
    g.extrude({points:corners(ring as Plan)},Number(h),Number(y)-Number(h),m.granite);
  }
  for(let i=0;i<4;i++){
    const h=(i+1)*.145;
    panel(g,f,[79.28,.034,.094],[78.565,h-.015,1.079-i*.365],m.steel);
  }
  for(const [u,w]of [[24.627,27.552],[126.356,6.994]]){
    panel(g,f,[w,4.919,.169],[u,2.886,.102],m.verde);
    const n=Math.round(w/1.412);
    for(let i=0;i<=n;i++)panel(g,f,[.092,4.983,.211],[u+w*(i/n-.5),2.881,.198],m.frame);
    for(const y of [.421,2.106,3.991,5.313])panel(g,f,[w,.125,.336],[u,y,.208],m.metal);
    panel(g,f,[w,.226,2.817],[u,4.893,1.213],m.clear);
    for(let i=0;i<=n;i+=4){
      panel(g,f,[.688,5.583,.892],[u+w*(i/n-.5),2.806,.547],m.pier);
    }
  }
  const [h,deck]=rear.canopy;
  const [floor,roof]=h as number[];
  g.extrude({points:deck as Plan},floor,roof-floor,m.soffit);
  const back=(x:number,width:number,d:number,skin:THREE.Material)=>{
    const l=x-width/2,r=x+width/2,a=hotelAxis-throat,b=hotelAxis+throat;
    const depth=skin===m.glass?.138:.157, h=skin===m.glass?4.865:4.713;
    const mid=skin===m.glass?2.948:2.937;
    panel(g,f,[a-l,h,depth],[(a+l)/2,mid,d],skin);
    panel(g,f,[r-b,h,depth],[(b+r)/2,mid,d],skin);
  };
  back(80.926,84,-8.635,m.glass);
  for(let k=0;k<=42;k++){
    const u=38.911+2*k;
    if (Math.abs(u-hotelAxis)<1.1) panel(g,f,[.117,1.825,.256],[u,4.442,-8.534],m.steel);
    else panel(g,f,[.117,4.811,.256],[u,2.949,-8.534],m.steel);
  }
  for(let k=0;k<42;k++) {
    const u=39.911+2*k;
    panel(g,f,[1.971,.153,9.58],[u,5.342,-3.987],m.steel);
    for(const d of [-7.394,-5.197,-3,-.803]) {
      panel(g,f,[1.864,.084,2.057],[u,5.253,d],m.white);
      if(k%2===0)g.add(new THREE.CylinderGeometry(.108,.097,.049,12),m.lamps,f(u,5.185,d));
    }
  }
  for(const [index,[x,z]] of rear.posts.entries()) {
    // The middle of the hotel entrance is free of a square column after
    // the renovation. The two tree-shaped supports now flank this opening.
    if(index===1)continue;
    const post=localFace(x,z,Math.atan2(end[1]-base[1],end[0]-base[0]));
    panel(g,post,[.837,5.113,1.034],[0,2.923,.016],m.pier);
    panel(g,post,[1.017,1.446,1.146],[0,1.226,.012],m.soffit);
    for(const u of [-.047,.047])panel(g,post,[.034,3.56,.063],[u,3.701,.542],m.dark);
    for(let i=0;i<8;i++)panel(g,post,[.845,.018,1.054],[0,.869+i*.614,.018],m.soffit);
  }
  // A second, transparent canopy projects over the vehicle lane.
  panel(g,f,[119.48,.153,4.831],[69.784,8.521,3.015],m.clear);
  for(let i=0;i<=60;i++){
    const u=10.045+1.991*i;
    panel(g,f,[.113,.21,4.941],[u,8.455,3.003],m.frame);
    if(i%4===0)g.beam(f(u,9.89,1.064),f(u,8.485,5.192),.093,m.frame,.09,true);
    if(i%3===1)panel(g,f,[.341,.092,.414],[u,8.303,4.768],m.whiteLed);
  }
  for(const d of [1.224,2.647,4.071,5.422]){
    panel(g,f,[119.49,.228,.116],[69.777,8.443,d],m.frame);
  }
  for(const u of [42.697,50.424])lightTree(g,m,u,-1.821);
  panel(g,f,[.191,4.782,8.029],[39.286,2.963,-4.403],m.anodised);
  for(const u of [39.475,53.891]){
    panel(g,f,[.581,4.718,8.221],[u,2.924,-4.173],m.anodised);
    for(let i=0;i<=7;i++)panel(g,f,[.612,.018,8.236],[u,.749+i*.597,-4.173],m.soffit);
  }
  const plaque=front(planPoint(f,39.805,-8.24),planPoint(f,39.805,-.63));
  for(const [r,d,mat]of [[1.727,.102,m.warm],[1.672,.171,m.metal],[1.631,.214,m.white]] as const) {
    onFace(g,plaque,new THREE.CylinderGeometry(r,r,.093,60).rotateX(Math.PI*.5).translate(0,2.786,d),mat);
  }
  hotelSeal(g,plaque,m.brass,0,3.419,.31,.625);
  lettering(g,plaque,font,labels.orientalHotel,[0,2.684,.303],2.338,.32,m.dark,.044);
  wordmark(g,plaque,font,labels.orientalHotelEn,[0,2.288,.308],2.411,.147,m.dark,{weight:0,depth:.033});
  for(const [i,[u,w]] of rear.gates.entries()) {
    const entry=face(u,-8.381);
    const centre=1.98;
    if (i===0) {
      back(u,w,-8.381,m.door);
      wall(g,[planPoint(entry,throat),planPoint(entry,-throat)],3.433,5.285,m.clear,undefined,false);
      for(const s of [-1,1]) {
        wall(g,[planPoint(entry,s*throat),planPoint(entry,s*.943)],.586,3.433,m.clear,undefined,false);
      }
    } else panel(g,entry,[w,4.713,.157],[0,2.937,0],m.door);
    for(const s of [-1,1]) {
      const screen=u+(i===0?4.882:3.889)*s;
      const background=i===0&&s>0?m.warm:m.salon;
      panel(g,street,[3.843,3.65,.125],[screen,2.421,-8.216],background);
      for(let j=-10;j<=10;j++)panel(g,street,[.069,3.652,.154],[screen+j*.184,2.427,-8.058],m.dark);
      panel(g,entry,[.773,4.346,.616],[s*2.569,2.761,.298],m.pier);
      for(const offset of [1.255,2.031]){
        panel(g,entry,[.063,4.386,.108],[s*offset,2.77,.138],m.brass);
      }
      const points=Array.from({length:12},(_,j)=>{
        const a=(j/11-.5)*Math.PI*.547;
        return planPoint(entry,s*1.473*Math.cos(a),1.271+1.473*Math.sin(a));
      });
      wall(g,s===1?points:points.reverse(),.611,3.42,m.clear,undefined,false);
      for(const a of [-.861,0,.861])panel(g,entry,[.061,2.846,.065],
        [s*1.475*Math.cos(a),2.01,1.271+1.475*Math.sin(a)],m.brass);
    }
    for(const [y,height,r,mat]of [[.615,.053,1.571,m.steel],[3.41,.247,1.619,m.brass],[3.546,.077,1.627,m.steel]] as const) {
      g.add(new THREE.CylinderGeometry(r,r,height,32),mat,entry(0,y,1.271));
    }
    // Park the four leaves against the two curved drum sides in gate 3.
    if(i===0) {
      for(const s of [-1,1])for(const leaf of [-1,1]){
        const x=s*(.857+leaf*.031);
        wall(g,[planPoint(entry,x,1.271),planPoint(entry,x,1.271+leaf*1.116)],.664,3.298,m.clear,undefined,false);
        for(const y of [.749,1.681,3.271])panel(g,entry,[.048,.048,1.118],[x,y,1.271+leaf*.558],m.brass);
        panel(g,entry,[.054,2.64,.052],[x,1.981,1.271+leaf*1.103],m.brass);
        panel(g,entry,[.042,2.618,.043],[x,1.981,1.271],m.brass);
      }
    } else panel(g,entry,[.139,2.869,.141],[0,centre,1.271],m.brass);
    if(i!==0)for(let j=0;j<4;j++){
      const a=.511+j*Math.PI*.5,door=front(planPoint(entry,1.445*Math.cos(a),1.271+1.445*Math.sin(a)),planPoint(entry,0,1.271));
      panel(g,door,[1.442,2.636,.036],[0,2.017,0],m.clear);
      for(const y of [.746,1.671,3.278])panel(g,door,[1.435,.052,.077],[0,y,.022],m.brass);
      panel(g,door,[.057,2.581,.082],[.682,2.017,0],m.brass);
    }
    for(const y of [3.673,4.677])panel(g,entry,[4.264,.106,.123],[0,y,.246],m.brass);
    for(let j=-2;j<=2;j++)panel(g,entry,[.038,1.174,.079],[.765*j,4.127,.24],m.metal);
    if(i!==0) {
      panel(g,f,[w,1.131,.239],[u,4.788,.93],m.dark);
      lettering(g,f,font,i===1?labels.siccExpo:labels.siccGate,[u,4.81,1.094],4.12,.685,m.lamps,.09);
    }
  }
  for(const sign of [-1,1]){
    const p=f(46.558+sign*7.313,.617,.877);
    g.add(new THREE.CylinderGeometry(.409,.342,.627,18),m.dark,[p[0],p[1]+.238,p[2]]);
    g.add(new THREE.IcosahedronGeometry(.493,1),m.foliage,[p[0],p[1]+.825,p[2]]);
  }
  const blade=front(planPoint(f,54.176,-.063),planPoint(f,54.176,-4.233));
  lettering(g,blade,font,labels.orientalHotel,[0,5.09,.054],3.29,.369,m.lamps,.058);
  path(g,rear.drive as Plan,6.411,.067,m.paving);
}
type Finish=(name:string,color:number,metal?:number,rough?:number,light?:number)=>THREE.Material;
function flags(g:CityGeometry,m:ConventionMaterials,finish:Finish) {
  const banner=[0xe34228,0xf58a32,0xf6ca3c,0xe32219,0x419c68,0x3eaae1,0xe34228,0xf58a32,0xe34228,0x1364ac,0xf6ca3c];
  const fabric=new Map<number,THREE.Material>();
  const yellow=finish('flag stars',0xffde00,.047,.721,.254);
  plan.flags.forEach((data,index)=>{
    const [x,baseY,z,tip,width,height]=data as number[];
    const national=data[6];
    const color=banner[index];
    let cloth=fabric.get(color);
    if(!cloth){
      cloth=finish('flag cloth '+color.toString(16),color,.04,.789,.189);
      fabric.set(color,cloth);
    }
    g.box([.83,.475,.83],[x,baseY-.077,z],m.block);
    for(const [bottom,top,r]of [[baseY+.12,baseY+.681,.168],[baseY+.632,tip,.0685],[tip-.01,tip+.154,.091]]){
      g.add(new THREE.CylinderGeometry(r*.914,r,top-bottom,10),r===.091?m.brass:m.metal,[x,(bottom+top)/2,z]);
    }
    const f=localFace(x+.091,z,-.034);
    const fly=(u:number,y:number,d=0)=>{
      const s=u/width;
      const amount=national?Math.max(0,(s-.46)/.54):s;
      const crease=Math.sin(s*10.3+.4*y+index*.6)*amount;
      return f(u-.038*amount,tip-.25-y-.138*amount+.047*crease,d+.31*crease);
    };
    const upper=Array.from({length:25},(_,j)=>fly(j*width/24,0));
    const lower=Array.from({length:25},(_,j)=>fly(j*width/24,height));
    ribbon(g,upper,lower,cloth);
    ribbon(g,lower,upper,cloth);
    if(!national)return;
    // Official 30 by 20 construction. Each of the four small stars points
    // at the centre of the large star. The hoist stays planar on both faces.
    const unit=width/30;
    for(const [u,v,r]of [[5,5,3],[10,2,1],[12,4,1],[12,7,1],[10,9,1]]) {
      const turn=r===3?0:Math.atan2(v-5,5-u)-Math.PI/2;
      const geo=new THREE.ExtrudeGeometry(star(r*unit,turn),{depth:.032,bevelEnabled:false});
      onFace(g,f,geo.translate(u*unit,tip-.25-v*unit,-.016),yellow);
    }
  });
}

// The perimeter of the event lawn lies just inside the public footpath.
// Keep the end of the east path clear by pinching the bands at the crown.
function lawn(g:CityGeometry,finish:Finish) {
  const centre=localFace(71.2665,29.6621,-.529564);
  const grass=bedding(finish('mown verge',0x608134,.028,.854,.067));
  const red=bedding(finish('crimson bed',0xe44233,.022,.763,.193));
  const gold=bedding(finish('marigolds',0xfbb333,.024,.744,.231));
  const hedge=bedding(finish('clipped hedges',0x315b2a,.057,.774,.098));
  const curve=(r:number):Plan=>Array.from({length:49},(_,i)=>{
    const a=Math.PI*i/48;
    return planPoint(centre,23.95*r*Math.cos(a),1.77+23.62*r*Math.sin(a));
  });
  g.extrude({points:curve(1)},-.073,.159,grass);
  for(const [r,w,h,mat]of [[1,.03,.238,hedge],[.97,.071,.192,red],[.899,.058,.16,gold]] as const){
    const points=curve(r).concat(curve(r-w).reverse());
    g.extrude({points},.084,h,mat);
  }
  for(const sign of [-1,1]){
    for(let i=0;i<7;i++){
      const a=sign*(.176+i*.175);
      const u=18.19*Math.sin(a),d=1.992+18.377*Math.cos(a);
      g.add(new THREE.IcosahedronGeometry(.858,1).scale(1.112,.67,1.093),hedge,centre(u,.452,d));
    }
  }
}

function returns(g:CityGeometry,m:ConventionMaterials) {
  // The ends turn away from the river at different angles. Retain the
  // stepped northeast service core and stop glazing at the two globes.
  const top=plan.body[4][1] as Plan;
  const side=front(top[2],top[1]);
  for(const [y,h]of [[5.718,.542],[11.34,.614],[17.21,.665],[23.628,.719],[29.259,.749],[35.426,.829]]){
    panel(g,side,[34.82,h,2.857],[0,y,1.369],m.profile);
    if(y>35)continue;
    panel(g,side,[34.731,5.211,.131],[0,y+2.907,.71],m.verde);
    for(let i=-11;i<=11;i++)panel(g,side,[.128,5.452,.188],[i*1.489,y+2.879,.837],m.metal);
  }
  for(let i=-3;i<=3;i++){
    panel(g,side,[.942,29.762,2.516],[i*5.671,20.442,1.498],m.profile);
    panel(g,side,[.654,5.834,.818],[i*5.671,2.913,2.187],m.pier);
  }
  for(const [i,j,openings]of [[1,2,9],[3,4,3],[4,5,3],[6,7,2],[7,8,2],[70,0,3]]) {
    const f=front(top[j],top[i]);
    const w=length(top[i],top[j]);
    for(const y of [5.84,6.59,9.73,16.946,23.64,35.599,36.347,39.741]) {
      panel(g,f,[w+.046,y>35?.477:.211,.526],[0,y,.108],m.profile);
    }
    for(let k=0;k<openings;k++) {
      const pitch=w/openings,u=(k+.5-openings*.5)*pitch;
      const bay=Math.min(3.41,pitch*.742);
      if(k===0&&i===1)continue;
      for(const [y,h]of rear.levels){
        if(y<17&&i>4)continue;
        panel(g,f,[bay,h-y,.134],[u,(y+h)*.5,.029],m.verde);
        for(let j=-2;j<=2;j++)panel(g,f,[.076,h-y,.091],[u+bay*j/4,(y+h)*.5,.129],m.frame);
        panel(g,f,[bay+.284,.144,.41],[u,y,.137],m.profile);
      }
      if(k%2===0) {
        panel(g,f,[bay*.73,8.704,.143],[u,29.126,.118],m.soffit);
        for(let j=-3;j<=3;j++)panel(g,f,[.086,8.841,.219],[u+bay*.118*j,29.173,.172],m.profile);
      }
      panel(g,f,[.411,29.121,.198],[u-pitch*.415,20.93,.11],m.block);
    }
  }
}

export function conventionEntrance(g:CityGeometry,m:ConventionMaterials,font:Font,finish:Finish) {
  hotelRooms(g,m,font);
  lobby(g,m,font);
  flags(g,m,finish);
  lawn(g,finish);
  returns(g,m);
}
