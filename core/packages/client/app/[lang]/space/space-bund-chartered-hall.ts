import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { localFace, onFace, type Face, type Lot } from './space-shanghai-block';
import { across, along, firstPier, foyerWall, hallKit, series, sides, slab, soffit, span, tau, vitrineBack,
  type HallKit } from './space-bund-chartered-hall-kit';
import { cafePendant, redPendant } from './space-bund-chartered-hall-lamps';
import { stairHall } from './space-bund-chartered-hall-stair';
import { teaRoom, patisserie } from './space-bund-chartered-hall-salon';

// The four round shafts belong to the small black marble wind lobby.
// Inside the red pendants the supports are engaged rectangular pilasters.
function ionicShaft(k:HallKit,x:number,z:number) {
  const {g,m,box,round,turned,tube}=k;
  box(x,.061,z,.531,.124,.531,m.ebony);
  turned(x,0,z,[
    [.244,.12],[.251,.151],[.245,.18],[.21,.203],[.219,.244],[.205,.269],[.191,.273],
  ],m.ebony,24);
  turned(x,0,z,[
    [.192,.263],[.202,.29],[.192,.31],[.184,1.685],[.166,3.652],[.184,3.664],[.184,3.711],
  ],m.rose,24);
  round(x,3.744,z,.192,.092,m.lime,.185,20);
  for(const i of series(20)) {
    const a=tau*i/20;
    const bead=new THREE.OctahedronGeometry(1).scale(.025,.074,.019).rotateY(a);
    g.add(bead,m.lime,[x+.186*Math.sin(a),3.793,z+.186*Math.cos(a)]);
  }
  turned(x,0,z,[
    [.172,3.783],[.209,3.839],[.226,3.877],[.239,3.912],[.226,3.979],
  ],m.lime,20);
  for(const s of sides) {
    const cx=x+s*.196;
    g.add(new THREE.CylinderGeometry(.103,.103,.436,16).rotateX(Math.PI/2),m.shade,[cx,3.957,z]);
    for(const face of sides) {
      const spiral=series(21).map(i=>{
        const a=tau*1.71*i/20,r=.104-.094*i/20;
        return [cx+s*r*Math.sin(a),3.957+r*Math.cos(a),z+.221*face] as [number,number,number];
      });
      tube(spiral,.012,m.lime,21,4);
    }
  }
  box(x,4.045,z,.557,.088,.452,m.lime);
  box(x,4.131,z,.612,.095,.491,m.lime);
}

function windLobby(k:HallKit) {
  const {m,box,panel,deck,spot,light,inscription}=k;
  deck(-1.8,1.8,1.25,5,0,m.ebony,false,.255);
  deck(-1.81,1.81,1.25,5.013,4.18,m.lime,true);
  // Only the bronze leaf and its jamb are in the street group. This return
  // starts behind its trailing edge. It must never close the 2.47 m opening.
  for(const s of sides) {
    box(1.608*s,2.096,1.294,.416,4.192,.088,m.marble);
    box(1.85*s,2.095,3.115,.102,4.194,3.73,m.marble,.391);
    box(1.771*s,.167,3.117,.079,.341,3.728,m.ebony);
    box(1.709*s,4.147,3.124,.216,.079,3.744,m.lime);
    box(1.764*s,4.058,3.123,.107,.105,3.742,m.shade);
    for(const z of [1.652,4.558]) {
      ionicShaft(k,1.479*s,z);
      spot(1.411*s,0,z+(z<3?.397:-.397),.054,true,.58);
    }
    const f=along(s*1.8);
    for(const z of [2.048,4.167]) {
      panel(f,s*z,2.018,.022,.052,3.304,.059,m.rose);
    }
    // Red agate backlit directory and the black plinth below the panel.
    panel(f,3.108*s,1.44,.051,1.932,2.136,.117,m.rose);
    panel(f,3.108*s,.203,.162,2.051,.408,.324,m.ebony);
    if(s>0) {
      panel(f,3.108*s,1.644,.118,1.868,.724,.024,m.cloth);
      panel(f,3.108*s,.988,.124,1.869,.543,.043,m.marble);
      inscription(f,'Bund',3.123,1.704,.135,.804,.303,m.silk);
      inscription(f,'18',3.775,1.653,.135,.366,.521,m.silk);
      inscription(f,'外滩十八号',3.126,1.425,.136,.715,.108,m.lime);
      inscription(f,'1 & 2',3.358,.981,.151,.678,.329,m.ebony);
    }
    for(const dz of [-.49,.49])light(1.53*s,.611,3.1+dz,.96);
  }
  for(const z of [1.315,4.877]) {
    box(0,4.139,z,3.544,.092,.128,m.lime);
    box(0,4.062,z,3.426,.079,.088,m.shade);
  }
  for(const [y,h,d,w] of [[2.899,.032,.025,2.511],[2.953,.022,.042,2.53],[3.116,.023,.054,2.586]]) {
    box(0,y,4.888-d/2,w,h,d,m.marble);
  }
  box(0,4.171,1.288,2.815,.027,.076,m.marble);
  for(const z of [2.21,4.031])spot(0,4.18,z,.067,false,.755);
}

