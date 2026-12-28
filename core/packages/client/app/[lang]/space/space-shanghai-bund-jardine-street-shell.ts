import * as THREE from 'three';
import { localFace, offsetPoint, onFace, type Face } from './space-shanghai-block';
import { at, foot, run, side, type Site } from './space-shanghai-bund-jardine-street-kit';

// A genuine opening with an elliptical head, behind the coursed outer face.
// Finish the curved intrados separately so both the street glazing and the
// passage inside the gallery have real wall thickness.
export function arch(site: Site, f: Face, w: number, lo: number, hi: number,
  spring: number, r: number, rise: number, depth: number, wall: THREE.Material,
  edge: THREE.Material, back?: THREE.Material) {
  const { sheet, strip } = site;
  const curve = (radius: number, h: number, d: number) =>
    run(17).map(i => f(-radius*Math.cos(i*Math.PI/16), spring+h*Math.sin(i*Math.PI/16), d));
  const fill = (d: number, mat: THREE.Material, reverse: boolean) => {
    for (const sign of side) {
      const u=sign*(w/2+r)/2;
      const p: Face = reverse ? (x,y,z=0)=>f(u-x,y,d-z) : at(f,u,d);
      sheet(p,0,(hi+lo)/2,0,w/2-r,hi-lo,mat);
    }
    const top=curve(r,rise,d).map((_,i)=>f(-r*Math.cos(i*Math.PI/16),hi,d));
    const ring=curve(r,rise,d);
    if(reverse) strip(ring,top,mat);
    else strip(top,ring,mat);
  };
  fill(0,wall,false);
  if(back) fill(-depth,back,true);
  for(const s of side) {
    const line=(d: number)=>[f(s*r,lo,d),f(s*r,spring,d)];
    strip(line(s>0?-depth:0),line(s>0?0:-depth),edge);
  }
  strip(curve(r,rise,0),curve(r,rise,-depth),edge);
  const head=(dr: number,d: number)=>curve(r+dr,rise+dr,d);
  strip(head(.146,.023),head(.006,.023),edge);
  strip(head(.146,-.005),head(.146,.023),edge);
  strip(head(.006,.023),head(.006,-.008),edge);
  return curve;
}

function strings(site: Site) {
  const { plan, strip, m } = site;
  const closed = [plan[plan.length-1],...plan,plan[0],plan[1]];
  const ring = (h: number,d: number,from: number,to: number) =>
    run(to-from+1).map(k=>{
      // Avoid extending any trim into the existing junction to the north.
      const i=from+k;
      // Continue both lips part-way to the jamb instead of collapsing the
      // inner and outer corners into coincident vertices on the last face.
      const delta=(i===1 || i===14) ? -.008+.164*d : d;
      const [x,z]=offsetPoint(closed,i+1,delta);
      return [x,h,z] as [number,number,number];
    });
  function band(lo: number,hi: number,d: number,mat: THREE.Material,from=2,to=13) {
    strip(ring(hi,d,from,to),ring(lo,d,from,to),mat);
    strip(ring(hi,-.014,from,to),ring(hi,d,from,to),mat);
    strip(ring(lo,d,from,to),ring(lo,-.019,from,to),mat);
  }
  for(const h of [4.85,9.03,13.11,17.27]) {
    band(h-.134,h+.027,h===4.85?.156:.107,m.trim);
    band(h+.036,h+.122,h===4.85?.194:.146,m.ash);
  }
  band(4.473,4.535,.076,m.trim);
  band(17.424,17.564,.221,m.trim,1,14);
  band(21.14,21.224,.097,m.reveal,1,14);
  band(21.238,21.45,.18,m.trim,1,14);
  band(21.459,21.528,.242,m.ash,1,14);
  band(21.544,21.626,.201,m.roof,1,14);
  band(.293,.628,.081,m.sill,3,12);
  band(.637,.722,.115,m.trim,3,12);
}

