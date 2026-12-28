import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { both, pi, type Hotel } from './space-shanghai-conference-lobby-kit';
import { entry, floor, reception } from './space-shanghai-conference-lobby-plan';
import { blossom, chair, palm, table, tea } from './space-shanghai-conference-lobby-furniture';

// A plaster transition from the edge strip into the continuous light ceiling.
// The long black slots and grouped spots are set back from the rounded lip.
function cove(k: Hotel, x: number, z: number, angle: number, width: number, run: number, lights: number) {
  const { m, place, box, strip, tile } = k;
  place(x,0,z,angle,()=>{
    const r=.519, half=width/2;
    tile(m.plaster,0,4.826,0,width-2*r,run,1.33,true);
    for (const s of both) {
      strip(m.plaster, 9, (u,b) => {
        const t=(s>0?u:1-u)*pi/2;
        return [s*(half-r+r*Math.sin(t)),4.307+r*Math.cos(t),(b?.5:-.5)*run];
      });
      box(m.wick,s*(half-.056),4.303,0,.098,.041,run);
      box(m.shell,s*(half+.043),4.49,0,.076,.395,run);
    }
    for(let i=0;i<lights;i++){
      const zz=run*((i+.5)/lights-.5);
      box(m.piano,0,4.806,zz,width*.475,.032,.108);
      for(const s of both)for(let j=0;j<3;j++) {
        k.add(m.wick,new THREE.CircleGeometry(.037,7).rotateX(pi/2),s*(width*.171+j*.124),4.786,zz);
      }
      if(i) {
        box(m.grey,0,4.819,zz-run/lights*.5,width-r*2,.008,.012);
        for(const s of both) strip(m.grey,6,(u,b)=>{
          const a=(s>0?u:1-u)*pi/2;
          return [s*(half-r+(r-.009)*Math.sin(a)),4.307+(r-.009)*Math.cos(a),zz-run/lights*.5+(b?.006:-.006)];
        });
      }
    }
  });
}

function sconces(k: Hotel, width: number) {
  const { m, box, add, strip, panel, pane } = k;
  for (const s of both) {
    const side=s*width*.5;
    box(m.wenge,side,2.16,0,.854,4.348,.724);
    for(const a of both) {
      add(m.gold,new THREE.CylinderGeometry(.217,.217,.083,18).rotateX(pi/2).scale(1,2.24,1),
        side,2.214,a*.397);
      strip(m.wick,14,(t,b)=>{
        const v=a>0 ? 1-2*t : 2*t-1;
        return [side+.117*Math.sin(pi*v)+(b?.027:-.027),2.214+.454*v,a*.451];
      });
    }
    const center=side+s*1.99;
    box(m.piano,center,.117,0,3.17,.186,.156);
    for(const y of [1.141,3.231,4.247]) box(m.piano,center,y,0,3.17,.063,.15);
    for(let j=-2;j<=2;j++)box(m.piano,center+j*.785,2.158,0,.051,4.283,.184);
    pane(center,2.197,0,3.14,4.076);
    for(let j=-7;j<=7;j++) box(m.wenge,center+j*.201,2.211,-.058,.027,4.03,.047);
    box(m.gold,side,.078,.348,.847,.15,.092);
    panel(m.walnut,side,3.797,.367,.66,.024);
  }
  box(m.shell,0,4.493,0,width+7.188,.363,.727);
  box(m.glow,0,4.293,.359,width+7.172,.023,.026);
}

