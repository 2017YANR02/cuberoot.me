import { offset, type Finish, type P, type V, type YFrame, type YuKit } from './space-shanghai-yu-kit';
import { tree } from './space-shanghai-yu-flora';

const tau=2*Math.PI, water=-.13;

// The flower beds are raised stone basins. Two of the five-lobed beds
// along the east bank hold trained trees instead of aquatic plants.
function basin(k:YuKit,f:YFrame,pine:boolean) {
  const rim=(r:number):P[]=>Array.from({length:40},(_,i)=>{
    const a=tau*i/40,b=r*(.915+.092*Math.cos(5*a)-.019*Math.cos(10*a));
    const [x,,z]=f(b*Math.cos(a),0,b*Math.sin(a));
    return [x,z];
  });
  k.slab('granite',rim(1.55),water-.18,.33);
  k.slab('stone',rim(1.625),water+.143,.169);
  k.slab('marble',rim(1.68),water+.306,.087);
  k.slab(pine?'moss':'pine',rim(1.542),water+.389,.016);
}

function pad(k:YuKit,f:YFrame,r:number,h:number,phase:number,m:Finish) {
  const p=f(0,h,0);
  k.beam('leaf',f(.21*r,0,-.4*r),p,.021);
  // A shallow cup with a lifted seam, folded margin and offset stalk.
  function edge(i:number) {
    const a=.102+i*(tau-.204)/12;
    const l=r*(1+.083*Math.sin(5*a+phase));
    const lift=.18+.09*Math.cos(3*a+phase)+.21*Math.sin(a+phase);
    return f(l*(Math.cos(a)-.18),h+r*lift,l*.84*Math.sin(a));
  }
  for (let i=0;i<12;i++) k.tri(i===3||i===8?'leaf':m,p,edge(i+1),edge(i));
}

function lotus(k:YuKit,f:YFrame,h:number,r:number,stone=false) {
  if (!stone) k.beam('leaf',f(-.043,0,.023),f(0,h,0),.025,5);
  for (let row=0;row<2;row++) {
    const count=stone ? 12 : 8-row*2;
    for (let i=0;i<count;i++) {
      const petal=offset(f,0,h,0,tau*(i+row*.5)/count);
      const p=(x:number,y:number,z:number)=>petal(r*x,r*y,r*z);
      const a=p(.05,0,0),tip=p(1-row*.31,.52+row*.37,0);
      const fold=p(.598-row*.247,.134+row*.206,0);
      const m=stone?'plaster':row?'flower':'pink';
      for (const s of [-1,1]) {
        const rim=p(.58-row*.21,.28+row*.21,(stone ? .18 : .271)*s);
        k.tri(m,fold,rim,tip);
        k.tri(m,fold,a,rim);
      }
    }
  }
  if (!stone) k.post('gold',f(0,h,0),.148*r,.426*r,7,.18*r);
}

// Small koi are kept below the sightline of the balustrade. Their simple
// ribbon tails and two-tone markings break up the still pond without turning
// the garden into an aquarium display.
function koi(k:YuKit,f:YFrame,x:number,z:number,scale:number,yaw:number,body:Finish) {
  const q=offset(f,x,water+.026,z,yaw);
  k.ball(body,q(0,0,0),[.31*scale,.045*scale,.105*scale],8,4);
  k.tri(body,q(.27,0,.07),q(.52,.025,0),q(.27,0,-.07));
  k.tri(body,q(.03,.022,.07),q(-.12,.045,.17),q(-.16,.012,.02));
  k.tri(body,q(.03,.022,-.07),q(-.12,.045,-.17),q(-.16,.012,-.02));
  k.ball('black',q(-.12,.041,.047),[.025,.012,.018],6,3);
  k.ball('black',q(.04,.04,-.05),[.021,.011,.017],6,3);
}