// Five floors including a slightly recessed top light. The west bays follow
// the 2016 photograph. Fewer, simpler openings face the service lane, whose
// wall changes direction eight times in the survey.
function upstairs(site: Site, f: Face, w: number, j: number, west: boolean) {
  const {m,box,sheet,strip} = site;
  const levels = [4.923,9.097,13.174,17.398,21.534];
  for (const k of run(4)) {
    const lo=levels[k],hi=levels[k+1],ledge=lo+(west?.373:.641)+(k===3?.122:0);
    const head=hi-(west?.592:.734),height=head-ledge;
    const r=Math.min(w*(west?.325:k===3?.277:.231),west?1.138:.956);
    const color=m.windows[(j*17+k*23)%7<2?2:(j+k)%2];
    const outer=k===3?-.09:0, reveal=outer-(west?.202:.16);
    const wall=k===3?m.bond:m.stock;
    for(const s of side) sheet(f,s*(w/2+r)*.5,(lo+hi)/2,outer,w/2-r,hi-lo,wall);
    sheet(f,0,(ledge+lo)/2,outer,r*2,ledge-lo,wall);
    sheet(f,0,(head+hi)/2,outer,r*2,hi-head,wall);
    const a=(x: number,d: number)=>[f(x,ledge,d),f(x,head,d)];
    for(const s of side)strip(a(s*r,s>0?reveal:outer),a(s*r,s>0?outer:reveal),m.bond);
    const t=(y: number,d: number)=>[f(-r,y,d),f(r,y,d)];
    strip(t(head,outer),t(head,reveal),m.bond);
    strip(t(ledge,reveal),t(ledge,outer),m.sill);
    sheet(f,0,(head+ledge)/2,reveal,r*2,height,color);
    // Transom, sash and flush side jambs. Keep the rear wall out of the
    // glass plane even on the return nearest the historic arcade.
    sheet(f,0,head-.614,reveal+.028,r*2,.092,m.dark);
    sheet(f,0,(head+ledge)/2,reveal+.039,.066,height,m.dark);
    for(const s of side)sheet(f,s*(r-.041),(head+ledge)/2,reveal+.021,.078,height,m.dark);
    box(f,0,ledge-.038,outer-.041,2*r+.19,.112,.321,west?m.ash:m.trim);
    if(west || (j%3===0 && k<3)) {
      box(f,0,head+.07,outer+.027,2*r+.191,.131,.122,m.trim);
      box(f,0,head+.137,outer+.072,.21,.246,.108,m.ash);
    }
    if(west) {
      for(const s of side) box(f,s*r*.533,(head+ledge-.614)/2,reveal+.044,.037,height-.614,.046,m.bronze);
      box(f,0,head-.625,reveal+.046,r*2,.039,.035,m.brass);
      box(f,0,head-.046,reveal+.037,r*2,.086,.042,m.dark);
    }
  }
}

function serviceFront(site: Site,f: Face,w: number,loading: boolean,window: boolean) {
  const {m,box,sheet} = site;
  // The entrance plinth and drainage both follow the sloping line in plan.
  const fill=loading?2.978:2.849;
  const span=loading?w*.718:w*.52, low=loading?.765:1.354, top=loading?3.722:3.497;
  const head=4.923;
  for(const s of side) sheet(f,s*(w+span)/4,head/2,0,(w-span)/2,head,m.stock);
  sheet(f,0,(head+top)/2,0,span,head-top,m.stock);
  sheet(f,0,low/2,0,span,low,m.stock);
  const h=top-low, y=(low+top)/2;
  for(const s of side)box(f,s*(span/2+.008),y,-.131,.031,h+.02,.272,m.bond);
  box(f,0,low-.032,-.087,span+.143,.086,.319,m.trim);
  box(f,0,top+.041,-.098,span+.137,.113,.285,m.bond);
  sheet(f,0,y,-.245,span,h,window?m.windows[0]:m.dark);
  for(const s of side)box(f,s*(span/2-.039),y,-.198,.073,h,.074,m.bronze);
  if(window) {
    box(f,0,y,-.172,.066,h,.064,m.dark);
    for(const u of [low+.326,fill])box(f,0,u,-.177,span-.108,.061,.055,m.dark);
  } else {
    const n=loading?18:10;
    for(const i of run(n)) box(f,0,low+(i+.5)*h/n,-.172,span-.167,.049,.12,m.roof);
    if(loading) {
      box(f,0,3.913,.061,span+.386,.134,.214,m.bronze);
      box(f,0,3.837,.135,span*.719,.025,.048,m.lamp);
    }
  }
}

