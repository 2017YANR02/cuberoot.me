import type { Vec3 } from './space-state';
import type { Face } from './space-shanghai-block';
import { deck, rad, radialFront, type Promenade } from './space-shanghai-pearl-walk-kit';
import { stroke } from './space-shanghai-pearl-walk-directions';
import ring from './space-shanghai-ring-plan.json';

const seam = 63.327;

// A shallow, cambered aluminium cover bridges the movement joint at
// each threshold. The widest photographed strip is on the mall approach.
export function jointCovers(site: Promenade) {
  const { skin,shell,silver,steel,dark } = site;
  for (const [id,[a,b]] of ring.thresholds.entries()) {
    const mall = id===4;
    const centre = mall ? 109.94 : (a+b)*.5;
    const span = mall ? 15 : (b-a)*rad*seam-.2;
    const count = Math.ceil(span/.425);
    const at = (x: number,w: number,y: number): Vec3 => {
      const angle = centre*rad+x/seam;
      return [(seam+w)*Math.cos(angle),deck+y,(seam+w)*Math.sin(angle)];
    };
    const profile = [[-.098,.003],[-.081,.019],[.081,.019],[.098,.003]];
    for (let j=0;j<count;j++) {
      const x=span*(j/count-.5), u=span*((j+1)/count-.5);
      for (let k=1;k<profile.length;k++) {
        const [z,y]=profile[k-1], [v,h]=profile[k];
        skin.quad(k===2?shell:steel,at(x,z,y),at(u,z,y),at(u,v,h),at(x,v,h));
      }
    }
    const interval = Math.floor(span/.102), warning = mall||id===8||id===1;
    for (let i=0;i<interval;i++) {
      const s=span*((i+.5)/interval-.5);
      if (warning && Math.abs(s)<.228) continue;
      for (const side of [-1,1]) {
        const v=.039*side, tip=.021*side;
        skin.quad(silver,at(s-.029,v-tip,.0207),at(s+.005*side,v-.009,.0207),
          at(s+.029,v+tip,.0207),at(s-.005*side,v+.009,.0207));
      }
      if (i%7===3) {
        const tip=(j: number)=>at(s+.033+.01*Math.cos(j*Math.PI/3),.01*Math.sin(j*Math.PI/3),.021);
        for (let j=0;j<6;j++) skin.triangle(dark,at(s+.033,0,.022),tip(j),tip(j+1));
      }
    }
    if (warning) wetFloor(site,centre);
  }
}

function wetFloor(site: Promenade, theta: number) {
  const {skin,amber,font} = site;
  const tangent = radialFront(theta,seam,false);
  const f: Face = (u,v,y=0) => tangent(u,deck+y,-v);
  for (const side of [-1,1]) {
    skin.rectangle(amber,f,0,.062*side,.381,.004,.021);
    skin.rectangle(amber,f,.189*side,0,.004,.12,.021);
  }
  skin.print(amber,f,font,'小心',[.036,.027,.021],.092,.042);
  skin.print(amber,f,font,'WET FLOOR',[.036,-.023,.021],.209,.034);
  const line = (a: number,b: number,c: number,d: number) =>
    stroke(site,f,amber,[a-.126,b],[c-.126,d],.0215,.008);
  line(-.023,.017,.003,-.012);
  line(-.031,-.012,-.013,.005);
  line(-.013,.005,.012,.026);
  line(.003,-.012,.031,.007);
  line(.003,-.012,.025,-.033);
  line(-.039,-.039,.039,-.039);
  const p=(i: number)=>f(-.154+.011*Math.cos(i*Math.PI/4),.032+.011*Math.sin(i*Math.PI/4),.0215);
  for (let i=0;i<8;i++) skin.triangle(amber,f(-.154,.032,.0215),p(i),p(i+1));
}
