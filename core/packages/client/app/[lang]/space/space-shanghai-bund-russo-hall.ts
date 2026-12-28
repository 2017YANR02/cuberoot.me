import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Face, Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bay, centre, courtKit, east, ellipse, floor, frame, half, loop, lower, outer, pair, pi, rear, rim,
  second, shift, side, spin, third, wall, west, type Court } from './space-shanghai-bund-russo-hall-kit';
import { artGlass } from './space-shanghai-bund-russo-hall-glass';
import { grandStair } from './space-shanghai-bund-russo-hall-stair';
import { bowl, sconce } from './space-shanghai-bund-russo-hall-lights';
import { frenchDoor, shaft, wainscot } from './space-shanghai-bund-russo-hall-trim';
import { vestibule } from './space-shanghai-bund-russo-hall-porch';

// The original floor tiles were once kept on the east side of the court.
// Model a small reproduction using the inset photographed in the lift.
function ceramic(k:Court,f:Face) {
  const {m,sheet,leaf,line,fan}=k;
  for(const [w,z,mat] of [[.919,.009,m.nero],[.891,.011,m.biscuit],[.853,.012,m.ruby],
    [.624,.014,m.nero],[.561,.016,m.biscuit]] as const)sheet(f,0,0,z,w,w,mat);
  fan(f,0,0,.017,ellipse(0,0,.262,.262,24),m.ruby);
  line(f,ellipse(0,0,.233,.233,24),.018,.014,m.biscuit);
  for(let i=0;i<8;i++){
    const b=spin(f,pi*i/4);
    leaf(b,[0,.026],[0,i%2?.156:.221],.062,.02,i%2?m.amber:m.biscuit,.002);
  }
  for(let i=0;i<4;i++){
    const b=spin(f,pi*i/2);
    for(const u of [-.367,-.183,0,.183]){
      for(const s of pair)leaf(b,[u,.369],[u+s*.073,.412],.044,.014,m.biscuit,.003);
      fan(b,u,.365,.017,ellipse(u,.365,.027,.027,6),m.nero);
    }
  }
  fan(f,0,0,.023,ellipse(0,0,.064,.064,8),m.nero);
}