function westBays(site: Site) {
  const {g,m,box,sheet,strip,face,width}=site;
  const n=3,w=width(2)/n;
  for(const j of run(n)) {
    const f=at(face(2),w*(j-1)), r=1.179, spring=3.311, rise=.963;
    const curve=arch(site,f,w,.036,4.923,spring,r,rise,.337,m.stock,m.bond,m.plaster);
    // Short radial beds on the brick arch should follow its curve, rather
    // than the horizontal mortar pattern of the adjacent flat wall.
    for(const k of run(15)){
      if(k===7)continue;
      const arc=(sign:number)=>[.013,.139].map(offset=>{
        const t=(k+1)*Math.PI/16+sign*.005;
        return f(-(r+offset)*Math.cos(t),spring+(rise+offset)*Math.sin(t),.026);
      });
      strip(arc(-1),arc(1),m.trim);
    }
    const head=curve(r-.039,rise-.04,-.147);
    const shape=new THREE.Shape(run(17).map(i=>new THREE.Vector2(
      -(r-.039)*Math.cos(i*Math.PI/16),spring+(rise-.04)*Math.sin(i*Math.PI/16))));
    onFace(g,f,new THREE.ShapeGeometry(shape).translate(0,0,-.147),m.glass);
    strip(curve(r,rise,-.129),curve(r-.061,rise-.061,-.129),m.dark);
    strip(curve(r-.061,rise-.061,-.182),curve(r,rise,-.182),m.dark);
    strip(head,curve(r-.039,rise-.04,-.187),m.dark);
    box(f,0,spring-.04,-.124,2*r,.103,.177,m.dark);
    const key=new THREE.Shape([[-.101,-.181],[.101,-.181],[.205,.341],[-.205,.341]]
      .map(([x,y])=>new THREE.Vector2(x,y)));
    onFace(g,f,new THREE.ExtrudeGeometry(key,{depth:.19,bevelEnabled:false})
      .translate(0,spring+rise+.187,.009),m.ash);
    for(const s of side){
      const x=s*(w/2+r)/2;
      box(f,x,.325,.042,w/2-r-.005,.317,.097,m.sill);
      box(f,x,.497,.06,w/2-r-.009,.071,.151,m.trim);
      box(f,s*(r-.042),1.786,-.138,.079,3.071,.149,m.dark);
    }
    if(j===0) {
      // Keep the centre clear from the terrace into the former cafe.
      box(f,0,3.363,.362,r*2+.191,.064,1.031,m.bronze);
      for(const s of side) {
        g.beam(f(s*1.158,3.394,.791),f(s*1.218,3.895,.032),.023,m.bronze);
        box(f,s*1.218,3.895,.042,.069,.091,.084,m.brass);
        sheet(f,s*.931,1.773,-.141,.367,2.95,m.glass);
        box(f,s*.748,1.774,-.141,.058,3.025,.119,m.dark);
        box(f,s*.936,.728,-.118,.332,.896,.064,m.boards);
        const door: Face = (u,y,d=0)=>f(s*(.734-.1*(u+.344))+.995*d,y,-.147-.995*(u+.344)-.1*s*d);
        sheet(door,0,1.759,.005,.677,2.952,m.glass);
        box(door,0,.74,.013,.685,.862,.048,m.oak);
        for(const x of [-.324,.324]) box(door,x,1.762,.021,.047,3.037,.052,m.dark);
        for(const h of [.293,1.176,3.234])box(door,0,h,.013,.68,.053,.056,m.dark);
        box(door,.233,1.579,-.076,.032,.615,.039,m.brass);
        for(const h of [1.328,1.831])box(door,.233,h,-.032,.033,.035,.079,m.brass);
      }
      box(f,0,.253,-.033,2*r-.209,.034,.792,m.sill);
    } else {
      const h=3.239;
      sheet(f,0,(h+.391)/2,-.147,2*r-.079,h-.391,m.glass);
      box(f,0,.797,-.18,2*r-.083,.982,.144,m.boards);
      box(f,0,1.311,-.151,2*r-.08,.074,.161,m.dark);
      box(f,0,2.294,-.134,.071,1.963,.081,m.dark);
      box(f,0,.329,.024,2*r+.072,.092,.267,m.sill);
    }
  }
}

