import * as THREE from 'three';
import { ball, box, mesh, rod, type ShipKit } from './kit';
import { levels, rounded, slab } from './star-decks';
import { fittings, loungeWall, salonFinishes, type Salon } from './star-interior-furniture';
import { lightWall, stage } from './star-interior-stage';

// The two-storey glazing and open gallery follow the launch report and
// side view. The palette also follows the older moored Shanghai Star.
// https://sh.people.com.cn/n2/2023/1122/c176737-40650907.html
// https://www.prnasia.com/story/462650-1.shtml
// Event photographs document concerts and theme nights. The furniture
// counts, stage position, ceiling curves and colours are a party layout
// estimated to fit the model's decks, not a surveyed passenger plan.
// https://wenhuadichan.opg.cn/en/newsCenter/newsInfo/2093256869648470016.html
const [main,gallery,bridge,sun]=levels;
const sides=[-1,1];
const bays=[-7.25,-4.35,-1.45,1.45,4.35,7.25];
const windowSeats=[[main,4.665,1.19],[gallery,5.289,.698]] as const;
const booths=[[gallery,3.216,-11.795],[gallery,2.377,12.58],[bridge,3.113,-1.877],[bridge,3.113,3.167]] as const;

function cruiseLights(kit:ShipKit) {
  const g=kit.part('star-salon-lighting','interior','客舱灯带','Cabin lighting',[0,4,0]);
  const warm=kit.lamp(0xffd89d,1.16), blush=kit.lamp(0xffb67c,.48);
  for(const side of sides) {
    for(const [floor,x,z,length] of [[main,5.93,-1.32,24.2],[gallery,5.93,-1.32,24.2],[bridge,4.91,.76,9.8]]) {
      box(g,warm,[x*side,floor+2.34,z],[.076,.173,length]);
      box(g,blush,[(x-.61)*side,floor+.89,z],[.14,.356,length-.32]);
    }
  }
}

// Through-window silhouettes for the boat ride. Keep the very same window
// stations and door clearances as the inspector, without constructing any
// of the detailed upholstery, stage equipment or bottle and glass meshes.
function rideSalon(kit:ShipKit,m:Salon) {
  const g=kit.part('star-ride-salon','interior','客舱','Passenger cabins',[0,0,0]);
  const seat=new THREE.Shape();
  seat.moveTo(-.177,0);
  seat.lineTo(-.236,.419);
  seat.lineTo(-.162,.856);
  seat.lineTo(-.089,.856);
  seat.lineTo(-.122,.454);
  seat.lineTo(.202,.454);
  seat.lineTo(.158,0);
  seat.closePath();
  const chair=new THREE.ExtrudeGeometry(seat,{depth:.421,bevelEnabled:false}).rotateY(Math.PI/2).translate(-.21,0,0);
  for(const s of sides) {
    for(const [y,x,width] of windowSeats) {
      box(g,m.sea,[s*x,y+.006,0],[width*2,.012,17.192]);
      box(g,m.warm,[s*5.916,y+2.474,-2.04],[.139,.136,22.64]);
      const upper=y===gallery, count=upper?2:4, r=upper?.398:.56;
      for(const z of bays) {
        box(g,m.frame,[s*x,y+.352,z],[.096,.703,.096]);
        rod(g,m.pearl,[s*x,y+.681,z],[s*x,y+.742,z],r,7);
        box(g,m.warm,[s*5.31,y+2.567,z],[.174,.502,.174]);
        for(let i=0;i<count;i++) {
          const t=2*Math.PI*i/count+(upper?0:Math.PI/4);
          const c=mesh(g,upper?m.sea:m.linen,chair);
          c.position.set(s*x+(r+.273)*Math.sin(t),y+.012,z+(r+.273)*Math.cos(t));
          c.rotation.y=t;
        }
      }
    }
    box(g,m.warm,[s*5.027,bridge+2.471,.773],[.139,.136,9.85]);
    for(const [y,x,z] of booths) {
      box(g,m.velvet,[s*(x+1.231),y+.447,z],[.234,.894,2.54]);
      box(g,m.linen,[s*(x+.917),y+.226,z],[.497,.452,2.51]);
      box(g,m.pearl,[s*x,y+.565,z],[.852,.071,.83]);
      box(g,m.walnut,[s*x,y+.269,z],[.174,.538,.174]);
    }
  }
  const rim=new THREE.CylinderGeometry(1,1,.102,16,1,true);
  const underside=new THREE.RingGeometry(.937,1,16).rotateX(Math.PI/2);
  for(let i=-1;i<=1;i++) {
    const lamp=mesh(g,m.warm,rim);
    lamp.position.set(0,bridge-(i===0?1.228:.875),i*5.625);
    lamp.scale.set(i===0?2.44:1.91,1,2.43);
    const bottom=mesh(g,m.warm,underside);
    bottom.position.copy(lamp.position);
    bottom.position.y-=.051;
    bottom.scale.copy(lamp.scale);
    const h=bridge-.18-lamp.position.y;
    for(const s of sides)box(g,m.brass,[s*lamp.scale.x,lamp.position.y+h/2,lamp.position.z],[.032,h,.032]);
  }
  box(g,m.walnut,[0,main+.127,-11.648],[6.762,.254,4.144]);
  box(g,m.teak,[0,main+1.496,-13.649],[6.649,2.614,.318]);
  lightWall(g,m,true);
  box(g,m.teak,[2.024,main+.509,12.612],[.716,1.018,3.537]);
  box(g,m.pearl,[2.024,main+1.054,12.612],[.794,.072,3.597]);
  box(g,m.silk,[3.624,main+1.32,12.612],[.184,2.64,3.597]);
  for(const y of [1.053,1.54,2.027])box(g,m.walnut,[3.411,main+y,12.612],[.264,.049,3.57]);
}

