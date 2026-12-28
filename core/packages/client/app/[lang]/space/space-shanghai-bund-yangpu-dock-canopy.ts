import type { Members } from './space-shanghai-tower-members';
import { first,rod,section,signs,type Yard } from './space-shanghai-bund-yangpu-dock-kit';
import { ridge,spacing,surveyNorth,upperFront,wide } from './space-shanghai-bund-yangpu-dock-station';

const a=first.at;
const nose=35.49;
const hem=wide+.072;

// Each side of the roof is a single pitched plane. Short ribs break at
// the ridge, rather than forming one horizontal slab behind the fascia.
function pitch(mat:Members,x:number,X:number,z:number,Z:number,lift:number,inside=false) {
  const p=a(x,ridge(x)+lift,z),q=a(x,ridge(x)+lift,Z);
  const r=a(X,ridge(X)+lift,Z),s=a(X,ridge(X)+lift,z);
  if(inside)mat.quad(s,r,q,p,X,z,x,Z);
  else mat.quad(p,q,r,s,x,z,X,Z);
}
function hemline(mat:Members,x:number,X:number,z:number,Z:number) {
  mat.quad(a(X,ridge(X)-.213,Z),a(X,ridge(X)+.018,Z),a(x,ridge(x)+.018,Z),a(x,ridge(x)-.213,Z));
  mat.quad(a(x,ridge(x)-.213,z),a(x,ridge(x)+.018,z),a(X,ridge(X)+.018,z),a(X,ridge(X)-.213,z));
}

function folds({m}:Yard) {
  for(const e of signs) {
    const x=Math.min(0,e*hem),X=Math.max(0,e*hem);
    pitch(m.pearl,x,X,surveyNorth,upperFront,0);
    pitch(m.white,x,X,surveyNorth,upperFront,-.197,true);
    hemline(m.pearl,x,X,surveyNorth,nose);
    for(let j=0;j<=147;j++) {
      const z=surveyNorth+j*(upperFront-surveyNorth)/147;
      rod(m.steel,a,[x,ridge(x)+.024,z],[X,ridge(X)+.024,z],.033,.057);
    }
    rod(m.steel,a,[e*hem,ridge(hem)-.086,surveyNorth],[e*hem,ridge(hem)-.086,nose],.123,.244);
    rod(m.white,a,[e*(hem-.051),4.023,surveyNorth],[e*(hem-.051),4.023,nose],.212,.134);
  }
  rod(m.pearl,a,[0,12.816,surveyNorth-.014],[0,12.816,nose+.013],.499,.112);
}

// Arcplus used a graduated perforated return on the open southern end.
// A fine shared mesh controls the subpixel grain. Wide-to-narrow metal
// bands on the same fold give the screen a denser head and an open lip.
function screen({m}:Yard) {
  const segments=48;
  const step=(nose-upperFront)/segments;
  for(const e of signs) {
    const x=Math.min(0,e*hem),X=Math.max(0,e*hem);
    pitch(m.mesh,x,X,upperFront,nose,-.049);
    const height=ridge(hem)-.143;
    const side=e*(hem-.098);
    m.mesh.quad(a(side,4.061,upperFront),a(side,height,upperFront),
      a(side,height,nose),a(side,4.061,nose),upperFront,4.061,nose,height);
    for(let j=0;j<segments;j++) {
      const z=upperFront+j*step;
      const Z=z+step*(.787-.492*j/(segments-1));
      pitch(m.pearl,x,X,z,Z,-.019);
      pitch(m.pearl,x,X,z,Z,-.027,true);
      const out=e*(hem-.039);
      const p=a(out,4.066,z),q=a(out,4.066,Z),r=a(out,height,Z),s=a(out,height,z);
      if(e===1) m.pearl.quad(s,r,q,p);
      else m.pearl.quad(p,q,r,s);
    }
    for(let j=0;j<=8;j++) {
      const z=upperFront+(nose-upperFront)*j/8;
      const col=e*(hem-.093);
      rod(m.pearl,a,[col,4.024,z],[col,height,z],.1,.187);
      rod(m.pearl,a,[col,4.087,z],[e*(hem-.747),4.087,z],.136,.128);
    }
    for(let j=0;j<3;j++) {
      const y=4.383+j*1.998;
      rod(m.pearl,a,[e*(hem-.322),y,upperFront],[e*(hem-.322),y,nose],.152,.13);
    }
  }
  for(let i=-12;i<=12;i++) {
    const x=i*1.231;
    rod(m.pearl,a,[x,ridge(x)-.178,upperFront],[x,ridge(x)-.178,nose],.103,.167);
  }
}

