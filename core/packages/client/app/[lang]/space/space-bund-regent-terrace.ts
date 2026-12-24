import type { CityGeometry } from './space-shanghai-geometry';
import { localFace, panel, type Plan } from './space-shanghai-block';
import { boxwood, hedge } from './space-bund-regent-garden';
import { drum, pool, rail, tileField, type Paint } from './space-bund-regent-kit';
import { parasol, table } from './space-bund-regent-seating';

// The two depths of planters and the paired cream chairs leave a clear
// walking line between the dining-room windows and the outer tables.
function upperTerrace(g: CityGeometry,m: Paint) {
  const y=5.1;
  const plate:Plan=[[-15.674,15.836],[15.674,15.836],[15.674,19.94],[15.311,20.303],
    [-15.311,20.303],[-15.674,19.94]];
  g.extrude({points:plate},y-.354,.299,m.soffit);
  g.extrude({points:plate},y-.057,.048,m.piazza);
  tileField(g,localFace(0,0,0),y,m.piazza,plate.slice(0,2),plate.slice(2).reverse(),.17);
  rail(g,plate.slice(1).concat([plate[0]]),y,m,1.086,1.633);
  g.box([30.68,.126,.078],[0,y-.172,20.328],m.brass);
  g.box([30.634,.037,.09],[0,y-.113,20.345],m.warm);
  g.box([30.74,.021,.069],[0,y-.358,20.112],m.light);
  for(let k=0;k<7;k++) {
    const x=5.2*(k-3);
    const inward=x<0?1:-1;
    boxwood(g,localFace(x+.501*inward,19.687,0),.892,y,.959,m,1+k,.937);
    boxwood(g,localFace(x+.501*inward,18.841,0),.876,y,.667,m,2+k,.716);
    boxwood(g,localFace(x+.45*inward,16.911,0),.732,y,.763,m,3+k,.578);
    const f=localFace(x,16.678,0);
    panel(g,f,[.247,.235,1.71],[0,4.662,.817],m.brass);
    g.beam(f(0,4.149,-.152),f(0,4.587,1.298),.109,m.brass);
    if(k===6) continue;
    const brunch=k===0||k===2||k===5;
    // The west table keeps the open view over the rail from the walkway.
    if(k===2||k===5) parasol(g,[x+2.6,19.161],y,m,x<0?1:-1,true);
    table(g,[x+2.6,19.161],y,m,brunch?'brunch':'tea',k%2?1:-1);
    for(const z of [17.26,19.513]) {
      drum(g,[x+2.6,y-.371,z],.099,.037,m.brass,.099,10);
      drum(g,[x+2.6,y-.394,z],.067,.017,m.light,.067,10);
      pool(m,[x+2.6,y-.558,z],.41);
    }
  }
}

function groundTerrace(g:CityGeometry,m:Paint) {
  const deck:Plan=[[-25.24,14.15],[-15.776,14.15],[-15.69,15.823],[15.697,15.823],
    [23.84,15.886],[33.82,16.643],[42.27,17.704],[47.382,16.096],[54.47,15.17],
    [54.47,23.803],[53.012,25.257],[-23.909,25.257],[-25.24,23.931]];
  g.extrude({points:deck},.113,.055,m.piazza);
  const y=.18;
  tileField(g,localFace(0,0,0),y,m.piazza,deck.slice(0,9),deck.slice(9).reverse(),.293);
  for(let k=0;k<=9;k++) {
    const x=-20.678+k*7.829;
    const sign=k%2?1:-1;
    const z=k<6?22.674:22.087;
    if(k%2===0 || k===9) parasol(g,[x,z],y,m,sign);
    table(g,[x,z],y,m,'breakfast',sign);
    boxwood(g,localFace(x-3.664,z,Math.PI/2),2.528,y,.701,m,11+k,.642);
    if(k<6) {
      boxwood(g,localFace(x-2.47,16.96,0),1.776,y,.715,m,3+k,.61);
    }
    if(k%2===1) {
      const f=localFace(x,24.635,0);
      hedge(g,f,4.81,.286,.692,.48,m,k+6);
      panel(g,f,[4.913,.147,.614],[0,.226,0],m.frame);
    }
  }
  for(let j=0;j<=10;j++) {
    const x=-24.417+j*7.684;
    drum(g,[x,.36,24.622],.076,.432,m.frame,.076,8);
    drum(g,[x,.609,24.622],.081,.127,m.light,.081,8);
    drum(g,[x,.683,24.622],.101,.04,m.brass,.101,8);
    pool(m,[x,.681,24.622],.221,1.466);
  }
}

export function terraces(g:CityGeometry,m:Paint) {
  upperTerrace(g,m);
  groundTerrace(g,m);
}
