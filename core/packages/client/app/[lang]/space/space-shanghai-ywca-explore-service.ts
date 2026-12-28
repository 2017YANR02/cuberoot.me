import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { both, east, type Bakery } from './space-shanghai-ywca-explore-kit';
import { clampLamp, plant } from './space-shanghai-ywca-explore-tables';

function bottle(k: Bakery, at: Vec3, n: number) {
  const {m,put,shaft}=k;
  const [x,y,v]=at;
  const height=.268+.024*(n%3);
  const ring=[[.039,0],[.039,.168],[.033,.196],[.017,.214],[.014,height]];
  put(new THREE.LatheGeometry(ring.map(([r,h])=>new THREE.Vector2(r,h)),7),n%3===0?m.walnut:m.malachite,at);
  put(new THREE.CylinderGeometry(.04,.04,.087,7,1,true),n%2?m.linen:m.ochre,[x,y+.108,v]);
  shaft(m.black,[x,y+height,v],.016,.036,.017,7);
}

function retail(k: Bakery,x:number,v:number,turn:number,w:number,stock:number) {
  const {m,box,shaft,frame}=k, f=frame(x,v,turn);
  for (const s of both) {
    for (const t of both) {
      box(m.steel,f(s*(w*.5-.035),1.124,t*.197),[.031,2.171,.039],turn);
      shaft(m.black,f(s*(w*.5-.035),.047,t*.197),.04,.093,.04,7);
    }
    for (const h of [.136,.427,.723,1.187,1.601,2.09]) {
      box(m.steel,f(s*(w*.5-.037),h),[.036,.047,.413],turn);
    }
  }
  for (const [j,h] of [.135,.428,.723,1.187,1.601,2.091].entries()) {
    box(j%2?m.ply:m.steel,f(0,h),[w-.101,.032,.377],turn);
    box(m.steel,f(0,h-.019,-.18),[w-.103,.044,.023],turn);
    if (j===0||j===1) {
      for (let i=0;i<3;i++) {
        const u=(i-1)*w*.29;
        box(j?m.walnut:m.ply,f(u,h+.121),[w*.257,.199,.312],turn);
        box(m.night,f(u,h+.177,-.158),[.143,.036,.012],turn);
      }
    } else if ((j===3||j===4)&&stock!==0) {
      const count=j===3?7:5;
      for (let i=0;i<count;i++) bottle(k,f(-.343*w+i*.114,h+.022,-.081),i+stock+j);
      for (const s of both) {
        const u=.276*w+s*.103;
        box(m.linen,f(u,h+.144),[.182,.247,.126],turn);
        box(m.ox,f(u,h+.193,-.071),[.121,.064,.021],turn);
        box(m.ochre,f(u,h+.265),[.177,.024,.054],turn);
      }
    } else if (j!==5) {
      for (const s of both) {
        const u=.287*w*s;
        shaft(m.enamel,f(u,h+.117),.136,.196,.111,10);
        for (let i=0;i<4;i++) {
          k.put(new THREE.CylinderGeometry(.139,.136,.017,10,1,true),m.steel,f(u,h+.086+.037*i));
        }
      }
    }
  }
  if (stock) plant(k,f(-.166*w,2.112),.899,stock);
  if (stock!==2) clampLamp(k,f(w*.5-.041,2.123,-.204),turn);
}

function waitStation(k:Bakery) {
  const { m, box, shaft, put, disk }=k;
  const x=11.36, v=11.765;
  for (const s of both) for(const t of both) {
    box(m.steel,[x+s*1.594,.152,v+t*.299],[.049,.292,.042]);
    put(new THREE.CylinderGeometry(.062,.062,.044,9).rotateZ(east),m.black,[x+s*1.594,.061,v+t*.299]);
  }
  box(m.steel,[x,.537,v],[3.312,.679,.679]);
  box(m.ply,[x,.916,v],[3.412,.103,.728]);
  for(let i=-2;i<=2;i++) for(let j=0;j<3;j++) {
    box(m.silver,[x+i*.655,.316+j*.221,v-.347],[.633,.205,.042]);
    box(m.steel,[x+i*.655,.353+j*.221,v-.395],[.267,.035,.068]);
  }
  const q=x-.487;
  box(m.night,[q,1.008,v],[.982,.087,.487]);
  box(m.steel,[q,1.179,v+.154],[.977,.374,.229]);
  box(m.steel,[q,1.362,v],[1.002,.166,.453]);
  box(m.black,[q,1.367,v-.228],[.943,.105,.029]);
  for (const s of both) {
    shaft(m.steel,[q+s*.209,1.258,v-.112],.066,.117);
    shaft(m.enamel,[q+s*.209,1.107,v-.112],.068,.128,.044,10);
    for(let i=0;i<3;i++) {
      const a=q+s*(.098+i*.093);
      put(new THREE.CylinderGeometry(.018,.018,.024,8).rotateX(east),i===1?m.bulb:m.steel,[a,1.366,v-.253]);
      shaft(m.enamel,[a,1.493,v],.039,.091,.033,8);
    }
  }
  for (const dx of [.393,.734,1.122]) {
    shaft(m.night,[x+dx,1.199,v],.105,.467,.099,10);
    shaft(m.steel,[x+dx,1.433,v],.123,.033,.114,10);
    shaft(m.silver,[x+dx,1.514,v],.089,.151,.069,9);
    disk(m.enamel,[x+dx,1.589,v],.079,9);
  }
  plant(k,[x-1.319,.969,v],.66,.39);
}