function coves(g:THREE.Group,m:Salon) {
  for(const side of sides) {
    for(const [top,x,z,length] of [[gallery,5.915,-2.04,22.64],[bridge,5.915,-2.04,22.64],
      [sun,5.027,.773,9.85]]) {
      const ceiling=top-.18;
      // The cove stops before the stairwell. Each narrow timber rebate
      // carries a continuous amber strip and separated pendant globes.
      box(g,m.walnut,[side*(x-.193),ceiling-.143,z],[.523,.286,length]);
      box(g,m.warm,[side*x,ceiling-.331,z],[.123,.092,length-.024]);
      box(g,m.brass,[side*x,ceiling-.393,z],[.154,.032,length-.024]);
      for(const station of top===sun?[-2.54,.72,3.98]:bays)
        box(g,m.silk,[side*(x+.071),ceiling-.21,station],[.046,.15,2.71]);
      box(g,m.silk,[side*(x-.693),ceiling-.036,z],[.477,.072,length]);
      for(const station of top===sun?[-2.54,.72,3.98]:bays) {
        const u=side*(x-.693);
        rod(g,m.brass,[u,ceiling-.07,station],[u,ceiling-.415,station],.014,6);
        rod(g,m.brass,[u,ceiling-.341,station],[u,ceiling-.413,station],.056,8);
        ball(g,m.warm,[u,ceiling-.565,station],[.179,.18,.179],10);
      }
    }
    // Narrow supports sit in gaps between window tables. They finish at
    // the gallery underside and leave the centre of the atrium unobstructed.
    for(const z of [-8.7,-2.9,2.9,8.7]) {
      const x=side*3.57;
      rod(g,m.teak,[x,main,z],[x,gallery-.18,z],.113,12);
      for(const y of [main+.036,gallery-.216])
        rod(g,m.brass,[x,y-.036,z],[x,y+.036,z],.141,12);
      for(const sign of sides)box(g,m.amber,[x+sign*.113,main+1.432,z],[.021,2.439,.046]);
    }
  }
  // Short cross strips above the back of the hall never span the stairs.
  for(const y of [gallery,bridge])for(const z of [10.09,12.24,14.43]) {
    box(g,m.pearl,[0,y-.209,z],[7.69,.058,.371]);
    box(g,m.silk,[0,y-.254,z],[7.625,.032,.234]);
  }
}

function chandelier(g:THREE.Group,m:Salon) {
  const ceiling=bridge-.18;
  const band=new THREE.TorusGeometry(1,.027,5,34).rotateX(Math.PI/2);
  for(let i=-1;i<=1;i++) {
    const z=i*5.625, height=ceiling-(i===0?.974:.621);
    const radius=i===0?2.438:1.913;
    const bowl=rod(g,m.silk,[0,ceiling-.057,z],[0,ceiling,z],radius,36);
    bowl.scale.z=2.661;
    for(const [y,r,mat] of [[height,radius,m.brass],[height-.074,radius-.044,m.warm],
      [height-.24,radius*.68,m.amber]] as const) {
      const rim=mesh(g,mat,band);
      rim.position.set(0,y,z);
      rim.scale.set(r,1.5,r/radius*2.43);
    }
    for(let j=0;j<18;j++) {
      const t=j*Math.PI/9;
      if(j%3===0) {
        const u=Math.cos(t)*radius,v=z+2.43*Math.sin(t);
        rod(g,m.brass,[u,ceiling-.051,v],[u,height,v],.012,5);
      }
      const x=Math.cos(t)*.68*radius,w=z+1.653*Math.sin(t);
      const end=height-.412-.133*Math.cos(t*3);
      rod(g,m.brass,[x,j%3===0?ceiling-.054:height-.24,w],[x,end,w],.012,5);
      rod(g,j%3?m.warm:m.silk,[x,end,w],[x,end-.16,w],.031,6);
    }
  }
}

