import { localFace } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Members } from './space-shanghai-tower-members';
import { both, pi, type Westin } from './space-shanghai-bund-westin-kit';
import { palm } from './space-shanghai-bund-westin-garden';

function bush(k:Westin) {
  const {m,box}=k;
  // The Burning Bush. A spread of individually bent, flame-coloured
  // glass canes rises from a single root in the shallow pebble basin.
  const x=4.283;
  box(m.bronze,x,.157,0,4.46,.26,5.512);
  box(m.black,x,.376,0,4.103,.329,5.118);
  box(m.gold,x,.569,0,4.629,.128,5.739);
  box(m.water,x,.619,0,4.581,.076,5.687);
  for(const s of both) {
    box(m.black,x+2.303*s,.608,0,.065,.17,5.778);
    box(m.black,x,.61,2.86*s,4.59,.172,.06);
    box(m.lamp,x+s*2.05,.421,0,.047,.064,4.628);
  }
  for(let i=0;i<68;i++) {
    const a=i*2.39996,h=2.34+1.38*Math.sin(a*1.78)**2;
    const r=.21+1.159*(1-Math.pow((h-2.34)/1.38,.652));
    const stalk=i%7<4?m.flame:i%7===4?m.lamp:m.orange;
    const path:Vec3[]=Array.from({length:8},(_,j)=>{
      const t=j/7, length=.1+r*Math.sin(t*pi*.572)+.101*Math.sin(t*9.54+i*.411);
      const bend=a+.152*Math.cos(t*9.516+i*2.62);
      return [x+length*Math.cos(bend),.65+h*t,1.11*length*Math.sin(bend)];
    });
    if (i<43) {
      for (let j=0;j<7;j++) stalk.strut(path[j],path[j+1],.136-.013*j,3);
    } else {
      const edge=(j:number):Vec3=>[path[j][0]+(.096-.013*j)*Math.sin(a),
        path[j][1],path[j][2]-(.096-.013*j)*Math.cos(a)];
      for (let j=0;j<7;j++) m.orange.quad(path[j],path[j+1],edge(j+1),edge(j));
    }
  }
  for (let i=0;i<69;i++) {
    const a=i*2.39996,r=.416+1.53*(i/69)**.63;
    k.disc(i%2?m.cloth:m.ivory,x+r*Math.cos(a),.65,r*1.14*Math.sin(a),.136,6,.068);
  }
}

// Rolled tub backs and the small reading tables in the lounge. The inner
// and outer leather panels share the same rim profile but have real depth.
function armchair(k:Westin, x:number,z:number,a:number,t:Members,high:boolean) {
  const {box,m}=k;
  box(m.bronze,x,.163,z,.532,.259,.512,a);
  box(t,x,.367,z,.757,.223,.73,a);
  const edge=(i:number,inner:boolean,top:boolean):Vec3=>{
    const q=(i/7-.5)*pi*1.127, angle=a+q;
    const r=(inner?.346:.44)+(top?.056:0);
    const lift=.64+(high?.618:.311)*Math.max(0,Math.cos(q))**2;
    return [x+r*Math.sin(angle),top?lift:.214,z-r*Math.cos(angle)];
  };
  for(let i=0;i<7;i++) {
    const p=edge(i,false,false),q=edge(i+1,false,false);
    const r=edge(i,false,true),s=edge(i+1,false,true);
    const u=edge(i,true,true),v=edge(i+1,true,true);
    t.quad(p,r,s,q);
    t.quad(edge(i,true,false),edge(i+1,true,false),v,u);
    t.quad(r,u,v,s);
    if(i===0) t.quad(p,edge(i,true,false),u,r);
    if(i===6) t.quad(q,s,v,edge(i+1,true,false));
  }
}