// Gate 3, registered to the original door in space-shanghai-convention-entrance.
// The drum and glass stay in the exterior mesh. Section depths are estimates.
function gateJoinery(k: Hotel) {
  const { m, place, turn, add, panel } = k;
  const door = -8.381, drum = 1.271;
  // Work in the exterior shell's heights, before the lobby floor offset.
  place(entry,-floor,door,0,()=>{
    // Match the 32 facets of the existing tread and head. The tapered apron
    // returns the raised outside edge of the plate to the granite landing.
    turn(m.silver,0,0,drum,[[1.685,floor-.003],[1.602,.639],[1.58,.648],[1.539,.648],[1.539,.636]],1,32);
    turn(m.gold,0,0,drum,[[1.512,3.294],[1.512,3.258],[1.546,3.245],
      [1.608,3.245],[1.641,3.271],[1.641,3.313],[1.615,3.329]],1,32);
    turn(m.wenge,0,0,drum,[[1.613,3.441],[1.633,3.452],[1.633,3.499],[1.616,3.516]],1,32);
    turn(m.silver,0,0,drum,[[1.619,3.518],[1.649,3.533],[1.649,3.563],[1.62,3.577]],1,32);

    // Only the two fixed glass sides have curved shoes. Terminate each
    // one inside the end stiles, leaving both openings clear of cross rails.
    const arc = pi*.547;
    for (const s of both) {
      const start = s*pi/2-arc/2;
      turn(m.gold,0,0,drum,[[1.502,.637],[1.502,.73],[1.489,.755],
        [1.452,.755],[1.443,.743],[1.443,.637]],1,11,arc,start);
      turn(m.gold,0,0,drum,[[1.445,3.294],[1.445,3.215],[1.456,3.198],
        [1.487,3.198],[1.502,3.215],[1.502,3.294]],1,11,arc,start);
    }

    // Folded channels receive the ends of the existing vertical screens.
    // Leave a shadow gap behind the projecting lip on the pavement side.
    const width = 3.843;
    const section = new THREE.Shape();
    section.moveTo(-.124,-.004);
    section.lineTo(-.447,-.004);
    section.lineTo(-.447,.048);
    section.lineTo(-.412,.063);
    section.lineTo(-.412,.106);
    section.lineTo(-.435,.106);
    section.lineTo(-.435,.129);
    section.lineTo(-.405,.146);
    section.lineTo(-.124,.146);
    section.closePath();
    for (const side of both) {
      const x = side*4.882;
      for (const end of both) {
        const y = end>0 ? floor : 4.303;
        const channel = new THREE.ExtrudeGeometry(section,{depth:width,bevelEnabled:false});
        channel.rotateY(pi/2).rotateZ(end>0 ? 0 : pi);
        add(m.wenge,channel,x-end*width/2,y,0);
        panel(m.gold,x,y+end*.117,.437,width,.021);
      }
    }
  });
}

function doors(k: Hotel) {
  const { m, place, box, wall, pane, tile, trim } = k;
  const z=-15.733;
  // A second glazed draught lobby is set back one bay from the original
  // drum. Both sliding leaves are parked to either side of the centre.
  place(entry,0,z,0,()=>{
    for(const s of both) {
      box(m.wenge,s*2.91,2.225,0,.555,4.465,.644);
      box(m.shell,s*5.53,2.379,0,4.687,4.766,.24);
      box(m.walnut,s*5.57,2.259,.156,4.42,4.251,.184);
      for(let j=0;j<10;j++)box(m.gold,s*(3.513+j*.442),2.226,.266,.018,4.21,.064);
      pane(s*2.075,1.553,-.106,1.508,3.07);
      for(const r of [1.31,2.77])box(m.gold,s*r,1.569,-.074,.055,3.102,.101);
      for(const h of [.097,1.37,3.061])box(m.gold,s*2.061,h,-.074,1.536,.046,.096);
    }
    pane(0,3.73,0,5.367,1.165);
    box(m.wenge,0,3.113,0,5.447,.153,.277);
    box(m.gold,0,3.191,.147,5.445,.037,.044);
  });
  for (const s of both) {
    wall([entry+7.73*s,-8.637],[entry+7.73*s,z],4.896,m.wenge);
    box(m.walnut,entry+7.59*s,2.166,-12.325,.143,4.327,6.782);
    for (let i=0;i<12;i++)box(m.gold,entry+7.504*s,2.199,-9.251-i*.559,.028,4.321,.019);
    box(m.wenge,entry+4.957*s,2.354,-8.812,5.626,4.761,.206);
    box(m.gold,entry+2.14*s,2.357,-8.643,.105,4.793,.594);
    for(const x of [2.263,4.96])box(m.gold,entry+s*x,2.08,-8.941,.029,4.095,.074);
    for(const v of [-13.704,-10.466]) {
      box(m.gold,entry+7.469*s,2.215,v,.125,1.219,.245);
      box(m.glow,entry+7.392*s,2.215,v,.083,.998,.175);
    }
  }
  box(m.wenge,entry,4.752,-8.635,4.471,.156,.557);
  tile(m.shale,entry,0,-12.249,15.48,6.968,1.06);
  box(m.gold,entry,.005,-8.765,4.286,.012,.128);
  box(m.wenge,entry,.006,-15.748,15.472,.013,.086);
  box(m.grey,entry,.013,-12.478,5.933,.026,5.891);
  trim(m.wenge,entry,.027,-12.478,5.79,5.748,.045,.008);
  for(let i=-10;i<=10;i++)box(m.wenge,entry+i*.249,.028,-12.478,.009,.002,5.51);
  tile(m.shell,entry,4.901,-12.318,15.472,7.466,Infinity,true);
  cove(k,entry,-12.269,0,7.667,7.394,3);
  for(const s of both)box(m.shell,entry+s*5.79,4.557,-12.269,3.878,.49,7.394);
  palm(k,entry-5.49,-10.064,.91);
  palm(k,entry+5.49,-10.064,.86);
}

