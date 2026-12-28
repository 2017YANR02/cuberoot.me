import * as THREE from 'three';
import { localFace, panel, ribbon, wordmark, type Face, type Point } from './space-shanghai-block';
import { apron } from './space-shanghai-plaza';
import { member } from './space-shanghai-walkway';
import { glazing, GROUND, print, profile, type Museum } from './space-shanghai-power-art-kit';

// The two narrow facets of each standing seam catch grazing light.
export function seam(k:Museum, f:Face, x:number, low:number,high:number) {
  const line=(y:number)=>[f(x-.016,y,.002),f(x,y,.022),f(x+.016,y,.002)];
  ribbon(k.g,line(high),line(low),k.mat.edge);
}

function banners(k:Museum, f:Face) {
  const {g,mat}=k;
  // The eastern cloth is the museum's permanent bilingual identifier.
  // The two temporary exhibition positions carry original geometric prints
  // derived from the spiral ramp and truss, with no artist works or dates.
  const pattern=[36.373,49.073,59.486];
  for (const [i,x] of pattern.entries()) {
    const w=i===2?5.041:9.912;
    panel(g,f,[w,13.557,.061],[x,12.742,.265],[mat.blue,mat.fabric,mat.fabric][i]);
    for (const h of [5.922,19.562]) panel(g,f,[w+.131,.1,.106],[x,h,.263],mat.silver);
    for (const s of [-1,1]) {
      const outer=x+s*(w/2-.114);
      g.beam(f(outer,19.602,.287),f(outer,25.747,.212),.04,mat.silver);
      g.beam(f(outer,5.916,.261),f(x-s*(w/2-.114),25.708,.207),.024,mat.silver);
      g.beam(f(outer,5.928,.254),f(outer,4.316,.137),.046,mat.silver);
      panel(g,f,[.207,.205,.332],[outer,25.59,.093],mat.silver);
    }
  }
  const x=pattern[2]-1.886;
  for(const [i,label] of ['上海','当代艺术','博物馆','Power','Station','of Art'].entries()) {
    const w=i<3?label.length*.783:[2.744,3.116,2.404][i-3];
    print(k,f,label,[x+w/2,12.226-i*.978-(i<3?0:.395),.324],w,.686);
  }
  for (let i=0;i<3;i++) panel(g,f,[1.147,.098,.018],[x+.584,13.294+i*.182,.309],mat.blue);
  panel(g,f,[.097,.683,.016],[x+.581,14.143,.311],mat.blue);
  for (let i=0;i<10;i++) {
    const ring=new THREE.RingGeometry(1.271+i*.279,1.349+i*.279,40,1,.052*i,Math.PI*(1.54+i*.042));
    g.add(ring,i===0 || i%3===0?mat.orange:mat.fabric,f(pattern[0],13.749,.325));
  }
  print(k,f,'PSA',[pattern[0],7.597,.324],6.27,1.314,mat.fabric);
  const at=(u:number,y:number)=>f(pattern[1]+u,y,.313);
  for (let j=0;j<5;j++) {
    const v=7.233+j*2.164;
    g.beam(at(-4.01,v),at(4.01,v),.064,mat.blue);
    for (let i=0;i<4;i++)
      g.beam(at(-4+i*2,v+i%2*2.149),at(-2+i*2,v+(1-i%2)*2.149),.243,j%2?mat.rust:mat.orange);
  }
}

function doors(k:Museum,f:Face,x:number) {
  const { g,mat }=k;
  const top=3.443;
  glazing(k,f,x-3.477,x+3.477,top,4.05,4,1,mat.silver,-.283);
  panel(g,f,[7.063,.167,.315],[x,top,-.244],mat.silver);
  panel(g,f,[3.522,.027,.611],[x,GROUND+.013,-.218],mat.silver);
  for (const s of [-1,1]) {
    const u=x+s*2.609;
    for (const d of [-.402,-.146]) {
      glazing(k,f,u-.844,u+.844,GROUND,top,1,1,mat.silver,d);
      for (const side of [-1,1]) panel(g,f,[.095,3.233,.086],[u+side*.843,1.809,d],mat.silver);
      for (const y of [.358,1.269,3.324])
        panel(g,f,[1.733,y===1.269?.044:.134,.074],[u,y,d],mat.silver);
    }
    for (const y of [.94,1.844]) panel(g,f,[.037,.048,.128],[x+s*1.898,y,-.036],mat.silver);
    panel(g,f,[.043,.943,.051],[x+s*1.898,1.39,.032],mat.silver);
    panel(g,f,[.41,3.846,.636],[x+s*3.613,2.103,-.213],mat.column);
  }
}