// Marble figure on a two-tier lotus plinth. Horizontal sections move
// with the weight of the pose, broader at the hem than at the shoulders.
function maiden(k:YuKit,f:YFrame) {
  k.post('stone',f(0,-.05,0),.532,.23,16,.577);
  k.post('marble',f(0,.165,0),.581,.257,16,.681);
  lotus(k,f,.183,.74,true);
  k.post('plaster',f(0,.398,0),.678,.195,16,.54);
  const body=offset(f,0,.584,0);
  const profile=[
    [0,.013,.31,.292],[.093,.008,.277,.241],[.343,-.048,.229,.183],
    [.694,-.057,.176,.152],[.863,-.027,.162,.122],[.999,.014,.14,.114],
    [1.18,.027,.19,.153],[1.317,.034,.211,.13],[1.358,.035,.089,.079],
  ];
  let previous:V[]=[];
  for (const [h,x,w,d] of profile) {
    const next=Array.from({length:24},(_,j)=>{
      const a=tau*j/24+h*.394,wave=1+.081*Math.sin(a*8-h*2);
      return body(x+wave*w*Math.sin(a),h,d*wave*Math.cos(a));
    });
    if (previous.length) for (let i=0;i<24;i++) {
      const j=(i+1)%24;
      k.quad('plaster',previous[i],previous[j],next[j],next[i]);
    }
    previous=next;
  }
  const neck=body(.035,1.36,0);
  previous.forEach((p,i)=>k.tri('plaster',neck,p,previous[(i+1)%previous.length]));
  k.post('plaster',body(.033,1.322,0),.071,.119,9);
  k.ball('plaster',body(.024,1.522,.021),[.11,.139,.116],12,7);
  k.ball('marble',body(.039,1.583,-.038),[.127,.125,.126],12,7);
  k.ball('plaster',body(.063,1.714,-.049),[.073,.087,.071],9,6);
  k.ball('plaster',body(.002,1.507,.127),[.017,.029,.02],6,4);
  k.line('marble',[body(-.079,1.309,.061),body(.11,1.076,.105),body(.156,.964,.035)],.046,6);
  for (const s of [-1,1]) {
    const h=s<0 ? .952 : 1.036;
    const elbow=body(s*.232,h,-.006),wrist=body(s*.042,1.08,.206);
    k.beam('plaster',body(s*.144+.018,1.271,0),elbow,.172,8);
    k.ball('plaster',elbow,[.097,.146,.089],8,5);
    k.beam('plaster',elbow,wrist,.119,8);
    k.ball('plaster',wrist,[.046,.062,.05],8,5);
    // Wide folded sleeves and the two falling silk ends.
    const sleeve=[elbow,body(s*.218,h-.241,.052),body(s*.17,h-.328,.159),body(s*.107,1.039,.201)];
    k.line('plaster',sleeve,.108,7);
    k.line('marble',[wrist,body(s*.048,.901,.159),body(s*.133,.577,.163),body(s*.085,.38,.207)],.035,6);
  }
  k.beam('plaster',body(0,1.039,.218),body(-.164,1.344,.259),.026,6);
  lotus(k,offset(body,-.164,1.344,.259),0,.121,true);
}

export function flowerPools(k:YuKit,f:YFrame):void {
  // Relative to the teahouse threshold, read from the July 2025 overhead
  // photo and fitted to the water outline of way 62072388.
  const centres:P[]=[[-21.17,.61],[-16.25,.16],[-15.44,-6.56],[-7.61,-9.15],
    [8.15,-10.15],[11.11,-16.91],[20.35,-3.93],[20.68,3.53]];
  centres.forEach(([x,z],i)=>{
    const pine=i>=6,statue=i===3;
    const base=offset(f,x,0,z,i*.271);
    basin(k,base,pine);
    const bed=offset(base,0,water+.403,0);
    if (pine) {
      tree(k,bed(0,0,0),i===6?1.18:1.55,2.12,'pine',739+i);
      return;
    }
    if (statue) maiden(k,offset(bed,0,0,0,-1.49));
    for (let j=0;j<27;j++) {
      const a=j*2.39996+i,t=Math.sqrt((j+.5)/27),d=t*1.257;
      if (statue && d<.815) continue;
      const p=offset(bed,d*Math.cos(a),0,d*Math.sin(a),a);
      const m=j%7===0?'bamboo':j%4===1?'leaf':'lotus';
      pad(k,p,.295+.102*Math.cos(3*a),.243+.23*(1-t)+.127*Math.sin(2*a),a,m);
      if (j%7===5) lotus(k,p,.487+.149*(1-t)+.068*Math.cos(a),.154);
    }
  });
  // A few fish move through the open water around the lotus islands. Keep
  // them separated from the bridge deck so they remain visible from shore.
  koi(k,f,-13.8,5.6,.92,.2,'amber');
  koi(k,f,-8.7,1.9,.74,2.1,'red');
  koi(k,f,-3.2,7.5,.63,-.8,'gold');
  koi(k,f,5.4,4.8,.88,3.4,'amber');
  koi(k,f,10.9,-2.7,.69,1.2,'red');
  koi(k,f,16.2,1.7,.55,-2.4,'gold');
}