function crystalRiver(k: Hotel) {
  const { m, place, box, add, orb, bar, panel } = k;
  // Vary the individual fins in relief, alternating their return faces.
  // The pearl mast, glass hotel globes and tower cluster read in silhouette.
  place(entry,2.717,-45.281,0,()=>{
    panel(m.shell,0,-.31,-.163,14.98,4.837,.73);
    const plane:number[]=[.197,.228,.437,.272,.245,.303,.416,.285,.387,.345,.246,.684,.418,.495,.496,.598,
      .41,.514,.336,.514,.707,.964,.867,1.245,1.393,.937,.716,.848,.53,.481,.251,.313,.425,.32,.218,.19,.26,.37,.301,.39,.272,.199,.18];
    for (let i=0;i<plane.length;i++) {
      const x=(i-20.4)*.207;
      const h=plane[i], depth=.137+.037*Math.cos(i*1.943);
      const mat=i%4===1?m.jade:i%4===2?m.tea:m.aqua;
      place(x,0,0,Math.sin(i*3.39)*.477,()=>{
        box(m.wenge,0,0,-.136,.084,h*1.28,.074);
        box(mat,0,.051,depth*.19,.112,h*1.091,depth);
        box(m.tea,.049,-.291*h,depth*.46,.038,h*.76,.056);
        bar(mat,[-.048,-h*.011,.032],[.046,.615*h,.056],.048);
      });
    }
    const tower=-1.013;
    box(m.silver,tower,.16,.155,.037,2.332,.044);
    for(const s of both)bar(m.tea,[tower+s*.157,-.55,.187],[tower,.46,.187],.047);
    for(const [h,r] of [[-.087,.128],[.544,.102],[.983,.057]])orb(m.jade,tower,h,.186,r,r,r,1);
    box(m.tea,-.38,.044,.211,.953,.414,.109);
    for(const s of both)orb(m.jade,-.38+s*.419,.145,.239,.116);
    add(m.gold,new THREE.TorusGeometry(.231,.01,4,20).scale(1,.088,1),tower,-.141,.219);
  });
}

