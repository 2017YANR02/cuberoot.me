import * as THREE from 'three';
import { onFace, wordmark, type Plan } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { court as f, half, pair, range, rect, type Kit, type Mat } from './space-bund-rock-museum-kit';

const axes = [-5.082,-3.331,-1.611,0,1.611,3.331,5.082];
const lights = [[.442,4.022],[4.339,9.494],[9.822,13.787],[14.119,18.088],[18.412,21.462]];

function casing(k: Kit, x: number, w: number, lo: number, hi: number, z: number, pane?: Mat) {
  const {box,sheet,m} = k, h=hi-lo;
  for (const s of pair) {
    box(f,x+s*(w/2-.015),(hi+lo)/2,z,.052,h+.013,.098,m.zinc);
    box(f,x,(hi+lo)/2+s*(h/2-.017),z+.003,w-.012,.052,.111,m.zinc);
  }
  if (pane) sheet(f,x,(lo+hi)/2,z-.026,w+.003,h+.007,pane);
}

// The four vertical lightboxes carry changing posters. Keep the museum
// identity and colours, without dating the scene to one particular show.
function displays(k: Kit, x: number, w: number) {
  const {sheet,print,line,m}=k;
  const panel = x<-4 ? m.pink : x<0 ? m.ink : x<4 ? m.amber : m.blue;
  const text = panel===m.pink||panel===m.amber ? m.ink:m.ivory;
  sheet(f,x,2.231,-.186,w-.033,3.534,panel);
  if(x<-4) {
    print(f,'ROCKBUND',x-.056,3.764,-.178,1.04,.124,text);
    print(f,labels.bundRockbundMuseum,x-.097,3.598,-.178,.948,.107,text);
    print(f,'ART',x-.389,3.378,-.178,.371,.128,text);
    print(f,'MUSEUM',x-.151,3.219,-.178,.849,.128,text);
    print(f,'On View',x-.272,.784,-.178,.637,.094,text);
    return;
  }
  print(f,x>4?'UPCOMING':'ON VIEW',x-.156,3.679,-.178,.839,.124,text);
  print(f,'RAM',x+.205,.754,-.178,.682,.219,text);
  if(x>4) {
    // A line drawing of the octagon from the original entrance.
    for(const j of range(6)) {
      const r=.482-j*.055, offset=.205*j;
      line(f,range(8).map(i=>[x+Math.cos(offset+i*Math.PI/4)*r,
        2.117+Math.sin(offset+i*Math.PI/4)*r]),-.174,.017,.003+j*.00042,text);
    }
  } else if (x>0) {
    // Seven tall bays of the contemporary façade.
    for(const j of range(8)) {
      const h=j<3||j>4?1.792:1.117;
      sheet(f,x+(j-3.5)*.139,2.957-h/2,-.174,.014,h,m.ink);
    }
    for(const y of [2.957,2.685,2.381,2.069,1.848,1.166]) sheet(f,x,y,-.169,.985,.013,m.ink);
  } else {
    for(const j of range(17)) {
      const s=j-8;
      sheet(f,x+.117*Math.sin(.48*s),2.161+s*.069,-.17,.617-.0078*s*s,.011+(j%5)*.009,text);
    }
  }
}