function gallery(k:Court) {
  const {m,g,part,box,line,sheet,leaf}=k;
  const ring=frame(0,centre,2*wall,2*wall);
  g.extrude({points:ring,holes:[frame(0,(lower+rear)/2,2*outer,rear-lower)]},second-.318,.318,m.cream);
  g.extrude({points:ring,holes:[frame(0,centre,2*rim-.117,2*rim-.117)]},9.126,third-9.126,m.chalk);
  for(const s of pair){
    // The western end of the stairwell is the marble return seen from
    // the upper gallery. The ornamental panels stop at the half landing.
    box(s*(outer+.159),(half+second)/2,(lower+rear)/2,.318,second-half-.014,rear-lower,m.cream);
    const returnWall=side(s*outer,(lower+rear)/2);
    for(const u of [-2.366,0,2.366]){
      wainscot(k,shift(returnWall,u,half+.158),2.279,1.727);
    }
    sheet(returnWall,s*2.366,half+1.091,.064,1.017,.597,m.dark);
    box(s*(outer-.081),half-.965,(lower+rear)/2,.197,2.245,rear-lower,m.cream);
  }
  box(0,(half+second-.072)/2,rear+.134,2*outer,.072+second-half,.268,m.cream);
  // Close the soffit at the east bridge and the space under both flights.
  box(0,3.945,lower-.041,4.216,.63,.142,m.chalk);
  box(0,3.739,lower+.037,4.232,.067,.108,m.putty);
  box(0,4.113,lower+.041,4.219,.053,.127,m.cream);
  box(0,-.109,(lower+rear)/2,2*outer,.212,rear-lower,m.cream);
  box(0,1.016,rear-.05,2*outer,2.191,.181,m.putty);
  const back=west(rear);
  for(const x of [-3,0,3])wainscot(k,shift(back,x,half+.166),2.818,1.732,true);
  for(const x of [-rim,rim]){
    for(const d of [-rim,-bay/2,bay/2,rim])shaft(k,x,centre+d,second,8.608-second);
    for(const d of [-rim,rim])shaft(k,x/3,centre+d,second,8.608-second);
  }
  const paving=floor(second+.004);
  for(const r of [5.261,7.089]){
    const f=loop(frame(0,0,2*r,2*r));
    line(paving,f,0,.231,m.nero);
    line(paving,f,.002,.111,m.cream);
    line(paving,f,.004,.034,m.nero);
  }
  for(const x of [-1,0,1])for(const z of [-1,0,1]) {
    if(!x&&!z)continue;
    const w=x?1.64:10.471,h=z?1.64:10.471;
    const across=x*6.179,d=z*6.179;
    const n=x?1:5,b=z?1:5;
    for(let i=0;i<n;i++)for(let j=0;j<b;j++){
      const u=across+w*((i+.5)/n-.5),v=d+h*((j+.5)/b-.5);
      const a=.457*w/n,r=.457*h/b;
      line(paving,[[u+a,v],[u,v+r],[u-a,v],[u,v-r],[u+a,v]],.007,.058,m.ochre);
      if(x===0&&z===1&&i===2)ceramic(k,spin(shift(paving,u,v),pi/4));
      else for(const s of pair)leaf(paving,[u,v],[u+s*.19,v+s*.19],.049,.008,m.amber);
    }
  }
  // Centre row of piers and stone bases on either side of the light well.
  for(const [i,f] of [east(centre-wall),west(centre+wall),side(wall),side(-wall)].entries()){
    const row=shift(f,0,second);
    part(row,0,2.479,-.109,2*wall+.284,5.012,.217,m.putty);
    for(const x of [-bay,0,bay]){
      const opening=shift(row,x);
      if(i>=2&&x!==0){
        wainscot(k,shift(opening,0,.105),2.219,2.543);
        part(opening,0,3.462,.009,2.648,1.284,.093,m.cream);
        line(opening,loop(frame(0,3.462,2.47,1.111)),.066,.053,m.putty);
        for(const s of pair){
          leaf(opening,[0,3.106],[s*1.07,3.72],.146,.073,m.putty,.112);
          leaf(opening,[s*.167,3.447],[s*.351,3.916],.081,.092,m.chalk,.075);
        }
      }else frenchDoor(k,opening,1.094,2.592,i<2);
    }
    for(const s of pair){
      // All four corners return with a narrower, dark doorway, as seen
      // past the last pair of white shafts in the restoration photographs.
      const f=shift(row,s*6.265);
      if(i>=2)frenchDoor(k,f,.819,2.593,false);
      else wainscot(k,shift(f,0,.133),1.866,2.537,true);
      for(const a of [1.62,4.86]){
        const pier=shift(row,s*a);
        part(pier,0,1.309,.068,.659,2.618,.184,m.cream);
        part(pier,0,2.58,.149,.757,.139,.275,m.chalk);
        part(pier,0,.078,.107,.741,.156,.241,m.nero);
        part(pier,0,3.447,.058,.313,1.621,.168,m.chalk);
        part(pier,0,4.204,.095,.471,.114,.209,m.cream);
        wainscot(k,shift(pier,0,.159,.157),.55,2.331,i<2);
        sconce(k,shift(pier,0,0,.197),1.831);
      }
    }
    for(const [y,z,w,h] of [[2.562,.018,.086,.162],[4.19,.044,.118,.181],[4.347,.078,.148,.226],
      [4.661,.146,.246,.376],[4.78,.228,.125,.397]])part(row,0,y,z,2*wall,w,h,m.chalk);
  }
  const columns:Face[]=[east(centre-rim),west(centre+rim),side(rim),side(-rim)];
  for(const f of columns){
    // The architrave, triglyph strip and cornice are three distinct bands.
    part(f,0,9.162,-.011,9.811,1.148,.51,m.chalk);
    for(const [y,z,h,t,mat] of [[8.631,0,.123,.614,m.cream],[8.773,.083,.092,.541,m.chalk],
      [8.878,.113,.041,.528,m.putty],[9.378,.097,.043,.489,m.putty],[9.437,.126,.075,.542,m.chalk],
      [9.611,.156,.113,.636,m.cream],[9.68,.183,.071,.694,m.chalk]] as const)
      part(f,0,y,z,9.659,h,t,mat);
    for(let i=-6;i<=6;i++){
      const x=i*.702;
      line(f,loop(frame(x,9.125,.415,.313)),.26,.032,m.putty);
      for(const s of pair)sheet(f,x+s*.273,9.125,.263,.024,.409,m.putty);
      if(i===6)continue;
      part(f,x+.351,9.117,.284,.199,.491,.091,m.chalk);
      for(const dx of [-.056,0,.056])sheet(f,x+.351+dx,9.119,.331,.023,.31,m.putty);
    }
    for(let j=0;j<35;j++)k.dentil(f,(j-17)*.258,9.513,.356,.139,.082,.117,m.chalk);
    for(const x of [-bay,0,bay]){
      const [u,,d]=f(x,0,-1.27);
      bowl(k,u,d,7.837,9.122,.421);
    }
    for(const x of [-rim,-bay/2,bay/2,rim]){
      part(f,x,8.854,-1.427,.299,.541,2.35,m.chalk);
      part(f,x,8.589,-1.433,.379,.082,2.396,m.cream);
    }
  }
  for(const x of pair)for(const d of pair)bowl(k,x*6.116,centre+d*6.116,7.833,9.119,.369);
}

// The stair hall inside way/178405875 sits under the existing square roof
// monitor. Preserve all four elevations and the separate No. 15A parcel.
export function bundRussoHall(lots:Lot,material:MaterialFactory,font:Font) {
  const k=courtKit(lots,material,font);
  vestibule(k);
  grandStair(k);
  gallery(k);
  artGlass(k);
  return k.ready();
}