function lounge(k:Westin) {
  const { m,box,drum }=k;
  for(const d of both) {
    for (const x of [-.75,2.72,6.02,9.54]) palm(k,x,d*8.39,10.86+.67*Math.sin(x),1.923,.026);
    for (const x of [.068,8.418]) palm(k,x,d*2.526,10.312+.504*Math.cos(x),1.866,.026);
    palm(k,4.297,d*11.182,9.99,1.727,.026);
    for (const [x,v] of [[-.25,.09],[8.937,.11],[.51,5.983],[4.487,5.993],[8.41,5.834],[.231,10.293],[8.435,10.423]]) {
      if (v<1 && d<0) continue;
      const z=v*d;
      drum(m.bronze,x,.29,z,.087,.53,.216,6,true);
      drum(m.gold,x,.578,z,.508,.071,.472,9);
      drum(m.black,x,.629,z,.463,.047,.458,9);
      drum(m.white,x+.159,.733,z+.08,.042,.162,.062,6);
      for (const s of both) {
        const a=.342*Math.sin(x+v)+pi*(s<0?1:0)+pi*.5;
        armchair(k,x+.986*Math.sin(a),z-.986*Math.cos(a),a,
          s>0?m.velvet:v>9?m.blue:m.cloth,s===1);
      }
    }
  }
  // A clear central path through the eastern dining room to the office.
  for (const s of both) {
    for (const z of [5.44,9.32,13.2]) {
      for(const x of [16.684,21.395]) {
        box(m.walnut,x,.331,z*s,.548,.637,.648);
        box(m.ivory,x,.729,z*s,1.424,.103,1.232);
        for (const d of both) {
          const v=x+d*1.079;
          box(m.bronze,v,.24,z*s,.365,.454,.459);
          box(m.blue,v,.434,z*s,.578,.144,.568);
          box(m.blue,v+.248*d,.694,z*s,.114,.654,.578);
          k.disc(m.linen,x+.418*d,.799,z*s,.153,9,-.013);
        }
      }
    }
    box(m.walnut,24.42,.612,s*11.18,1.134,1.188,14.637);
    box(m.black,24.34,1.226,s*11.18,1.416,.082,14.665);
    box(m.ash,26.01,2.29,s*11.14,.212,4.562,14.683);
    for(let i=0;i<5;i++) {
      const z=s*(5.57+2.731*i);
      box(m.gold,25.791,2.354,z,.24,4.499,.156);
      box(m.lamp,25.809,2.13,z-1.142*s,.091,.098,1.936);
      box(m.lamp,25.799,3.471,z-1.145*s,.114,.092,2.048);
    }
  }
}

function lanterns(k:Westin,z:number) {
  const {m,drum}=k;
  drum(m.ivory,-14.75,6.419,z,1.864,.097,1.891,24);
  drum(m.lamp,-14.75,6.357,z,1.766,.051,1.787,24);
  drum(m.ivory,-14.75,6.297,z,1.694,.092,1.626,24);
  for(let i=0;i<3;i++) {
    const a=i*2*pi/3;
    const x=-14.75+.74*Math.cos(a), v=z+.74*Math.sin(a);
    m.bronze.strut([x,5.98,v],[x,6.28,v],.039);
    // A three-sided shade, twisted by a third of a turn from end to end.
    const point=(j:number,s:number):Vec3=>{
      const angle=a+j*.703+s*2*pi/3, r=j===0||j===7?.317:.519;
      return [x+r*Math.cos(angle),5.989-j*.393,v+r*Math.sin(angle)];
    };
    for(let j=0;j<7;j++) for(let side=0;side<3;side++) {
      const p=point(j,side),q=point(j,side+1);
      m.lilac.quad(p,q,point(j+1,side+1),point(j+1,side));
      m.gold.quad(p,q,[q[0],q[1]+.027,q[2]],[p[0],p[1]+.027,p[2]]);
    }
  }
}

function flower(k:Westin,material:Members,base:Vec3,top:Vec3,angle:number) {
  const [x,y,z]=top;
  k.m.leaf.strut(base,[x,y-.056,z],.019,3);
  const tip=(n:number,w:number,h:number):Vec3=>{
    const a=angle+n*2*pi/5;
    return [x+w*Math.cos(a),y+h,z+w*Math.sin(a)];
  };
  for(let i=0;i<5;i++) {
    const p=tip(i,.092,.026),q=tip(i+.5,.138,.087),r=tip(i+1,.092,.026);
    material.triangle([x,y-.083,z],p,q);
    material.triangle([x,y-.083,z],q,r);
    material.triangle([x,y+.073,z],r,p);
  }
}