// Floral bosses alternate with sunk rectangles, as on the transverse
// beams in the restoration photographs. Petals are a folded fan in relief.
function frieze(k:HallKit,f:Face,width:number,y:number,count:number) {
  const {g,m,panel}=k;
  const step=width/count;
  panel(f,0,y,0,width,.363,.041,m.relief);
  for(const s of sides)panel(f,0,y+s*.184,.029,width+.021,.032,.068,m.lime);
  for(let i=0;i<count;i++) {
    const x=(i+.5)*step-width/2;
    const p:number[]=[],uv:number[]=[];
    const n=20;
    for(let j=0;j<n;j++) {
      for(const v of [j,j+1,-1]) {
        const angle=tau*v/n,r=v<0?0:(v%2?.064:.112);
        p.push(x+r*Math.cos(angle),y+r*Math.sin(angle),v<0?.056:(v%2?.024:.041));
        uv.push(0,0);
      }
    }
    const flower=new THREE.BufferGeometry();
    flower.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    flower.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    onFace(g,f,flower,m.lime);
  }
}

function portal(k:HallKit,at:number,back:boolean) {
  const {m,box,panel,sheet}=k, face=across(at,back);
  // The upper light at the street end looks into the entrance. The
  // second transom looks across the cafe gallery. Both sills are solid.
  const clear=back?1.315:1.237;
  const h=back?2.957:2.849, slot=back?4.01:3.185, top=back?5.317:3.835;
  const wide=back?1.968:1.244;
  for(const s of sides) {
    box((3+clear)*s/2,h/2,at,3-clear,h+.007,.226,m.marble,.468);
    box((3+wide)*s/2,(slot+top)/2,at,3-wide,top-slot+.007,.224,m.marble);
    panel(face,s*(clear+.162),1.497,.153,.312,3.018,.176,m.marble);
    panel(face,s*(clear+.162),.171,.167,.383,.349,.252,m.ebony);
    panel(face,s*(clear+.162),2.874,.169,.374,.253,.211,m.lime);
    panel(face,s*(clear+.162),3.028,.184,.435,.091,.243,m.lime);
    for(let j=-3;j<=3;j++) {
      panel(face,s*(clear+.162)+.04*j,2.864,.278,.018,.193,.025,m.shade);
    }
    panel(face,s*2.637,2.749,.127,.249,5.507,.096,m.lime);
    for(const y of [.174,5.448])panel(face,s*2.637,y,.154,.319,.354,.113,y<1?m.ebony:m.lime);
  }
  box(0,(slot+h)/2,at,6.011,slot-h,.23,m.lime,.476);
  box(0,(soffit+top)/2,back?at:at+.058,6.014,soffit-top+.002,back?.229:.114,m.lime,.494);
  box(0,slot-.039,at,wide*2+.337,.082,.39,m.lime);
  box(0,top+.046,at,wide*2+.314,.095,.37,m.lime);
  if(back) {
    // Continue the portal mouldings above the low opening to the gallery.
    for(const [y,h,d,w] of [[3.102,.043,.239,3.306],[3.168,.066,.186,3.406],
      [3.318,.241,.114,3.377],[3.47,.061,.22,3.573],[3.524,.044,.262,3.641]]) {
      panel(face,0,y,.112+d/2,w,h,d,m.lime);
    }
    for(const s of sides)for(const offset of [1.346,1.802,2.073]) {
      panel(face,s*offset,3.789,.155,.049,.337,.083,m.marble);
    }
  }
  for(const y of [slot+.029,top-.03])box(0,y,at,wide*2,.061,.083,m.iron);
  for(let j=-2;j<=2;j++)box(j*(wide-.019)/2,(slot+top)/2,at,.036,top-slot,.052,m.iron);
  if(!back)box(0,(slot+top)/2,at,wide*2,.034,.043,m.iron);
  sheet(face,0,(slot+top)/2,0,2*wide,top-slot,m.glass);
  frieze(k,across(at+(back?-.138:.138),back),5.813,5.783,10);
}