function podium(k: Hotel, x: number, z: number, angle: number, w: number, low = false) {
  const { m, place, box, strip, add, text } = k;
  k.mark(x,z,1.418);
  const height=low?.848:1.042;
  place(x,0,z,angle,()=>{
    box(m.piano,0,.0705,0,w-.144,.141,.795);
    add(m.aqua,new RoundedBoxGeometry(w,height-.146,.844,1,.093),0,height*.5+.025,0);
    add(m.wenge,new RoundedBoxGeometry(w+.052,.068,.889,1,.027),0,height,0);
    box(m.piano,0,.137,.422,w-.115,.051,.032);
    box(m.walnut,0,height-.291,-.516,w-.12,.062,.232);
    box(m.piano,0,.391,.424,.027,.52,.018);
    for(const s of both) {
      strip(m.wenge,8,(u,high)=>{
        const a=(s>0?u:1-u)*pi/2;
        return [s*(.244-.244*Math.cos(a)),height-.437+.253*Math.sin(a)+(high?.018:-.018),.427];
      });
      box(m.wenge,s*(w*.25+.099),height-.187,.428,w/2-.242,.037,.024);
    }
    text(m.piano,low?'CONCIERGE':'Check In',-.321*w,height-.112,.429,low?.528:.391,.059);
    for (const t of (low?[.159]:[-.147,.236])) {
      const u=w*t;
      box(m.piano,u,height+.042,-.117,.327,.018,.176);
      box(m.silver,u,height+.112,-.126,.09,.145,.053);
      add(m.wenge,new RoundedBoxGeometry(.423,.258,.039,1,.014).rotateX(-.134),u,height+.216,-.131);
      box(m.piano,u+.314,height+.074,.022,.164,.091,.118);
      box(m.gold,u+.316,height+.129,.036,.13,.014,.081);
    }
    blossom(k,-w/2+.193,height+.034,.017,.887);
  });
}

function frontDesk(k: Hotel) {
  const { m, place, box, wall, cylinder, tube, tile, trim } = k;
  const z=-36.78;
  place(entry,0,z,0,()=>sconces(k,6.614));
  for(const s of both) {
    wall([entry+s*7.63,z],[entry+s*7.63,-45.639],4.928);
    box(m.shell,entry+6.984*s,2.14,z,1.49,4.282,.47);
    box(m.wenge,entry+s*7.485,1.604,-42.855,.152,3.21,2.471);
    for(const v of [-43.483,-42.22]) {
      box(m.walnut,entry+s*7.378,1.562,v,.072,3.068,1.208);
      box(m.gold,entry+s*7.32,1.247,v,.042,.78,.041);
    }
  }
  wall([entry-7.64,-45.64],[entry+7.64,-45.64],4.947);
  cove(k,entry,-41.15,pi/2,8.739,15.285,5);
  crystalRiver(k);
  podium(k,entry,-41.673,0,3.844);
  podium(k,entry+4.368,-41.589,0,3.656);
  podium(k,entry-5.21,-40.897,-.59,3.014,true);
  box(m.wick,entry,4.286,-45.36,15.07,.041,.076);
  tile(m.shale,entry,0,-41.21,15.309,8.86,.601);
  trim(m.wenge,entry,.003,-41.205,14.894,8.319,.069,.007);
  for (const start of [entry-2.149,entry+2.196]) {
    for (const x of [start,start+3.786])for(const v of [-40.811,-39.34]) {
      cylinder(m.silver,x,.0345,v,.152,.069,.128,12);
      cylinder(m.silver,x,.492,v,.019,.893,.026,8,true);
      cylinder(m.gold,x,.931,v,.043,.092,.04,9);
    }
    for(const side of [start,start+3.786]) {
      tube(m.wenge,[[side,.903,-40.8],[side,.658,-40.094],[side,.903,-39.367]],.017,7);
    }
  }
}

