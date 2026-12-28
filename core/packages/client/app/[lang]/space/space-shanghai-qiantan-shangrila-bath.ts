import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { Face, Plan } from './space-shanghai-block';
import { oval, pair, pi, tools, type Finish, type ShangriLa } from './space-shanghai-qiantan-shangrila-kit';

// A continuous ceramic lip returns into the bowl. The small drain in the
// bottom is a fitting, not a second plane across the water opening.
function fixtures(k: ShangriLa, f: Face) {
  const {m}=k,{solid}=tools(k,f);
  function glaze(pos: Vec3, points: Plan, stretch: number, mat: Finish=m.cotton) {
    const geo=new THREE.LatheGeometry(points.map(([x,y])=>new THREE.Vector2(x,y)),32);
    solid(mat,pos,geo.scale(1,1,stretch));
  }
  function bent(points: Vec3[],r=.012, mat: Finish=m.chrome) {
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    solid(mat,[0,0,0],new THREE.TubeGeometry(curve,14,r,6,false));
  }
  return {glaze,bent};
}

function basin(k: ShangriLa, f: Face) {
  const {m}=k,{box,plate,drum,rod,solid}=tools(k,f),{glaze,bent}=fixtures(k,f);
  const centers=[5.41,6.31];
  box(m.walnut,[.32,.479,5.86],[.483,.336,1.927]);
  box(m.marble,[.113,.931,5.86],[.068,.208,1.971]);
  const rim:Plan=[[.082,4.87],[.643,4.87],[.643,6.85],[.082,6.85]];
  plate(m.marble,rim,.878,.073,centers.map(z=>oval(.418,z,.157,.224,32)));
  for (const z of centers) {
    glaze([.418,.683,z],[[.023,.018],[.077,.027],[.112,.061],[.138,.117],[.158,.192],[.171,.187],[.165,.118],[.112,.004],[.021,.004]].reverse() as Plan,1.427);
    drum(m.chrome,[.418,.707,z],.028,.011,.028,14);
    box(m.walnut,[.592,.704,z],[.053,.2,.892]);
    box(m.oak,[.615,.674,z],[.031,.181,.834]);
    rod(m.chrome,[.656,.664,z-.222],[.656,.664,z+.222],.015,true);
    for (const s of pair) {
      rod(m.chrome,[.619,.664,z+.22*s],[.657,.664,z+.22*s],.014);
      drum(m.chrome,[.214,.921,z+.134*s],.022,.093,.033,12);
      rod(m.chrome,[.214,.965,z+.134*s-.041],[.214,.965,z+.134*s+.041],.017,true);
    }
    bent([[.212,.882,z],[.212,.968,z],[.241,1.016,z],[.332,1.026,z],[.393,1.014,z],[.405,.978,z]],.017);
    drum(m.chrome,[.212,.891,z],.035,.029,.041,12);
  }
  box(m.dark,[.161,1.556,5.86],[.063,1.135,2.074]);
  box(m.mirror,[.204,1.552,5.86],[.028,1.082,1.923]);
  for(const z of [4.916,6.804]) box(m.light,[.224,1.552,z],[.015,1.075,.058]);
  // Hinged shaving mirror, woven basket and a pair of folded towels.
  rod(m.chrome,[.193,1.489,6.631],[.306,1.489,6.632],.019,true);
  rod(m.chrome,[.306,1.489,6.632],[.424,1.522,6.536],.017,true);
  solid(m.chrome,[.43,1.522,6.536],new THREE.CylinderGeometry(.12,.12,.027,20).rotateZ(pi/2).rotateY(.291));
  solid(m.mirror,[.449,1.522,6.53],new THREE.CylinderGeometry(.108,.108,.014,20).rotateZ(pi/2).rotateY(.291));
  box(m.dark,[.402,.147,5.189],[.331,.283,.45],.036);
  for(let j=0;j<6;j++)box(m.walnut,[.571,.052+.036*j,5.189],[.011,.013,.422]);
  for(let j=0;j<2;j++)box(m.cotton,[.412,.141+.075*j,6.322],[.314,.079,.437],.032);
  box(m.ivory,[.396,.893,5.856],[.249,.031,.257],.01);
  drum(m.sage,[.355,.949,5.857],.04,.096,.048,12);
  rod(m.chrome,[.355,1.002,5.857],[.355,1.047,5.857],.016);
  rod(m.chrome,[.355,1.047,5.857],[.414,1.047,5.857],.015);
}

function tub(k: ShangriLa,f: Face) {
  const {m}=k,{box,drum,rod,solid}=tools(k,f),{glaze,bent}=fixtures(k,f);
  glaze([1.911,.024,5.729],[[.023,.018],[.291,.018],[.337,.066],[.378,.214],[.427,.507],
    [.431,.551],[.425,.57],[.395,.573],[.378,.563],[.339,.316],[.301,.153],[.268,.121],[.222,.101],[.023,.101]],1.947);
  drum(m.chrome,[1.911,.126,5.729],.029,.018,.031,14);
  box(m.chrome,[2.268,.491,5.664],[.016,.028,.163]);
  // Ivory bath pillow and timber bridge across one end of the tub.
  box(m.cotton,[1.906,.565,6.44],[.379,.117,.146],.048);
  box(m.walnut,[1.905,.616,6.132],[.849,.035,.16],.013);
  box(m.sage,[1.846,.645,6.135],[.079,.042,.074],.012);
  for(const x of [1.635,2.175])box(m.champagne,[x,.638,6.132],[.011,.013,.13]);
  bent([[2.202,.043,6.423],[2.202,.571,6.423],[2.196,.7,6.413],[2.122,.754,6.361],
    [2.011,.754,6.271],[1.991,.705,6.262]],.018);
  for (const z of [6.356,6.438]) {
    drum(m.chrome,[2.21,.628,z],.024,.051,.028,10);
    rod(m.chrome,[2.174,.656,z],[2.263,.656,z],.017,true);
  }
  bent([[2.201,.589,6.4],[2.26,.414,6.478],[2.192,.241,6.519],[2.12,.352,6.506],[2.123,.634,6.492]],.009);
  rod(m.chrome,[2.123,.636,6.492],[2.099,.804,6.48],.031,true);
  solid(m.chrome,[2.098,.816,6.476],new THREE.CylinderGeometry(.039,.044,.027,12).rotateX(.87));
  box(m.cotton,[1.008,.029,5.743],[.585,.024,1.112],.009);
  for (const z of [5.33,6.155])box(m.fabric,[1.008,.044,z],[.527,.009,.018]);
}