function welcome(k:Westin) {
  const {m,box,drum,oval}=k;
  const x=-14.657;
  box(m.cloth,x,.012,0,4.29,.027,5.434);
  for (const d of both) {
    box(m.walnut,x,.028,d*2.495,3.921,.013,.047);
    box(m.walnut,x+d*1.947,.028,0,.047,.012,4.955);
    box(m.trim,-10.489,.257,d*3.873,.842,.516,2.079);
    box(m.black,-10.489,.521,d*3.873,.778,.065,1.994);
    for(const v of [3.234,3.818,4.419]) palm(k,-10.49,d*v,.785,.804,.544);
    for(const z of [6.416,10.661]) {
      for(const u of [-16.74,-12.853]) palm(k,u,z*d,5.358,.965);
      lanterns(k,z*d);
    }
    for(const v of [3.344,9.184,14.819]) {
      box(m.lamp,-18.972,6.401,d*v,.284,.107,5.38);
      box(m.bronze,-18.979,6.362,d*v,.326,.119,.082);
    }
  }
  drum(m.black,x,.134,0,.443,.208,.511,16);
  oval(m.gold,x,.732,0,.489,.609,.489,14);
  drum(m.bronze,x,1.24,0,1.236,.154,1.204,24);
  drum(m.black,x,1.328,0,1.214,.04,1.199,24);
  for(let i=0;i<13;i++) {
    const a=i*2.4, r=.933*Math.sqrt(i/13);
    const u=x+r*Math.cos(a),z=r*Math.sin(a),h=.286+.494*Math.cos(r*1.52)**2;
    drum(m.glass,u,1.357+h/2,z,.097,h,.103,8,true);
    for(let j=0;j<4;j++) {
      const v=i+.9+j*2.16, offset=j===3?0:.144;
      const stem:Vec3=[u+.037*Math.cos(v),1.361,z+.037*Math.sin(v)];
      const top:Vec3=[u+offset*Math.cos(v),1.524+h+.064*Math.sin(3*v)-offset*.68,z+offset*Math.sin(v)];
      flower(k,[m.velvet,m.lilac,m.flame,m.ivory][i%4],stem,top,v);
      const tip:Vec3=[u+.165*Math.cos(v),1.386+h,z+.165*Math.sin(v)];
      m.shoot.triangle(stem,tip,[tip[0]+.045*Math.sin(v),tip[1]-.132,tip[2]-.045*Math.cos(v)]);
    }
  }
}

function reception(k:Westin) {
  const { m,box,sign,drum } = k;
  const desk=localFace(-11.582,19.738,pi);
  box(m.marble,-11.582,2.437,20.139,12.793,4.869,.662);
  box(m.gold,-11.582,2.252,19.767,8.036,2.644,.133);
  box(m.ivory,-11.582,2.252,19.634,7.786,2.388,.221);
  // Radiating stone inlay behind the check-in islands.
  for(let i=0;i<17;i++) {
    const x=(i-8)*.462;
    const a=desk(x*.17,1.116,.245);
    m.marble.triangle(a,desk(x+.188,3.41,.243),desk(x-.189,3.41,.243));
    m.cloth.triangle(a,desk(x+.217,3.41,.244),desk(x+.163,3.405,.244));
  }
  sign(m.bronze,desk,'WESTIN',[5.145,2.205,.083],1.765,.363);
  box(m.ash,-11.624,4.561,18.439,12.896,.171,3.064);
  for(let i=0;i<3;i++) {
    const x=-15.141+3.556*i;
    box(m.walnut,x,.482,17.617,3.472,.924,1.062);
    box(m.black,x,.996,17.577,3.53,.184,1.211);
    box(m.gold,x,.884,17.052,3.354,.044,.079);
    box(m.bronze,x,1.287,17.754,.559,.375,.073);
    box(m.steel,x,1.132,17.773,.142,.126,.212);
    box(m.lamp,x,3.857,19.534,2.996,.114,.243);
    box(m.white,x,4.467,17.634,.424,.045,.193);
    drum(m.bronze,x-.923,1.331,17.471,.098,.482,.152,7);
    for (let j=-1;j<=1;j++) flower(k,j?m.lilac:m.velvet,
      [x-.923,1.486,17.471],[x-.923+j*.119,1.978-.164*j*j,17.471+.084*j],i+j);
  }
}

export function heavenlies(k: Westin) {
  welcome(k);
  reception(k);
  lounge(k);
  bush(k);
}