function planters(k:Museum) {
  const { g,mat,depth }=k;
  for (const [x,z] of [[-52,54],[-37,54],[3,48],[15,48],[48,48],[58,48],[68,48]]) {
    const tall=x<0||x===3||x===58;
    g.box([2.212,.702,1.896],[x,.553,z],mat.timber);
    g.box([2.057,.053,1.742],[x,.915,z],mat.flue);
    for (const s of [-1,1]) g.box([.069,.65,1.906],[x+s*.969,.553,z],mat.edge);
    for (let j=0;j<6;j++) {
      const a=j*Math.PI/3;
      const geo=new THREE.IcosahedronGeometry(1,0).scale(.599,.489+.131*(j%2),.539);
      g.add(geo,mat.trees,[x+.496*Math.sin(a),1.064,z+.37*Math.cos(a)]);
    }
    if (!tall) continue;
    g.beam([x,.831,z],[x,3.053,z],.188,mat.flue,.188,true);
    for (let j=0;j<7;j++) {
      const a=j*Math.PI*2/7+x, u=x+1.221*Math.sin(a),v=z+1.203*Math.cos(a), h=4.026+.472*(j%3);
      g.beam([x,2.292+.113*j,z],[u,h,v],.078,mat.flue);
      const crown=new THREE.IcosahedronGeometry(1,0).scale(1.075,1.149,1.016).rotateY(a);
      g.add(crown,mat.trees,[u,h,v]);
    }
  }
  for (const x of [-59,-38,-17,4,15,49,59,70]) {
    const z=depth+19.37;
    g.box([.183,.873,.191],[x,.626,z],mat.frame);
    g.box([.172,.077,.198],[x,.931,z-.015],mat.lamp);
  }
}

export function powerArtEntry(k:Museum) {
  const { g, mat, half, depth, pitch, font } = k;
  const f=localFace(0,depth,0);
  apron(g,f,mat.paving,-74.2,74.2,.001,28.554,GROUND-.027,7.61,1.913,4.24);
  for (const s of [-1,1]) {
    const side=localFace(half*s,0,-s*Math.PI/2);
    apron(g,side,mat.paving,-depth,depth,.002,9.498,GROUND-.027,8.52,1.392);
  }
  // The projecting zigzag follows the interior stair in section. Keep
  // the triangular spandrel opaque and the continuous strip above it open.
  const start=-18.561, turn=-2.138, toe=5.996, knee=18.207, head=4.098;
  const sill=(x:number)=>GROUND+Math.max(0,(toe-x)*8.163/(toe-start));
  const lintel=(x:number)=>head+Math.min(1,Math.max(0,(knee-x)/(knee-turn)))*6.933;
  const cut:Point[]=[[-half,0],[toe,0],[toe,GROUND],[start,sill(start)],[start,lintel(start)],
    [turn,lintel(turn)],[knee,head],[half,head],[half,19.829],[-half,19.829]];
  profile(k,cut,depth-.335,depth,mat.screen);
  const points=[start,turn,toe,knee];
  for(let i=1;i<points.length;i++) {
    const a=points[i-1], b=points[i];
    ribbon(g,[f(a,lintel(a),-.155),f(b,lintel(b),-.155)],[f(a,sill(a),-.155),f(b,sill(b),-.155)],mat.clear);
  }
  for(let x=start;x<knee;x+=1.776)
    panel(g,f,[.091,lintel(x)-sill(x),.166],[x,(lintel(x)+sill(x))/2,-.168],mat.frame);
  for(const [a,b] of [[start,turn],[turn,knee],[knee,half]]) {
    const p=f(a,lintel(a)+.198,1.038), q=f(b,lintel(b)+.198,1.038);
    member(g,mat.column,p,q,2.793,.497);
    member(g,mat.lamp,f(a,lintel(a)-.052,2.09),f(b,lintel(b)-.052,2.09),.076,.048);
  }
  const left=3*pitch, right=5*pitch;
  for (const [a,b] of [[knee,left-3.48],[left+3.48,right-3.48],[right+3.48,half]]) {
    glazing(k,f,a,b,GROUND,head,Math.round((b-a)/1.721),1,mat.frame,-.301);
    panel(g,f,[b-a,.123,.171],[(a+b)/2,.274,-.301],mat.frame);
  }
  for (const x of [left,right]) doors(k,f,x);
  panel(g,f,[half-knee,.126,.144],[(half+knee)/2,4.595,2.023],mat.silver);
  for(const [name,x,width] of [['上海当代艺术博物馆',28.714,15.143],['POWER STATION OF ART',47.218,19.888]] as const)
    wordmark(g,f,font,name,[x,5.012,2.074],width,.861,mat.lamp,{depth:.144,weight:0,curveSegments:2,spacing:.28});

  // Narrow operable lights run just under the roof. Make true openings
  // between the zinc piers so the upper hall receives daylight.
  const spacing=pitch/3, count=47, w=1.311;
  let prev=-half;
  for (let i=0;i<=count;i++) {
    const x=(i-24)*spacing;
    const end=i===count?half:x-w/2;
    panel(g,f,[end-prev,2.171,.331],[(prev+end)/2,20.915,-.166],mat.screen);
    if(i<count) {
      glazing(k,f,x-w/2,x+w/2,19.83,22.001,1,i%3===1?2:1,mat.frame,-.184);
      panel(g,f,[1.485,.087,.432],[x,19.828,-.135],mat.frame);
      panel(g,f,[1.384,.061,.406],[x,22.002,-.101],mat.frame);
      prev=x+w/2;
    }
  }
  panel(g,f,[half*2,3.454,.34],[0,23.728,-.17],mat.screen);
  panel(g,f,[half*2,.176,.415],[0,25.518,-.145],mat.silver);
  const strips=356;
  for(let i=1;i<strips;i++) {
    const x=-half+2*half*i/strips;
    if (x>=start && x<toe) seam(k,f,x,GROUND,sill(x));
    seam(k,f,x,x<start?GROUND:lintel(x),19.821);
    seam(k,f,x,22.021,25.431);
  }
  for(const y of [8.227,12.315,16.485,22.524]) {
    const a=y<11?6.448:-half;
    panel(g,f,[half-a,.031,.033],[(a+half)/2,y,.013],mat.edge);
  }
  banners(k,f);
  planters(k);
}