function wetRoom(k: ShangriLa,f: Face) {
  const {m}=k, {box,drum,rod,orb,solid}=tools(k,f), {glaze,bent}=fixtures(k,f);
  // Shared full-height privacy divider. Both compartments keep a physical
  // entry on the side facing the vanity.
  box(m.marble,[1.23,1.325,7.539],[.082,2.648,1.307]);
  box(m.marble,[1.224,1.329,8.131],[2.29,2.648,.078]);
  box(m.dark,[2.348,1.335,7.54],[.081,2.665,1.256]);
  box(m.clear,[.281,1.168,6.912],[.363,2.294,.022]);
  box(m.clear,[2.19,1.168,6.912],[.302,2.294,.022]);
  for(const u of [.467,2.042]) {
    box(m.chrome,[u,1.152,6.915],[.019,2.283,.023]);
    rod(m.chrome,[u,1.014,6.879],[u,1.304,6.879],.018,true);
  }
  box(m.chrome,[1.242,2.326,6.915],[2.281,.042,.037]);
  box(m.chrome,[1.242,.035,6.911],[2.281,.033,.039]);
  drum(m.chrome,[.643,2.444,7.577],.022,.456,.021,10);
  drum(m.chrome,[.643,2.165,7.577],.195,.064,.219,20);
  drum(m.dark,[.643,2.131,7.577],.182,.012,.182,18);
  for(let i=0;i<19;i++) {
    const r=.159*Math.sqrt(i/19),a=i*2.397;
    drum(m.chrome,[.643+r*Math.cos(a),2.121,7.577+r*Math.sin(a)],.005,.011,.005,6);
  }
  rod(m.chrome,[.087,1.104,7.761],[.087,1.969,7.761],.025,true);
  solid(m.chrome,[.143,1.093,7.683],new THREE.CylinderGeometry(.091,.094,.103,15).rotateZ(pi/2));
  bent([[.172,1.081,7.686],[.223,.761,7.617],[.235,.614,7.459],[.176,.796,7.348],[.169,1.507,7.449]],.011);
  rod(m.chrome,[.169,1.507,7.449],[.267,1.658,7.482],.032,true);
  solid(m.chrome,[.278,1.671,7.484],new THREE.CylinderGeometry(.053,.052,.039,12).rotateZ(-1.088));
  box(m.metal,[.629,.032,7.975],[.884,.017,.083]);
  for (let i=0;i<19;i++)box(m.chrome,[.243+.042*i,.042,7.975],[.017,.007,.071]);
  glaze([1.786,.015,7.661],[[.042,.017],[.147,.015],[.155,.118],[.193,.31],[.197,.354],[.183,.376],[.149,.375],[.139,.312],[.037,.291]],1.711);
  orb(m.cotton,[1.786,.417,7.637],[.208,.057,.343],16);
  box(m.cotton,[1.786,.458,7.894],[.367,.124,.206],.053);
  box(m.metal,[2.29,1.281,7.689],[.067,.21,.329],.037);
  for (let i=0;i<4;i++) box(m.ivory,[2.251,1.283,7.58+i*.067],[.013,.092,.033]);
  for (const z of [5.428,5.971]) rod(m.chrome,[2.328,1.168,z],[2.328,1.891,z],.02,true);
  for(let i=0;i<5;i++) rod(m.chrome,[2.328,1.182+.173*i,5.425],[2.328,1.182+.173*i,5.979],.019,true);
  box(m.cotton,[2.298,1.451,5.694],[.045,.499,.336],.02);
}

export function bathroom(k: ShangriLa,f:Face) {
  const {m}=k,{box,drum}=tools(k,f);
  box(m.stone,[1.251,.003,6.458],[2.347,.034,3.516]);
  box(m.marble,[2.413,1.337,6.461],[.087,2.673,3.584]);
  box(m.marble,[.099,1.335,6.456],[.05,2.66,3.49]);
  box(m.marble,[1.208,2.555,4.731],[2.32,.337,.13]);
  for(const [x,w] of [[.333,.476],[1.982,.847]]) {
    box(m.dark,[x,1.211,4.726],[w+.044,2.419,.103]);
    box(m.fabric,[x,1.225,4.73],[w-.036,2.28,.127]);
    for(let j=0;j<31;j++)box(m.ivory,[x,.121+.072*j,4.802],[w-.064,.021,.017]);
  }
  for (const z of [4.83,7.97])box(m.light,[1.223,2.617,z],[2.188,.067,.086]);
  for (const z of [5.65,7.54]) drum(m.light,[1.164,2.654,z],.065,.04,.063,11);
  basin(k,f);
  tub(k,f);
  wetRoom(k,f);
}