// Two tension rods, intermediate hangers, bolted cleats and inclined
// members leave the valley under the centre completely open to the river.
function porchTruss({m}:Yard,z:number) {
  const tie=8.381;
  for(const e of signs) {
    const rail=e*15.166;
    rod(m.pearl,a,[0,12.375,z],[rail,ridge(rail)-.371,z],.304,.267);
    rod(m.pearl,a,[rail,4.053,z],[rail,ridge(rail)-.389,z],.269,.247);
    rod(m.pearl,a,[rail,7.948,z],[e*12.57,ridge(12.57)-.388,z],.146,.15);
    for(let j=0;j<5;j++) {
      const x=e*j*2.77,X=e*(j+1)*2.77;
      const y=ridge(X)-.39;
      rod(m.pearl,a,[x,tie,z],[X,y,z],j<2?.166:.139);
      rod(m.steel,a,[X,tie,z],[X,y,z],.058);
      section(m.steel,a,X-.207,X+.207,tie-.087,tie+.144,z-.131,z+.131);
      for(const sign of signs) {
        section(m.pearl,a,X+sign*.124-.022,X+sign*.124+.022,tie-.017,tie+.066,z+.126,z+.164);
      }
    }
    rod(m.pearl,a,[e*(hem-.35),4.091,z],[e*14.522,4.091,z],.183);
  }
  section(m.steel,a,-.269,.269,tie-.098,tie+.238,z-.146,z+.146);
  rod(m.pearl,a,[0,tie,z],[0,12.483,z],.096);
  for(const e of signs) {
    const d=z+e*.085;
    rod(m.steel,a,[-15.182,tie,d],[15.182,tie,d],.059);
    for(let i=-3;i<=3;i++) {
      rod(m.pearl,a,[i*2.77+.769,tie,d],[i*2.77+1.106,tie,d],.103);
    }
  }
}

function hallTruss({m}:Yard,z:number) {
  for(const e of signs) {
    const x=e*(wide-.462);
    rod(m.iron,a,[0,12.282,z],[x,ridge(x)-.49,z],.224,.392);
    rod(m.iron,a,[0,9.276,z],[e*11.215,9.276,z],.149,.142);
    rod(m.iron,a,[e*11.215,9.276,z],[x,8.515,z],.139);
    for(let i=0;i<4;i++) {
      const p=e*2.716*i,u=e*2.716*(i+1);
      rod(m.iron,a,[p,9.295,z],[u,ridge(u)-.489,z],.119);
      rod(m.iron,a,[u,9.249,z],[u,ridge(u)-.49,z],.063);
    }
    rod(m.iron,a,[x,7.929,z],[e*12.686,ridge(12.686)-.56,z],.162,.175);
  }
  rod(m.iron,a,[0,9.223,z],[0,12.39,z],.096);
}

export function shelter(k:Yard) {
  folds(k);
  screen(k);
  for(const z of [upperFront+.24,31.648,35.211])porchTruss(k,z);
  for(let i=0;i<=7;i++) hallTruss(k,surveyNorth+.257+i*(spacing-.074));
  // Ridge purlins and longitudinal fire main follow the roof pitch.
  for(const e of signs) {
    for(let j=1;j<=8;j++) {
      const x=e*j*1.726;
      rod(k.m.iron,a,[x,ridge(x)-.293,surveyNorth+.16],[x,ridge(x)-.293,upperFront-.13],.124,.166);
    }
    for(const x of [e*5.24,e*12.795]) {
      rod(k.m.enamelRed,a,[x,ridge(x)-.688,surveyNorth+.233],[x,ridge(x)-.688,upperFront-.087],.071);
    }
  }
}
