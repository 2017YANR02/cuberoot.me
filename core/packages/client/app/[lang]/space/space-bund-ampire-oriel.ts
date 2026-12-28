import * as THREE from 'three';
import { localFace, type Point } from './space-shanghai-block';
import { east, ends, opening, sequence, type Ampire, type Mat } from './space-bund-ampire-kit';

// Rounded copper oriel on the third floor. The glass is divided along
// radial muntins while the bowl and the head follow turned profiles.
export function oriel({ box, g, m, wall, arch, sash, relief }: Ampire) {
  const base = .177;
  const cap = (profile: Point[], mat: Mat) => {
    const curve = profile.map(([r,y]) => new THREE.Vector2(r,y));
    g.add(new THREE.LatheGeometry(curve, 28, -Math.PI/2, Math.PI), mat, [0,0,base]);
  };
  const at = (t: number, r: number) => localFace(r*Math.sin(t),base+r*Math.cos(t),-t);
  const upper = opening(0,14.386,1.398,2.389,.699,.308);
  wall(east,[[-2.353,9.93],[2.353,9.93],[2.353,19.414],[-2.353,19.414]],[upper]);
  box(east,0,9.257,.123,3.35,1.48,.352,m.stone);
  box(east,0,9.946,.171,3.174,.093,.427,m.grey);
  for (const s of ends) {
    const u=s*1.986;
    box(east,u,9.406,.212,.777,1.342,.476,m.brick);
    box(east,u,9.381,.416,.381,1.236,.162,m.russet);
    box(east,u,9.934,.228,.851,.099,.569,m.clay);
    box(east,u,10.073,.223,.727,.179,.442,m.russet);
    box(east,u,10.191,.226,.794,.105,.539,m.clay);
    g.add(new THREE.SphereGeometry(.186,12,8),m.grey,east(u,10.287,.291));
    box(east,u,10.499,.356,.176,.147,.212,m.dark);
    box(east,u,10.588,.356,.143,.042,.134,m.light);
    box(east,u,13.576,.081,.801,7.055,.391,m.brick);
    box(east,u,16.845,.09,.937,.188,.49,m.grey);
    box(east,u,17.011,.133,1.032,.162,.538,m.stone);
    box(east,u,17.147,.131,1.108,.099,.601,m.cream);
    relief(east,[[u-.566,17.162],[u+.566,17.162],[u,18.113]],-.022,.458,m.stone);
    relief(east,[[u-.381,17.259],[u+.381,17.259],[u,17.924]],.432,.023,m.grey);
    relief(east,[[u-.287,17.302],[u+.287,17.302],[u,17.811]],.453,.043,m.stone);
    relief(east,[[u-.597,17.161],[u-.515,17.161],[u,18.048],[u+.515,17.161],
      [u+.597,17.161],[u,18.202]],.378,.141,m.cream);

    // Flanking corbels under the spring of the bow.
    const r=s*.931;
    box(east,r,9.925,.252,.28,.106,.386,m.cream);
    g.add(new THREE.SphereGeometry(.128,10,7),m.grey,east(r,9.767,.33));
    g.add(new THREE.CylinderGeometry(.088,.031,.187,10),m.stone,east(r,9.638,.336));
    box(east,s*.829,14.732,.03,.09,7.319,.169,m.russet);
    box(east,s*.843,18.574,.042,.257,.841,.236,m.brick);
    box(east,s*.837,18.88,.05,.329,.116,.28,m.clay);
  }
  // Turned pendant below the bowl, clear of the projecting stone apron.
  g.add(new THREE.CylinderGeometry(.095,.022,.181,12),m.grey,east(0,8.906,.337));
  g.add(new THREE.SphereGeometry(.172,14,8).scale(1,.76,.881),m.stone,east(0,9.047,.342));
  g.add(new THREE.CylinderGeometry(.209,.182,.064,14),m.grey,east(0,9.15,.332));
  g.add(new THREE.CylinderGeometry(.106,.153,.102,14),m.stone,east(0,9.231,.32));
  cap([[.119,9.247],[.206,9.303],[.48,9.41],[.728,9.568],
    [.758,9.614],[.777,9.644],[.786,9.702]],m.grey);
  cap([[.768,9.68],[.816,9.733],[.831,10.115],[.876,10.172]],m.brick);
  cap([[.754,9.601],[.82,9.644],[.819,9.698],[.768,9.724]],m.cream);
  cap([[.836,10.104],[.927,10.171],[.928,10.243],[.84,10.27],[.782,10.277]],m.cream);
  cap([[.791,10.256],[.834,10.287],[.845,10.343],[.777,10.389],[.777,10.442]],m.copper);

  const panes = 6, angle = Math.PI/panes;
  const pitch = 2*.766*Math.sin(angle/2);
  for (const i of sequence(panes)) {
    const f=at((i+.5)*angle-Math.PI/2,.764*Math.cos(angle/2));
    box(f,0,11.439,-.015,pitch+.017,2.21,.041,i<3?m.amber:m.blue);
    box(f,0,11.185,.023,pitch,.032,.053,m.timber);
    box(f,0,12.184,.034,pitch,.034,.042,m.timber);
  }
  for (const i of sequence(panes+1)) {
    const f = at(i*angle-Math.PI/2,.772);
    box(f,0,11.434,.007,i%2===0?.084:.039,2.28,.081,m.copper);
    box(f,0,11.454,.052,.026,2.148,.029,m.timber);
  }
  cap([[.721,11.815],[.851,11.847],[.849,11.941],[.766,11.963]],m.copper);
  cap([[.741,12.486],[.869,12.507],[.882,12.594],[.791,12.653],[.793,13.119],
    [.823,13.188],[.817,13.474],[.879,13.582],[.939,13.681],[.942,13.753],[.706,13.816]],m.copper);
  for (const y of [12.606,13.103,13.169,13.494]) {
    const r=y<13.14?.809:.849;
    cap([[r-.02,y-.041],[r+.028,y-.009],[r+.029,y+.022],[r-.025,y+.05]],m.dark);
  }
  // Cast foliate strip between the two beads of the copper drum.
  for (const y of [12.683,13.058])
    cap([[.783,y-.024],[.806,y-.014],[.81,y+.008],[.785,y+.019]],m.copper);
  for (const i of sequence(9)) {
    const a = (i-4)*Math.PI/9, f=at(a,.799);
    for (const s of ends) {
      const leaf = new THREE.TorusGeometry(.079,.014,4,10).scale(.823,1.238,1)
        .rotateZ(s*.693).rotateY(a);
      g.add(leaf,m.dark,f(s*.057,12.878,.008));
    }
    relief(f,[[0,12.708],[-.028,12.786],[-.083,12.806],[-.094,12.851],[-.037,12.833],
      [-.018,12.888],[-.044,12.965],[0,13.024],[.044,12.965],[.018,12.888],
      [.037,12.833],[.094,12.851],[.083,12.806],[.028,12.786]],.004,.032,m.copper);
    g.add(new THREE.SphereGeometry(.037,7,5),m.copper,f(0,12.872,.033));
  }
  for (const i of sequence(17)) box(at((i-8)*Math.PI/17,.893),0,13.598,.009,.083,.123,.108,m.dark);
  const lid: Point[] = sequence(25).map(i=>{
    const t=(i-12)*Math.PI/24;
    return [.867*Math.sin(t),base+.867*Math.cos(t)];
  });
  g.extrude({points:lid},13.78,.068,m.dark);
  box(east,0,13.826,.088,1.758,.107,.218,m.copper);

  sash(east,upper,m.blue,2,2,true);
  arch(east,upper,.018,.126,-.014,.069,m.clay,21);
  box(east,0,14.33,.066,1.597,.118,.278,m.grey);
  box(east,0,14.405,.068,1.62,.047,.302,m.cream);
  // Long tapered brick rays over the round-headed attic sash.
  for (const i of sequence(11)) {
    const u=i-5, a=.086*u;
    const lo=16.077+.853*Math.cos(a);
    const x=.853*Math.sin(a);
    relief(east,[[x-.031,lo],[x+.031,lo],[u*.141+.061,18.039],[u*.141-.061,18.039]],.007,.025,
      i%3===1?m.fired:m.clay);
  }
  box(east,0,18.069,.031,1.571,.093,.221,m.russet);
  box(east,0,18.893,.047,4.676,.113,.223,m.fired);
  for (const i of sequence(22))
    box(east,(i-10.5)*.206,19.049,.112,.093,.184,.151,m.clay);
  box(east,0,19.158,.055,4.732,.116,.326,m.clay);
  box(east,0,19.32,.074,4.812,.217,.453,m.russet);
  box(east,0,19.504,.063,4.939,.163,.609,m.clay);
  box(east,0,19.627,.07,5.014,.094,.72,m.stone);
  box(east,0,19.7,.053,5.021,.064,.776,m.dark);
}