function entrance(k: Kit) {
  const {box,print,sheet,cyl,g,m}=k;
  const w=4.531;
  for(const [i,y] of [.069,.204,.339,.474].entries()) {
    const out=.836-i*.275;
    box(f,0,y,(out-.908)/2,w-.031,.133,out+.908,m.trim);
    box(f,0,y+.045,out-.023,w-.061,.027,.069,m.chalk);
  }
  for(const s of pair) box(f,s*2.386,.261,.339,.235,.554,.96,m.trim);
  // The second-floor glazed doors sit above the projecting black lintel.
  casing(k,0,w,4.397,9.235,-.163,m.glass);
  for (const x of [-1.154,0,1.154]) box(f,x,6.801,-.14,.072,4.846,.145,m.zinc);
  for (const s of pair) {
    box(f,s*1.14,4.512,-.138,.053,.214,.099,m.black);
    box(f,s*1.721,4.467,-.16,1.069,.062,.138,m.zinc);
  }
  box(f,0,3.665,-.298,w,.961,.859,m.ink);
  box(f,0,4.208,.137,4.696,.294,1.461,m.black);
  box(f,0,4.064,.471,4.786,.046,.893,m.zinc);
  box(f,0,4.368,.461,4.768,.062,.91,m.zinc);
  box(f,0,3.232,-.092,w-.016,.118,.644,m.black);
  wordmark(g,f,k.font,labels.bundRockbundMuseum,[0,4.212,.871],2.111,.184,m.ivory,{depth:.021,weight:0,spacing:.297});
  wordmark(g,f,k.font,'ROCKBUND ART MUSEUM',[0,3.654,.134],2.544,.127,m.ivory,{depth:.016,weight:0,spacing:.1});
  box(f,-2.504,2.145,.021,.353,.616,.06,m.brass);
  print(f,'RAM',-2.504,2.315,.056,.233,.079,m.ink);
  print(f,'20',-2.504,2.18,.056,.124,.083,m.ink);
  print(f,labels.bundHuqiu,-2.504,2.022,.056,.22,.054,m.ink);
  for(const sign of pair) {
    box(f,sign*2.204,1.836,-.316,.103,2.622,.805,m.zinc);
    box(f,sign*1.051,1.842,-.434,.061,2.628,.118,m.black);
    box(f,sign*.035,1.843,-.437,.058,2.627,.131,m.black);
    for(const y of [.618,3.104]) box(f,sign*1.114,y,-.439,2.158,.091,.115,m.black);
    for(const x of [.532,1.603]) sheet(f,x*sign,1.866,-.454,1.068,2.527,m.glass);
    cyl(f(.147*sign,1.737,-.288),.017,.746,m.brass);
    for(const y of [1.392,2.082]) box(f,.147*sign,y,-.356,.024,.027,.159,m.brass);
    sheet(f,1.567*sign,1.769,-.445,.229,.019,m.ivory);
  }
  for(const s of pair) {
    box(f,s*1.54,4.032,.639,.586,.026,.088,m.black);
    box(f,s*1.54,4.019,.639,.467,.016,.051,m.light);
  }
  box(f,0,.557,-.311,w,.032,.457,m.zinc);
  box(f,0,3.183,-2.617,w,.127,4.294,m.plaster);
  g.add(new THREE.TorusGeometry(.723,.043,7,42).rotateX(Math.PI/2),m.light,f(0,3.074,-2.373));
  for(const s of pair) box(f,2.223*s,1.895,-2.635,.152,2.756,4.311,m.plaster);
  box(f,2.315,3.596,.064,.118,.124,.207,m.chalk);
  g.add(new THREE.SphereGeometry(.043,8,4),m.ink,f(2.315,3.542,.135));
}