// A painted river study on the wall across from the bar. Narrow bands of
// coloured relief keep the circulation focal point independent of image files.
function riverStudy(k: Hotel) {
  const { m, place, box, strip, bar } = k;
  place(entry+7.536,2.319,reception,pi/2,()=>{
    box(m.gold,0,0,0,3.488,3.168,.085);
    box(m.tea,0,0,.054,3.432,3.113,.073);
    for(let j=0;j<17;++j){
      const h=(t:number,r:number)=>-1.5+r*.173+.13*Math.sin(t*4.843+r*.35)+.031*Math.sin(r+16*t);
      const paint=[m.tea,m.jade,m.leaf,m.aqua,m.olive,m.jade,m.jade][Math.floor(j*1.24)%7];
      strip(paint,14,(t,high)=>[3.39*(t-.5),h(t,j+(high?1.07:0)),.097+j*.002]);
    }
    for(let j=0;j<16;j++){
      const x=1.41*Math.sin(j*2.39), y=.86*Math.cos(2.97*j);
      bar(j%3===0?m.gold:m.boucle,[x,y,.139],[x+.117,y+.028,.139],.017);
    }
  });
  box(m.boucle,entry+4.697,.003,reception,4.386,.012,8.463);
  for(const s of both) {
    chair(k,entry+4.733,reception+s*3.211,s>0?pi:0,m.grey,'love',m.boucle,.009);
    chair(k,entry+3.288,reception+s*1.853,-pi/2-s*.285,s<0?m.ochre:m.olive,'round',m.grey,.009);
    chair(k,entry+6.083,reception+s*1.87,pi/2+s*.42,m.grey,'round',m.boucle,.009);
    table(k,entry+4.683,reception+s*1.871,0,.912,.839,.475,true);
    tea(k,entry+4.695,.475,reception+s*1.784);
    box(m.wenge,entry+6.189,.44,reception+s*3.619,.732,.88,.694);
    blossom(k,entry+6.189,.88,reception+s*3.619,.685);
  }
}

export function arrival(k: Hotel) {
  const { m, place, wall, box, tile, trim } = k;
  doors(k);
  frontDesk(k);
  tile(m.shale,entry,0,-26.2565,15.603,21.047,.689);
  trim(m.wenge,entry,.004,-26.435,15.173,19.897,.085,.008);
  trim(m.gold,entry,.005,-26.435,15.007,19.723,.017,.009);
  wall([entry+7.798,-15.773],[entry+7.798,-36.891],4.9);
  for(const [a,b] of [[-15.707,-22.005],[-37.565,-36.612]])wall([entry-7.76,a],[entry-7.76,b],4.932);
  cove(k,entry,-22.47,0,7.472,13.47,5);
  cove(k,entry-5.754,-22.47,0,3.957,13.47,4);
  cove(k,entry+5.754,-22.47,0,3.957,13.47,4);
  cove(k,entry,-32.982,pi/2,7.568,15.571,5);
  tile(m.plaster,entry,4.918,-26.467,16.36,21.537,Infinity,true);
  for(let i=-4;i<=4;i++) {
    box(m.wenge,entry+i*1.595,.001,-26.232,.007,.003,20.65);
  }
  for(let i=0;i<13;i++)box(m.wenge,entry,.001,-16.668-i*1.595,15.17,.003,.007);
  for(const [v,dir] of [[-22.283,1],[-36.522,-1]])box(m.shell,entry-8.597,2.21,v+.317*dir,1.774,4.444,1.061);
  place(entry-7.685,0,reception,pi/2,()=>sconces(k,6.506));
  box(m.shell,entry-8.878,4.579,reception,1.893,.676,14.381);
  box(m.wick,entry-8.913,4.234,reception,.041,.048,12.87);
  tile(m.shale,entry-8.575,0,reception,1.547,14.768,.591);
  for(const s of both) {
    for(const run of [-18.842,-24.6,-34.297]) {
      if(s<0 && run<-22)continue;
      box(m.gold,entry+s*7.598,2.197,run,.094,.912,.327);
      box(m.glow,entry+s*7.534,2.195,run,.077,.701,.202);
    }
  }
  riverStudy(k);
  podium(k,entry+5.79,-20.379,pi/2,3.343,true);
  palm(k,entry-6.809,-17.513,.913);
  palm(k,entry+6.578,-35.221,.9);
  palm(k,entry-6.552,-35.117,.78);
  gateJoinery(k);
}