function entrance(k:HallKit) {
  const {g,m,box,deck,panel,sheet,spot,light}=k;
  windLobby(k);
  deck(-3,3,5,10,0,m.mosaic,false,.206);
  deck(-3,3,5,10,soffit,m.lime,true);
  portal(k,5,false);
  portal(k,10,true);
  for(const s of sides) {
    const f=along(foyerWall*s);
    for(const z of [5.157,7.5,9.843]) {
      const w=z===7.5?.706:.422;
      box(2.967*s,1.996,z,.261,4.025,w,m.lime);
      box(2.804*s,1.932,z,.149,3.523,.26,m.marble,.426);
      box(2.795*s,.198,z,.229,.398,w+.06,m.ebony);
      box(2.774*s,.444,z,.202,.118,.315,m.marble);
      box(2.782*s,3.671,z,.197,.186,.335,m.lime);
      box(2.793*s,3.793,z,.26,.09,.39,m.lime);
    }
    for(const [y,h] of [[3.691,.724],[5.683,.996]])box(2.997*s,y,7.501,.23,h,5.002,m.lime,.539);
    for(const [y,d,h] of [[3.793,.184,.072],[3.916,.235,.129],[5.502,.213,.126],[6.081,.382,.161]]) {
      box((2.986-d/2)*s,y,7.5,d,h,4.812,m.lime);
    }
    // One high window borrows light from the upper stair landing. The
    // remaining three clerestories have an opaque return behind the blind.
    if(s>0)box(3.024*s,4.612,7.503,.237,1.179,5.006,m.shade);
    else {
      box(-foyerWall-.042,3.213,8.334,vitrineBack+.062,.255,3.333,m.lime);
      box(-3.024,4.612,6.459,.237,1.179,2.917,m.shade);
      box(-3.024,4.612,9.813,.237,1.179,.386,m.shade);
    }
    for(const z of [6.23,8.77]) {
      if(s<0 && z>7) {
        for(const v of sides) {
          panel(f,-z+.855*v,4.608,-.007,.073,1.219,.324,m.black);
          panel(f,-z,4.608+.536*v,-.007,1.714,.091,.326,m.black);
        }
        sheet(f,-z,4.608,.051,1.668,.999,m.glass);
      } else {
        panel(f,s*z,4.608,.092,1.811,1.141,.112,m.black);
        sheet(f,s*z,4.608,.151,1.668,.996,m.frost);
      }
      panel(f,s*z,4.608,.163,.046,1.019,.037,m.black);
      for(const d of sides)panel(f,s*z+.763*d,4.609,.17,.045,1.028,.046,m.wood);
      if(s<0 && z<7) {
        // A shallow vitrine on the jewellery side leaves the stair lobby
        // unobstructed. Its inset pendants and cases use no tenant signage.
        panel(f,-z,1.701,0,1.896,3.417,vitrineBack,m.black);
        sheet(f,-z,1.639,.062,1.697,3.012,m.wood);
        panel(f,-z,1.62,.069,1.542,2.014,.009,m.cloth);
        for(const y of [1.19,1.612,2.034]) {
          panel(f,-z,y,.132,1.667,.028,.141,m.brass);
          panel(f,-z,y-.026,.172,1.379,.015,.032,m.silk);
          for(const j of [-1,0,1]) {
            const u=-z+.411*j;
            if(y===1.612) {
              panel(f,u,y+.152,.089,.231,.268,.024,m.ebony);
              for(const v of sides)g.beam(f(u+v*.092,y+.283,.112),
                f(u,y+.135,.156),.009,m.metal);
              g.add(new THREE.OctahedronGeometry(.024),m.silk,f(u,y+.117,.156));
            } else {
              panel(f,u,y+.061,.142,.186,.092,.126,m.black);
              panel(f,u,y+.113,.142,.173,.012,.12,m.brass);
              panel(f,u,y+.156,.102,.151,.082,.012,m.ebony);
              g.add(new THREE.OctahedronGeometry(.023),m.metal,f(u,y+.141,.154));
            }
          }
          light(...f(-z,y+.224,.222),.097);
        }
        sheet(f,-z,1.641,.217,1.698,3.017,m.glass);
        for(const v of sides)panel(f,-z+.871*v,1.641,.142,.051,3.028,.176,m.black);
        for(const y of [.117,3.169])panel(f,-z,y,.142,1.739,.058,.176,m.black);
      }
      spot(2.429*s,soffit,z,.069,false,.549);
    }
    const band:Face=(u,y,d=0)=>f(7.5*s+u,y,.122+d);
    frieze(k,band,4.569,5.791,8);
  }
  redPendant(k,6.23);
  redPendant(k,8.74);
}

