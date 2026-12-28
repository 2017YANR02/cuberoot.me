import type { Font } from 'three/addons/loaders/FontLoader.js';
import { wordmark, type Face } from './space-shanghai-block';
import { frame, type TrueLightRooms } from './space-shanghai-zhenguang-explore-kit';

// The restoration account describes a terrazzo hall with decorative
// border tiles. The arrangement behind the vestibule, elevator reveals
// and light fittings are an approximate fit to the surviving shell.
export function eastHall(room: TrueLightRooms, font: Font) {
  const { portal: entry, floor: f, g, m, box, top, quad, post, rect, stud } = room;
  box(f,5.207,.021,8.944,6.526,.112,4.211,m.terrazzo);
  box(f,5.225,3.038,8.943,6.548,.065,4.238,m.limestone);
  box(f,5.245,1.542,6.823,6.467,3.076,.084,m.limestone);
  box(f,5.254,1.548,11.046,6.538,3.073,.102,m.limestone);
  box(f,8.461,1.55,8.951,.131,3.076,4.209,m.terrazzo);

  // Fit the inner doors to the existing narrow opening in the second
  // frame. The old five-step architrave and its two wall lights stay.
  for (const s of [-1,1]) {
    box(entry,s*1.438,1.504,-2.033,1.362,2.997,.201,m.limestone);
    box(entry,s*.698,1.533,-1.989,.235,2.941,.157,m.terrazzo);
    box(entry,s*.561,1.52,-1.916,.046,2.912,.058,m.bronze);
    const inner = frame(entry,s*.556,-1.938,s*1.447);
    box(inner,-s*.264,.143,0,.515,.093,.047,m.bronze);
    box(inner,-s*.264,2.168,0,.513,.054,.041,m.bronze);
    for (const u of [-s*.013,-s*.522]) box(inner,u,1.147,0,.025,2.074,.044,m.bronze);
    rect(inner,-s*.264-.249,-s*.264+.249,.175,2.159,0,m.glass);
    for (const side of [-1,1]) {
      box(inner,-s*.459,1.137,side*.081,.023,.487,.026,m.brass);
      for (const y of [.928,1.347]) box(inner,-s*.459,y,side*.049,.018,.021,.085,m.brass);
    }
    for (const y of [.294,1.154,1.981]) post(inner,0,y,0,.018,.111,m.brass,7);
  }
  box(entry,0,.077,-1.932,1.197,.019,.216,m.nickel);
  rect(entry,-.554,.554,2.256,2.936,-1.934,m.glass);
  box(entry,0,2.957,-1.936,1.167,.049,.064,m.bronze);
  box(entry,0,2.268,-1.923,1.158,.051,.072,m.bronze);
  for (const x of [-.359,-.323,.323,.359]) box(entry,x,2.603,-1.915,.012,.635,.023,m.brass);

  // Thin brass dividers, ivory lozenges and a charcoal key line.
  function mosaic(edge: Face, length: number, cells: number) {
    const half = length/2, pitch = length/cells;
    top(edge,-half,half,-.113,.113,.079,m.pepper);
    for (const sign of [-1,1]) {
      const offset = sign*.082;
      top(edge,-half,half,offset-.009,offset+.009,.081,m.brass);
      top(edge,-half,half,offset-.021,offset-.014,.081,m.salt);
    }
    for (let i=0; i<cells; i++) {
      const x = -half+(i+.5)*pitch, a = pitch*.461;
      quad(m.salt,edge(x-a,.081,0),edge(x,.081,.052),edge(x+a,.081,0),edge(x,.081,-.052));
      quad(i%3===1 ? m.bronze : m.old,edge(x-.036,.083,0),edge(x,.083,.032),
        edge(x+.036,.083,0),edge(x,.083,-.032));
    }
  }
  for (const n of [7.188,10.663]) mosaic(frame(f,5.219,n),5.595,27);
  for (const x of [2.535,7.903]) mosaic(frame(f,x,8.926,Math.PI/2),3.244,16);

  // Coved skirting, successive plaster cornices and paired sconces.
  function sideWall(wall: Face, north: boolean) {
    box(wall,0,.198,.036,6.303,.262,.081,m.terrazzo);
    box(wall,0,.339,.048,6.289,.027,.041,m.bronze);
    for (let i=0; i<4; i++) {
      const a = i*Math.PI/8, b = (i+1)*Math.PI/8;
      const corner = (x: number,t: number) => wall(x,.143-.064*Math.sin(t),.141-.064*Math.cos(t));
      quad(m.terrazzo,corner(-3.15,b),corner(3.15,b),corner(3.15,a),corner(-3.15,a));
    }
    box(wall,0,1.237,.023,6.306,.041,.058,m.terrazzo);
    box(wall,0,1.268,.034,6.304,.01,.041,m.brass);
    for (let i=0; i<3; i++)
      box(wall,0,2.763+i*.087,.049+i*.029,6.318,.089,.102+i*.065,m.limestone);
    for (const x of [-2.815,-1.093,1.093,2.815]) {
      box(wall,x,1.558,.071,.196,2.791,.147,m.terrazzo);
      for (const s of [-1,1]) {
        box(wall,x+s*.108,1.561,.049,.03,2.788,.081,m.salt);
        box(wall,x+s*.072,1.566,.154,.014,2.781,.024,m.brass);
      }
      box(wall,x,.221,.114,.245,.296,.15,m.pepper);
      box(wall,x,2.719,.126,.298,.091,.193,m.salt);
    }
    for (const x of [-1.893,1.893]) {
      box(wall,x,1.966,.027,.211,.689,.064,m.bronze);
      box(wall,x,1.968,.082,.061,.661,.111,m.brass);
      post(wall,x,1.978,.171,.067,.514,m.opal,14);
      for (const y of [1.706,2.253]) {
        post(wall,x,y,.17,.085,.053,m.bronze,12);
        post(wall,x,y-.006,.171,.089,.012,m.brass,12);
      }
      for (const d of [-.044,0,.044]) box(wall,x+d,1.975,.235,.009,.511,.011,m.brass);
    }
    if (north) {
      // Closed side door towards the stair side of the building.
      box(wall,0,1.217,.04,1.351,2.286,.101,m.bronze);
      box(wall,0,1.216,.098,1.201,2.207,.037,m.pepper);
      box(wall,0,1.205,.134,1.131,2.143,.043,m.steel);
      for (const s of [-1,1]) {
        box(wall,s*.512,1.208,.158,.019,2.041,.011,m.brass);
        box(wall,0,1.208+s*1.017,.159,1.008,.021,.011,m.brass);
      }
      box(wall,-.412,1.159,.175,.089,.26,.039,m.bronze);
      stud(wall,-.412,1.196,.211,.025,.07,m.brass);
      box(wall,-.346,1.196,.245,.164,.024,.019,m.brass);
    }
  }
  sideWall(frame(f,5.23,6.862),false);
  sideWall(frame(f,5.23,10.991,Math.PI),true);

  // Lift cars are behind closed leaves. Show only the visible frame,
  // sill tracks and the hall buttons without implying access upstairs.
  const back = frame(f,8.392,8.926,Math.PI/2);
  for (const s of [-1,1]) {
    const u = s*.923;
    box(back,u,1.262,.065,1.487,2.392,.15,m.pepper);
    for (const side of [-1,1]) {
      const x = u+side*.302;
      box(back,x,1.219,.154,.598,2.237,.062,m.steel);
      box(back,x+side*.283,1.22,.188,.011,2.224,.014,m.nickel);
      for (let j=0; j<3; j++)
        box(back,u+side*(.631+.049*j),1.247,.172-j*.021,.044,2.343,.102,
          j===0 ? m.brass : j===1 ? m.bronze : m.terrazzo);
    }
    for (let j=0; j<3; j++)
      box(back,u,2.36+.046*j,.172-.023*j,1.219+.1*j,.043,.1,j===1 ? m.brass : m.bronze);
    box(back,u,.09,.207,1.228,.022,.199,m.nickel);
    for (const d of [.196,.241,.28]) box(back,u,.102,d,1.21,.006,.007,m.pepper);
    box(back,u,2.562,.044,.378,.165,.095,m.bronze);
    rect(back,u-.143,u+.143,2.498,2.625,.095,m.black);
    wordmark(g,back,font,'1',[u-.034,2.561,.098],.066,.077,m.opal,{ depth:.005, weight:0, curveSegments:2 });
    quad(m.cove,back(u+.031,2.543,.099),back(u+.092,2.543,.099),back(u+.061,2.591,.099));
  }
  box(back,0,1.211,.046,.169,.524,.099,m.bronze);
  box(back,0,1.212,.095,.139,.464,.011,m.black);
  for (const y of [1.139,1.283]) {
    stud(back,0,y,.112,.047,.026,m.brass,14);
    stud(back,0,y,.127,.034,.021,y>1.2 ? m.opal : m.steel,14);
  }

  for (const x of [3.868,6.601]) {
    post(f,x,2.969,8.928,.483,.091,m.salt,8);
    post(f,x,2.913,8.928,.367,.054,m.brass,8);
    post(f,x,2.876,8.928,.294,.039,m.bronze,8);
    post(f,x,2.782,8.928,.245,.153,m.opal,8);
    post(f,x,2.695,8.928,.254,.026,m.brass,8);
    post(f,x,2.667,8.928,.173,.031,m.opal,8);
    for (let i=0; i<8; i++) {
      const a = i*Math.PI/4;
      post(f,x+.243*Math.sin(a),2.781,8.928+.243*Math.cos(a),.011,.167,m.bronze,6);
    }
  }
}
