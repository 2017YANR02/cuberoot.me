import * as THREE from 'three';
import { both, seq, pi, type Room } from './space-shanghai-bund-chartered-upper-kit';
import { tallStool,glass,votive } from './space-shanghai-bund-chartered-upper-tables';

// The upper roof lounge at +28.12 is already furnished by charteredRoof.
// These are the two smaller, lower outdoor rooms behind its stone parapet.
function settee(k: Room,x:number,z:number,yaw:number) {
  const { m,face,light }=k;
  const f=face(x,z,yaw);
  f.box(0,.16,0,2.616,.281,.825,m.ash);
  f.box(0,.548,-.367,2.681,.693,.138,m.walnut);
  for(const i of [-1,0,1]) {
    f.box(i*.81,.388,.059,.794,.179,.704,m.silk);
    f.add(new THREE.BoxGeometry(.792,.546,.198).rotateX(.131),i*.81,.638,-.233,m.silk);
  }
  for(const s of both) {
    f.box(s*1.259,.43,.032,.143,.504,.847,m.walnut);
    f.add(new THREE.BoxGeometry(.365,.377,.167).rotateZ(-s*.244).rotateX(.189),s*.942,.672,-.024,m.blue);
    f.box(s*.508,.234,1.041,.147,.4,.404,m.ash);
    glass(k,f.at(s*.454,.47,1.044),true);
  }
  f.box(0,.443,1.04,1.414,.054,.517,m.stone);
  votive(k,f.at(0,.47,1.04));
  light(...f.at(0,.81,1.05),.253);
}

function counter(k: Room,s:number) {
  const x=s*10.291;
  const { m,box }=k;
  box(x,1.056,.579,4.512,.068,.492,m.walnut);
  box(x,1.012,.831,4.481,.036,.026,m.gilt);
  for(const a of [-1,0,1]) {
    box(x+a*2.076,.54,.505,.087,.981,.097,m.ash);
    box(x+a*2.076,.042,.505,.244,.057,.384,m.marble);
    box(x+a*2.076,.998,.552,.157,.063,.383,m.gilt);
  }
  box(x,.266,.702,4.332,.036,.038,m.gilt);
  for(const i of seq(5)) {
    const u=x+(i-2)*.809;
    tallStool(k,u,1.27+(i%2)*.108,.12*(i-2),m.silk);
    if(i%2===0) votive(k,[u,1.09,.464]);
    else glass(k,[u,1.093,.632]);
  }
}

export function diningTerraces(k: Room) {
  const { box,m }=k;
  box(0,-.037,1.425,16.293,.072,2.311,m.deck);
  for(const s of both) {
    box(s*11.366,-.037,2.375,6.439,.072,4.211,m.deck);
    box(s*11.35,.037,.281,6.44,.089,.079,m.walnut);
    for(const j of seq(6))box(s*(8.782+j*1.034),.077,.282,.113,.021,.038,m.opal);
    settee(k,s*13.978,2.235,s*pi/2);
    counter(k,s);
  }
}