// Mitred rims give each square a recessed centre without crossing the
// shadows of the two neighbouring mouldings at the corners.
function coffers(k:HallKit,z:number) {
  const {g,m}=k;
  for(const u of [-1,0,1])for(const v of [-1,0,1]) {
    const xyz:number[]=[],uv:number[]=[];
    const levels=[[.562,soffit+.006],[.572,6.112],[.592,6.105],[.601,6.079],[.637,6.076],[.664,6.143],[.686,soffit+.003]];
    for(let j=1;j<levels.length;j++)for(let i=0;i<4;i++) {
      for(const [index,corner] of [[j-1,i],[j,i],[j,i+1],[j-1,i],[j,i+1],[j-1,i+1]]) {
        const [r,h]=levels[index], a=tau*(corner+.5)/4;
        xyz.push(r*Math.SQRT2*Math.cos(a),h,.895*r*Math.SQRT2*Math.sin(a));
        uv.push(index,corner);
      }
    }
    const rim=new THREE.BufferGeometry();
    rim.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    rim.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    rim.computeVertexNormals();
    g.add(rim,m.lime,[u*1.477,0,z+v*1.323]);
  }
}

function galleryRail(k:HallKit,f:Face,width:number,bays:number) {
  const {m,panel}=k;
  panel(f,0,slab+.922,0,width,.061,.092,m.wood);
  for(const y of [.124,.859])panel(f,0,slab+y,0,width-.018,.034,.051,m.iron);
  for(let j=0;j<=bays;j++) {
    const x=(j/bays-.5)*width;
    panel(f,x,slab+.458,0,.039,.941,.048,m.iron);
    panel(f,x,slab+.024,0,.081,.049,.079,m.brass);
    if(j<bays)panel(f,x+.5*width/bays,slab+.493,0,width/bays-.046,.721,.014,m.frost);
  }
}

