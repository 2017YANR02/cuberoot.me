import * as THREE from 'three';
import { onFace, type Face, type Plan } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';

// A low relief in seven scenes. These are original silhouettes rather than
// a reproduction of the sculptors' individual portraits. They conform to the
// inclined, cylindrical stonework even when viewed along the wall.
export function gallery(g:CityGeometry, lo:number, hi:number, field:THREE.Material, raised:THREE.Material, dark:THREE.Material) {
  const radius=18.9;
  const length=(hi-lo)*radius;
  // Reserve the high ends where the paving rises to screen height.
  // Figure totals follow the seven groups. Distribution is approximate.
  const flank=33.7*Math.PI/180;
  const figures=[12,14,16,11,13,16,15];
  const surface:Face=(u,y,d=0)=>{
    const r=18.307+.26658*(y-.63)-d, a=lo+flank+u*(hi-lo-2*flank)/length;
    return [r*Math.cos(a),y,r*Math.sin(a)];
  };
  const cut=(pts:Plan,depth:number,m=raised,base=-.04)=>{
    const shape=new THREE.Shape(pts.map(([x,y])=>new THREE.Vector2(x,y)));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:depth-base,bevelEnabled:false});
    onFace(g,surface,geo.translate(0,0,base),m);
  };
  const slab=(u:number,y:number,w:number,h:number,d:number,m=raised) =>
    cut([[u,y],[u+w,y],[u+w,y+h],[u,y+h]],d,m);
  const line=(x:number,y:number,w:number,h:number,t:number,depth:number,m=raised)=>{
    const f=t/(2*Math.hypot(w,h)), dx=-h*f,dy=w*f;
    cut([[x+dx,y+dy],[x-dx,y-dy],[x+w-dx,y+h-dy],[x+w+dx,y+h+dy]],depth,m);
  };
  // Stepped ends carry a draped wreath. Each rosette, leaf and ribbon is
  // in relief so it can receive shadows when the sun moves across the court.
  const wing=7.66;
  for(const side of [1,-1]){
    const at=(x:number)=>side>0?x:length-x;
    for(let j=0;j<3;j++) {
      const x=at(.44+j*.72);
      line(x,1.532+.374*j,side*(2.85-.46*j),0,.331,.097+.024*j);
      line(x,3.631-.291*j,side*2.43,0,.207,.076+.016*j,field);
      line(x,1.14+.193*j,0,.588,.238,.115+.012*j,field);
    }
    const centre=at(4.67);
    for(let j=0;j<24;j++){
      const a=j*Math.PI/12, b=a+.174;
      const x=centre+1.055*Math.cos(a),y=2.644+1.083*Math.sin(a);
      line(x,y,1.055*(Math.cos(b)-Math.cos(a)),1.083*(Math.sin(b)-Math.sin(a)),.164,.091,field);
      for(const k of [-1,1]){
        const leaf=(h:number,d:number):[number,number]=>[x+h*Math.cos(a)-d*Math.sin(a),y+h*Math.sin(a)+d*Math.cos(a)];
        cut([leaf(0,0),leaf(.186*k,.056),leaf(.274*k,.332),leaf(.041*k,.197)],.135+.023*k);
      }
    }
    for (const s of [1,-1]){
      cut([[centre,1.75],[centre+.493*s,1.583],[centre+1.47*s,1.429],
        [centre+1.346*s,1.213],[centre+1.643*s,1.082],[centre+1.037*s,1.061],[centre,1.471]],.191+s*.01);
      cut([[at(6.47),2.52],[at(6.7),2.52],[at(7.46),2.52+1.427*s],[at(7.02),2.52+1.202*s]],.086+s*.01,field);
    }
  }
  let seed=1949;
  const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const width=(length-wing*2)/7;
  for(let p=0;p<7;p++){
    const x=wing+p*width;
    for(let j=0;j<7;j++) {
      const y=2.49+rand()*1.59;
      const start=x+j*width/7;
      slab(start,1.79,1.63,y-1.79,.02+.026*rand(),field);
      line(start,.91,1.563,.27*rand(),.113,.04+.03*rand());
      if(j%2===0) line(start,3.115,1.746,.564,.09,.047+.03*rand(),field);
    }
    if (p===0) {
      // A junk with a fan of battens, and breaking waves on the Huangpu.
      line(x+3.12,2.,0,2.194,.131,.085);
      cut([[x+.53,2.762],[x+2.949,4.122],[x+2.949,2.71]],.104);
      cut([[x+3.33,3.865],[x+5.73,3.148],[x+6.161,2.671],[x+3.33,2.726]],.093);
      cut([[x+.653,2.477],[x+6.532,2.617],[x+5.918,2.162],[x+1.442,2.073]],.11,field);
      for(let j=0;j<4;j++)line(x+3.452,2.772+j*.234,1.987,-.123*j,.038,.119,field);
    } else if (p===1 || p===4) {
      // Print sheets and the stepped stone portal of a shikumen lane.
      for(let k=0;k<4;k++) {
        const u=x+.43+2.966*k;
        if(p===1){
          cut([[u,2.584],[u+.338,3.91],[u+2.21,4.089],[u+1.876,2.763]],.083+.002*k);
          for(let j=0;j<4;j++)line(u+.401+j*.038,2.981+j*.213,1.362,.125,.062,.105,field);
        } else {
          line(u+.197,2.03,0,1.49,.161,.079);
          line(u+2.297,2.03,0,1.49,.161,.079);
          slab(u,3.448,2.592,.231,.11);
          cut([[u+.19,3.709],[u+1.264,4.179],[u+2.401,3.709]],.101,field);
        }
      }
    } else if (p===2 || p===5) {
      // Sawtooth mills, stacks and a spoked flywheel.
      for(let k=0;k<5;k++){
        const u=x+.141+2.293*k;
        cut([[u,2.055],[u,3.249],[u+2.159,3.872],[u+2.159,2.055]],.076+.008*rand(),field);
        if(k%2===0)slab(u+.229,2.067,.33,2.074,.102+.001*k);
        for(let j=0;j<3;j++) slab(u+.639+.416*j,3.012,.271,.31,.09+.005*rand());
      }
      for(let k=0;k<18;k++){
        const a=k*Math.PI/9,b=a+Math.PI/9;
        line(x+4.08+Math.cos(a),2.858+Math.sin(a),Math.cos(b)-Math.cos(a),Math.sin(b)-Math.sin(a),.149,.123,field);
        if(k%3===0)line(x+4.08,2.858,Math.cos(a),Math.sin(a),.094,.129+.003*k,field);
      }
    }
    if(p>=3){
      for (const k of [1,7]){
        const u=x+k;
        line(u+.371,1.775,-.362,2.326,.078,.135);
        cut([[u,4.105],[u+1.405,3.866],[u+2.796,4.022],[u+3.762,3.806],[u+2.935,3.649],
          [u+3.23,3.284],[u+1.609,3.123],[u+.16,3.413]],.149,raised);
        line(u+.196,3.779,1.168,-.235,.075,.154,field);
      }
    }
    // Carved figures have different strides, coats, raised arms and headwear.
    // The foreground is stepped forward from the background silhouettes.
    for(let j=0;j<figures[p];j++) {
      const u=x+.7+(width-1.441)*j/(figures[p]-1);
      const h=1.44+.936*rand(), start=.872+rand()*.31+(j%3===1?.437:0), s=rand()>.78?-1:1;
      const d=.16+.043*rand();
      const at=(a:number,y:number):[number,number]=>[u+s*a*h,start+y*h];
      const poly=(pts:Plan,t:number,m=raised)=>cut(pts.map(([x,y])=>at(x,y)),t,m,d-.113);
      const stride=.099+rand()*.128;
      for(const side of [-1,1]){
        const ankle=stride*side;
        poly([[side*.078,.519],[ankle+.039,.247],[ankle+.051,.076],[ankle+.139,.033],
          [ankle+.115,.01],[ankle-.057,.01],[ankle-.058,.251],[-.055,.465]],d+.014*side,side<0?field:raised);
      }
      poly([[-.096,.82],[.092,.821],[.157,.634],[.088,.578],[.165,.381],[-.151,.415],[-.101,.61],[-.171,.715]],d+.018);
      poly([[-.062,.952],[-.015,.992],[.066,.978],[.09,.931],[.115,.898],
        [.083,.883],[.078,.842],[.032,.833],[.021,.776],[-.05,.798],[-.079,.899]],d+.032);
      if(j%3!==1)poly([[-.109,.968],[.087,1.01],[.145,.963],[.014,.94],[-.111,.895]],d+.048,field);
      if (j%3===1) poly([[-.107,.974],[-.071,1.021],[.045,1.013],[.083,.966],[-.014,.943],[-.079,.868]],d+.039,field);
      poly([[.004,.934],[.071,.932],[.059,.915],[.026,.91]],d+.045,field);
      const y=.606+rand()*.549;
      poly([[.062,.718],[.217,.779],[.27,y],[.316,y-.012],[.287,.72],[.112,.64]],d+.037);
      if((p+j)%3===0){
        poly([[-.114,.76],[-.237,.845],[-.298,1.059],[-.337,1.052],[-.32,.808],[-.121,.683]],d+.051,field);
      } else {
        poly([[-.129,.778],[-.226,.61],[-.149,.497],[.021,.564],[.006,.604],[-.133,.574],[-.081,.717]],d+.051,field);
      }
      poly([[.061,.809],[.024,.756],[.071,.621],[.098,.664]],d+.033,field);
      poly([[-.089,.581],[.091,.559],[.11,.507],[-.112,.524]],d+.044,field);
      if(j%4===2)poly([[-.179,.179],[-.203,.185],[.243,1.216],[.278,1.214]],d+.056);
    }
    if (p<6) {
      line(x+width-.115,.816,.057,3.411,.017,.043,dark);
      slab(x+width-.061,.837,.067,3.384,.088);
    }
  }
}