function kitchen(k: Bakery) {
  const {m,box,shaft,rod,put}=k;
  // Only the part of the working kitchen seen through the glazing.
  // The customer route ends on the public side of the pastry case.
  for (const y of [.327,1.056,2.492]) box(m.steel,[-7.886,y,7.447],[.097,.098,6.204]);
  for (const v of [5.203,6.698]) {
    box(m.black,[-7.344,.953,v],[.919,1.904,1.331]);
    box(m.steel,[-7.331,1.946,v],[.966,.128,1.355]);
    for (const h of [.412,.916,1.42]) {
      box(m.steel,[-6.849,h,v],[.079,.461,1.248]);
      box(m.black,[-6.807,h,v-.112],[.036,.252,.924]);
      box(m.silver,[-6.786,h,v-.11],[.016,.179,.852]);
      box(m.steel,[-6.732,h+.151,v-.108],[.126,.052,.721]);
      for (const s of both) {
        put(new THREE.CylinderGeometry(.038,.038,.062,9).rotateZ(east),m.black,[-6.769,h+s*.073,v+.483]);
      }
      box(m.bulb,[-6.761,h+.153,v+.492],[.021,.031,.075]);
    }
  }
  box(m.steel,[-7.125,2.861,5.951],[1.419,.363,3.356]);
  box(m.night,[-7.125,2.674,5.951],[1.309,.031,3.131]);
  box(m.steel,[-7.121,3.231,5.959],[.875,.404,1.389]);
  for (let i=-6;i<=6;i++) box(m.slate,[-7.15,2.651,5.95+i*.221],[1.136,.029,.103]);
  for (const v of [8.381,9.677]) {
    for (const s of both) for (const t of both) {
      box(m.steel,[-7.215+s*.379,1.036,v+t*.432],[.046,2.04,.048]);
    }
    for (let i=0;i<7;i++) {
      const h=.218+i*.274;
      box(m.steel,[-7.215,h,v],[.768,.035,.846]);
      box(m.night,[-6.836,h+.028,v],[.031,.036,.842]);
      if(i%2===0) continue;
      for (const s of both) {
        put(new THREE.SphereGeometry(1,8,4).scale(.217,.087,.118),m.crust,[-7.043,h+.088,v+s*.22]);
      }
    }
  }
  for (const s of both) for (const t of both) {
    box(m.steel,[-5.342+.315*s,.443,7.453+1.727*t],[.058,.883,.053]);
  }
  box(m.steel,[-5.342,.243,7.453],[.715,.041,3.58]);
  box(m.enamel,[-5.342,.906,7.453],[.832,.065,3.748]);
  box(m.ply,[-5.342,.959,6.983],[.613,.048,1.442]);
  for(let i=0;i<5;i++) {
    put(new THREE.SphereGeometry(1,8,4).scale(.118,.066,.082),m.crumb,[-5.362+.106*(i%2),1.038,6.432+i*.213]);
  }
  rod(m.ply,[-5.661,1.023,7.532],[-5.034,1.023,7.543],.076,true);
  box(m.walnut,[-5.34,1.017,8.482],[.477,.148,.556]);
  box(m.enamel,[-5.527,1.294,8.482],[.161,.667,.395]);
  box(m.enamel,[-5.331,1.641,8.482],[.556,.188,.419]);
  shaft(m.black,[-5.183,1.516,8.482],.044,.104);
  shaft(m.steel,[-5.183,1.203,8.482],.185,.246,.121,13);
  for (const s of both) rod(m.steel,[-5.183,1.493,8.482],[-5.183+.091*s,1.298,8.482],.011);
  for (const v of [5.824,8.948]) {
    box(m.steel,[-5.937,3.337,v],[2.458,.12,.187]);
    box(m.bulb,[-5.937,3.273,v],[2.344,.026,.135]);
  }
}

export function service(k: Bakery) {
  retail(k,-3.699,3.568,east,2.169,0);
  retail(k,-3.662,12.206,east,2.651,1);
  retail(k,4.568,7.61,east,2.247,2);
  retail(k,7.224,11.971,0,2.927,3);
  waitStation(k);
  kitchen(k);
}