function roofTerrace(k: Kit) {
  const {cut,box,sheet,m}=k;
  const back=-5.314;
  const doorways = [-1.638,0,1.638];
  cut(f,rect(-2.615,21.943,2.615,25.607),back-.287,.343,m.lime,
    doorways.map(x=>rect(x-.641,21.984,x+.641,24.697)));
  for(const s of pair) {
    box(f,s*(half+2.599)/2,23.743,back-.154,half-2.599,3.707,.308,m.lime);
    box(f,s*4.34,23.674,back-.347,3.333,3.344,.086,m.plaster);
  }
  box(f,0,25.621,back-.101,2*half+.066,.077,.416,m.trim);
  for(const x of doorways) {
    // The open middle pair in the 2025 library fit-out swings onto the terrace.
    casing(k,x,1.282,21.984,24.697,back-.126,x===0?undefined:m.glass);
    box(f,x,22.082,back+.047,1.278,.049,.246,m.basin);
    if(x!==0) {
      box(f,x,23.304,back-.095,.065,2.706,.083,m.black);
      for(const s of pair) box(f,x+s*.069,23.139,back-.021,.019,.392,.087,m.zinc);
    }
  }
  // Clear guard panels run just behind the stone upstand. Keep the slab
  // between them clear so the courtyard is visible from the reading area.
  box(f,0,21.993,-2.667,12.056,.146,5.276,m.slab);
  box(f,0,22.676,-.154,12.449,.084,.348,m.trim);
  for (const i of range(11)) {
    const x=(i-5)*1.047;
    sheet(f,x,22.789,-.393,1.034,.985,m.glass);
    box(f,x,22.319,-.387,1.036,.081,.093,m.zinc);
    if (i<10) {
      box(f,x+.521,22.805,-.387,.021,.969,.042,m.zinc);
      box(f,x+.521,22.467,-.349,.067,.112,.114,m.zinc);
    }
  }
  box(f,0,23.289,-.39,11.577,.053,.069,m.zinc);
  for (const sign of pair) {
    const x=5.765*sign;
    box(f,x,23.287,-2.844,.069,.053,4.923,m.zinc);
    box(f,x,22.309,-2.844,.089,.071,4.923,m.zinc);
    for (const j of range(5)) {
      const z=-.866-.984*j;
      k.g.add(new THREE.PlaneGeometry(.973,.967).rotateY(Math.PI/2),m.glass,f(x,22.795,z));
      box(f,x,22.795,z+.488,.044,.978,.024,m.zinc);
      box(f,x+sign*.041,22.473,z,.139,.118,.129,m.zinc);
    }
    const seams=[.029,1.81,3.692,5.305];
    for(const j of range(3)) {
      const u=sign*5.511, z=-.869-1.882*j;
      box(f,u,22.135,z,.238,.128,.173,m.zinc);
      box(f,u-.03*sign,22.194,z,.149,.023,.108,m.light);
      // Give each floor lamp a low pool of light on its own run of
      // paving. The surface replaces the top of the slab below.
      const panel=new THREE.PlaneGeometry(6.028,seams[j+1]-seams[j])
        .translate(sign*3.014,(seams[j]+seams[j+1])/2,0);
      const {position:p,uv}=panel.attributes;
      for(const i of range(p.count)) uv.setXY(i,256+2.84*(p.getY(i)+z),254.11+2.38*(p.getX(i)-u)*sign);
      onFace(k.g,(a,b)=>f(a,22.0795,-b),panel,m.slab);
    }
    // Recessed strip and linear drain, set back from the door thresholds.
    box(f,x,22.237,-2.865,.068,.083,4.803,m.zinc);
    box(f,x-sign*.037,22.208,-2.865,.022,.027,4.746,m.light);
    box(f,sign*5.311,22.082,-2.82,.041,.008,4.809,m.zinc);
  }
  for (const j of range(8)) box(f,0,22.081,-.738-.577*j,11.474,.004,.012,m.lime);
  for (const j of range(9)) box(f,(j-4)*1.138,22.08,-2.804,.011,.003,4.812,m.lime);
  box(f,0,22.083,-4.919,10.611,.009,.052,m.zinc);
}

export function courtElevation(k: Kit) {
  const {cut,m}=k;
  const voids:Plan[] = [rect(-2.265,.416,2.265,9.237)];
  for(const [j,[lo,hi]] of lights.entries()) for(const [i,x] of axes.entries()) {
    const core=i>1 && i<5;
    if (j<2 && core) continue;
    const w=core?1.217:1.334;
    voids.push(rect(x-w/2,lo,x+w/2,hi));
    const pane=core ? m.glass : (i===1&&j===3 || i===6&&j===1)?m.warm : (i+j)%3===1?m.smoke:m.sky;
    casing(k,x,w,lo,hi,-.177,j===0?undefined:pane);
    if (j===0) displays(k,x,w);
  }
  cut(f,rect(-half,-.104,half,22.666),-.332,.332,m.lime,voids);
  entrance(k);
  roofTerrace(k);
}