function roof(site: Site) {
  const {g,m,box,plan,strip,cyl} = site;
  const extended=[plan[plan.length-1],...plan,plan[0],plan[1]];
  const inset=(d: number)=>plan.map((_,i)=>offsetPoint(extended,i+1,-d));
  g.extrude({points:inset(.448)},9.601,11.684,m.reveal);
  g.extrude({points:inset(.102),holes:[inset(.32)]},21.152,.465,m.roof);
  g.extrude({points:inset(.316)},21.198,.104,m.roof);
  const p=inset(.795);
  for(const i of [3,4,5,6,7,8,9,10,11,14]) g.beam(
    [p[i][0],21.409,p[i][1]],[p[(i+1)%p.length][0],21.409,p[(i+1)%p.length][1]],.125,m.bronze,.101);
  // The low glazed monitors and screened ventilation follow the three
  // junctions to the original bridges. Heights and spacing are estimates.
  for(const x of [19.585,54.84,92.73]) {
    const f=localFace(x,7.2,0);
    box(f,0,21.452,0,10.64,.28,4.16,m.sill);
    for(const s of side) {
      const a=s*1.985;
      strip([f(-s*5.186,21.981,0),f(s*5.186,21.981,0)],
        [f(-s*5.186,21.627,a),f(s*5.186,21.627,a)],m.windows[1]);
      g.beam(f(-5.235,21.66,a),f(5.235,21.66,a),.088,m.dark);
      for(const j of run(10))g.beam(f((j-4.5)*1.142,22.013,0),f((j-4.5)*1.142,21.651,a),.054,m.bronze);
      for(const j of side) {
        const q=j*5.155;
        const triangle=new THREE.Shape([new THREE.Vector2(0,21.62),new THREE.Vector2(a,21.62),new THREE.Vector2(0,21.988)]);
        const end:Face=(u,y,z=0)=>f(q+j*z,y,-j*u);
        onFace(g,end,new THREE.ShapeGeometry(triangle),m.roof);
      }
    }
    box(f,0,22.006,0,10.493,.076,.136,m.bronze);
    const plant=localFace(x+1.26,13.395,0);
    box(plant,0,21.752,0,8.871,.918,2.452,m.reveal);
    for(const s of side) for(const i of run(6))
      box(plant,0,21.438+i*.153,s*1.266,8.97,.071,.087,m.roof);
    for(const j of [-3.16,-1.055,1.055,3.16]) {
      cyl(plant(j,22.233,0),.822,.085,m.dark,16);
      for(const n of run(6)) {
        const theta=n*Math.PI/3;
        const blade=localFace(x+1.26+j+.366*Math.cos(theta),13.395+.366*Math.sin(theta),theta+.194);
        box(blade,0,22.291,0,.573,.042,.205,m.roof);
      }
      cyl(plant(j,22.316,0),.178,.108,m.sill,10);
    }
  }
}

export function shell(site: Site) {
  const {g,m,plan,face,width,box,sheet,cyl}=site;
  g.extrude({points:plan},-.089,foot+.089,m.sill);
  roof(site);
  strings(site);
  westBays(site);
  const count=[0,3,3,6,3,2,2,6,3,3,3,3,1,2,24];
  let bayNo=0;
  for(const i of run(plan.length)) {
    const f=face(i),w=width(i);
    if(i===0) {
      // East threshold of the original west lobby. Leave the ground
      // level fully open to the extension.
      sheet(f,0,12.48,0,w,18.098,m.stock);
      continue;
    }
    if(i===1)sheet(f,0,2.462,0,w,4.922,m.stock);
    if(i===14) {
      // Do not build a second arcade: the existing gallery meets this line.
      sheet(f,0,6.594,0,w,13.175,m.bond);
      for(const j of run(24)) {
        const x=(j-11.5)*w/24;
        for(const k of run(2)) {
          const h=13.175+k*4.171;
          sheet(f,x,h+2.0855,0,w/24-.001,4.171,m.stock);
          box(f,x,h+2.025,.021,1.876,2.194,.059,m.windows[(k+j)%2]);
          box(f,x,h+2.027,.081,.072,2.177,.086,m.bronze);
          box(f,x,h+1.022,.057,1.988,.112,.127,m.sill);
        }
      }
      continue;
    }
    for(const j of run(count[i])) {
      const bay=w/count[i];
      const p=at(f,(j+.5-count[i]/2)*bay);
      upstairs(site,p,bay,bayNo++,i===2);
      if(i>=3)serviceFront(site,p,bay,i===7&&j===0 || i===10&&j===1,
        i===3 || i===5 || i===8 || i===11 || (i===4 && j>0));
    }
    if(i<3 || i>11)continue;
    const pos=f(-w*.5+.171,8.809,.161);
    cyl(pos,.067,16.966,m.bronze,8);
    for(const y of [.629,2.114,4.53,8.901,12.929,16.888])
      box(f,-w*.5+.171,y,.123,.164,.057,.235,m.dark);
    if(i%2===0) {
      box(f,-w*.5+.552,3.191,.105,.177,.502,.182,m.bronze);
      box(f,-w*.5+.552,3.189,.213,.139,.369,.071,m.lamp);
      for(const h of [3.003,3.374])box(f,-w*.5+.552,h,.202,.216,.044,.182,m.brass);
    }
  }
}