function arcade(k:HallKit) {
  const {m,box,deck,panel,sheet,spot,light}=k;
  const bridgeFront=11.824,bridgeRear=27.628;
  deck(-6.01,6.01,10,29.94,0,m.mosaic,false,.48);
  deck(-6.01,6.01,10,29.94,soffit,m.lime,true,.796);
  // The landing on the right is continuous with both levels of the stair.
  // On the left the wall returns behind the patisserie's display windows.
  box(4.512,3.091,10.032,3.026,6.198,.154,m.marble,.56);
  box(-5.771,3.094,10.041,.49,6.19,.161,m.marble);
  for(const side of sides) {
    box(6.059*side,3.086,19.935,.124,6.201,19.923,m.shade,2.872);
    deck(4.356*side-1.664,4.356*side+1.664,10,29.92,slab,m.mosaic,false,.577);
    deck(4.36*side-1.684,4.36*side+1.684,10,29.92,slab-.379,m.lime,true,.711);
    for(const i of series(4)) {
      const z=firstPier+span*(i+.5);
      box(2.749*side,slab-.189,z,.17,.4,span-.701,m.lime,.57);
      box(2.746*side,slab+.012,z,.214,.037,span-.697,m.wood);
      // The two bridges join the side galleries without crossing a rail.
      const lo=Math.max(z-span/2+.358,bridgeFront),hi=Math.min(z+span/2-.358,bridgeRear);
      galleryRail(k,localFace(2.718*side,(lo+hi)/2,Math.PI/2),hi-lo,i===0?3:4);
      for(const y of [slab-.38,soffit])for(const q of [-1,0,1]) {
        spot(4.12*side,y,z+q*1.366,.072,false,.434);
      }
    }
    for(const i of series(5)) {
      const z=firstPier+span*i;
      box(2.649*side,2.86,z,.751,5.724,.752,m.marble,.482);
      for(const [h,w,d] of [[.126,.851,.257],[.301,.847,.107],[.381,.794,.06],[.528,.78,.237],
        [5.496,.804,.123],[5.621,.887,.128],[5.711,1.005,.097]]) {
        box(2.649*side,h,z,w,d,w,h<.37?m.ebony:h<1?m.shade:m.lime);
      }
      for(const v of sides) {
        spot(2.985*side,slab+.003,z+.489*v,.044,true,.792);
        light(2.067*side,4.995,z,.255);
      }
    }
    for(const i of series(4)) {
      const z=firstPier+span*(i+.5);
      const f=along(5.46*side);
      const u=side*z;
      for(const y of [0,slab]) {
        const h=y?2.99:2.776;
        panel(f,u,y+h-.118,0,span-.002,.241,.151,m.black);
        panel(f,u,y+.072,0,span-.006,.147,.171,m.black);
        for(const edge of [-1.99,-.858,.858,1.99]) {
          panel(f,u+edge,y+h/2,.014,.059,h,.135,m.iron);
        }
        panel(f,u+span/2,y+h/2,-.18,.432,h+.001,.705,m.marble);
        if(y) {
          sheet(f,u,y+1.404,-.043,span-.391,2.547,m.frost);
          for(const j of sides)panel(f,u+j*1.439,y+1.426,.017,.032,2.557,.041,m.black);
        } else {
          sheet(f,u,1.351,0,span-.383,2.428,m.glass);
          for(const j of sides) {
            const a=u+j*1.426;
            panel(f,a,.478,-.24,.981,.716,.459,m.shade);
            panel(f,a,.86,-.247,1.021,.054,.478,m.marble);
            panel(f,a,1.241,-.429,.783,.711,.046,i%2?m.wood:m.ebony);
            panel(f,a,2.397,-.213,.949,.032,.353,m.silk);
            for(let h=-1;h<=1;h++) {
              panel(f,a+.223*h,.94,-.253,.169,.106,.196,m.iron);
              panel(f,a+.223*h,.996,-.253,.126,.017,.099,m.metal);
            }
            light(5.654*side,1.742,z+j*1.426,.597);
          }
          panel(f,u,1.344,-.444,1.681,2.471,.143,m.shade);
          for(const j of sides) {
            panel(f,u+j*.024,1.349,.008,.022,2.448,.066,m.black);
            panel(f,u+j*.136,1.096,.082,.019,.429,.049,m.brass);
          }
        }
      }
    }
    for(const z of [10.433,28.978])box(5.733*side,3.091,z,.587,6.184,1.331,m.marble);
  }
  for(const [z0,z1] of [[10.11,bridgeFront],[bridgeRear,29.94]]) {
    const z=z0<11?z1:z0;
    box(0,slab-.184,(z0+z1)/2,5.39,.364,z1-z0,m.lime,.406);
    deck(-2.69,2.69,z0,z1,slab,m.mosaic,false,.35);
    galleryRail(k,across(z),5.371,5);
  }
  box(0,3.083,29.925,12.061,6.196,.133,m.lime,.577);
  for(const y of [0,slab]) {
    box(0,y+1.364,29.745,4.569,2.622,.236,m.black);
    sheet(across(29.613,true),0,y+1.371,0,4.284,2.354,m.dressing,.206);
    for(let j=-4;j<=4;j++) {
      box(.467*j,y+2.536,29.571,.222,.024,.105,m.flame);
      light(.467*j,y+2.321,29.286,.702);
    }
    for(const s of sides) {
      box(4.103*s,y+.093,29.806,3.71,.187,.12,m.ebony);
      box(4.103*s,y+.214,29.79,3.69,.056,.091,m.marble);
      spot(4.104*s,y?soffit:slab-.38,28.965,.069,false,.45);
    }
  }
  for(const i of series(5)) {
    const z=firstPier+span*i;
    box(0,5.94,z,5.365,.499,.357,m.lime);
    box(0,5.671,z,5.47,.062,.428,m.lime);
    for(const s of sides) {
      frieze(k,across(z+.186*s,s<0),4.683,5.932,8);
      spot(1.921*s,5.641,z,.079,false,.894);
    }
    if(i<4) {
      const centre=z+span/2;
      coffers(k,centre);
      cafePendant(k,centre);
    }
  }
}

export function charteredHall(lots:Lot, material:MaterialFactory, font:Font) {
  const kit=hallKit(lots,material,font);
  // A continuous bed under the independently tessellated floor finishes.
  // Their differing vertex spacing must not expose hairline gaps when seen
  // from the lifts or looking obliquely down the long shopfront.
  kit.g.extrude({points:[
    [-9.49,3.25],[-4.24,3.25],[-4.24,4.97],[-1.84,4.97],[-1.84,1.25],
    [13.625,1.25],[13.625,10.026],[6.035,10.026],[6.035,29.957],
    [-6.035,29.957],[-6.035,10.026],[-9.49,10.026],
  ]},-.178,.115,kit.m.ebony);
  entrance(kit);
  stairHall(kit);
  arcade(kit);
  teaRoom(kit);
  patisserie(kit);
  return kit.ready();
}