function danceFloor(g:THREE.Group,m:Salon) {
  // A flush dance floor, edged in brass. Keep the main gangway clear
  // through to both aft boarding gates, even with all chairs pulled out.
  slab(g,m.walnut,rounded(3.11,-8.82,8.82,2.174,7),main+.012,.012);
  slab(g,m.brass,rounded(3.025,-8.735,8.735,2.089,7),main+.016,.005);
  slab(g,m.teak,rounded(2.976,-8.686,8.686,2.04,7),main+.019,.004);
  // Short staggered boards, clipped to the quarter-circle ends of the inlay.
  for(let j=-15;j<=15;j++) {
    const x=.189*j;
    const inset=Math.max(0,Math.abs(x)+.094-.936);
    const limit=6.646+Math.sqrt(2.04**2-inset**2);
    for(let i=-2;i<=2;i++) {
      const z=i*3.94+(Math.abs(j)%3-1)*.734;
      const low=Math.max(-limit,z-1.957),high=Math.min(limit,z+1.957);
      if(high<=low)continue;
      const finish=(j*i+2*j+i)%3===0 ? m.teak : (i+j)%2 ? m.ash : m.maple;
      box(g,finish,[x,main+.0195,(low+high)/2],[.185,.001,high-low]);
    }
  }
  const accent=new THREE.RingGeometry(.971,1,64).rotateX(-Math.PI/2);
  for(const r of [1.267,1.418]) {
    const rim=mesh(g,m.brass,accent);
    rim.scale.set(r,1,r);
    rim.position.y=main+.022;
  }
  for(let j=0;j<16;j++) {
    const t=j*Math.PI/8;
    const length=j%2?.439:.792;
    const r=1.181-length/2;
    box(g,j%2?m.walnut:m.brass,[r*Math.sin(t),main+.021,r*Math.cos(t)],
      [.044,.004,length],[0,t,0]);
  }
}

export function buildStarInterior(kit:ShipKit) {
  if(!kit.detail) return cruiseLights(kit);
  const m=salonFinishes(kit);
  if(kit.ride) return rideSalon(kit,m);
  const furniture=fittings(m);
  stage(kit,m,furniture.chair);
  const parquet=kit.part('star-dance-floor','interior','中庭舞池','Atrium dance floor',[0,.71,3.7]);
  danceFloor(parquet,m);
  const lamps=kit.part('star-salon-lighting','interior','舷窗吊灯与灯槽','Window pendants and coves',[0,4.1,0]);
  coves(lamps,m);
  const halo=kit.part('star-atrium-halos','interior','中庭环形吊灯','Atrium chandeliers',[0,7.26,-2]);
  chandelier(halo,m);
  const bar=kit.part('star-cocktail-bar','interior','酒水吧台','Cocktail bar',[3,1.3,5.7]);
  furniture.bar(bar,main);
  const mezzanine=kit.part('star-gallery-booths','interior','回廊卡座','Gallery booths',[0,4.53,-4.9]);
  const lounge=kit.part('star-view-lounge','interior','观景室卡座','Observation lounge seating',[0,8.41,3.17]);
  const screen=kit.part('star-lounge-screen','interior','观景室装饰屏','Lounge feature wall',[0,8.27,-4.9]);
  loungeWall(screen,m);
  for(const s of sides) {
    const lower=s<0
      ? kit.part('star-port-cafe','interior','主厅左舷餐桌','Port dining tables',[-4.67,1.12,0])
      : kit.part('star-starboard-cafe','interior','主厅右舷餐桌','Starboard dining tables',[4.67,1.12,0]);
    const upper=s<0
      ? kit.part('star-port-balcony','interior','左舷观景座','Port gallery seats',[-5.51,4.25,0])
      : kit.part('star-starboard-balcony','interior','右舷观景座','Starboard gallery seats',[5.51,4.25,0]);
    for(const [y,x,half] of windowSeats) {
      const part=y===main?lower:upper;
      const runner=new THREE.Group();
      runner.position.x=x*s;
      part.add(runner);
      slab(runner,m.sea,rounded(half,-8.589,8.589,.451,4),y+.009,.009);
      for(const sign of sides)box(runner,m.linen,[sign*(half-.084),y+.01,0],[.024,.002,16.571]);
      for(const z of bays)furniture.cafe(part,s*x,y+.009,z,part===upper);
    }
    // Gallery opening is x ±3.4, z ±9. Keep the stair wells at |x| ≥4.3
    // clear aft. The bridge partition's door is forward on the starboard side.
    for(const [y,x,z] of booths)furniture.booth(y===bridge?lounge:mezzanine,s*x,y,z,s);
  }
}
