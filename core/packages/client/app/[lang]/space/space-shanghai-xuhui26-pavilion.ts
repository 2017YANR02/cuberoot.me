import { BufferAttribute, type BufferGeometry } from 'three';
import { block, localFace } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { bearing, deck, origin } from './space-shanghai-long-shore-survey';
import { Members } from './space-shanghai-tower-members';

// Upper west elevation of the small building beside the old conveyor.
// Tian Fangfang's oblique view shows the solid end panel and dark inset:
// https://oss.gooood.cn/uploads/2019/04/12-gooood-idea-48.jpg
// The return curves out under the cantilever at the right of photo 3:
// https://whlyj.sh.gov.cn/gqfc/20260727/484ab375060141e790dc96545aeb7393.html
// Match the three north bays of pavilion() on way 793718850. Leave the
// adjacent west door, the external stairs and the east link untouched.
const west = 91.011, at = localFace(west,0,Math.PI/2);
const north = 83.907, south = 90.26;
const low = deck-.008, soffit = 10.093-.317, high = soffit+.009;
const face = .123, back = .023, corner = -.264, insetDepth = .059;
const run = 1.134, rise = .988, spring = soffit-rise;

function facing(stone: Members) {
  const rim = (a: number, b: number, y: number, h: number, d: number) => [
    at(a,y,d),at(b,y,d),at(b,h,d),at(a,h,d),
  ];
  const frame = rim(north,south,low,high,face);
  // A shallow, unmarked recess. The photo does not establish its use.
  const edge = rim(88.896,89.264,deck+1.037,deck+1.394,face);
  const inset = rim(88.921,89.239,deck+1.065,deck+1.366,insetDepth);
  for (let i=0; i<4; i++) {
    const j = (i+1)%4;
    stone.quad(frame[i],frame[j],edge[j],edge[i]);
    stone.quad(edge[i],edge[j],inset[j],inset[i]);
  }
  stone.quad(inset[0],inset[1],inset[2],inset[3]);
  // Close the reveal against the existing glass and corner pier so the
  // wall also reads correctly from the reading tables on the upper floor.
  const cut = north+.112;
  for (const [[x,d],[u,e]] of [
    [[south,face],[south,back]], [[south,back],[cut,back]],
    [[cut,back],[cut,corner]], [[cut,corner],[north,corner]],
  ]) stone.quad(at(x,low,d),at(u,low,e),at(u,high,e),at(x,high,d));
}

function returnWall(stone: Members) {
  // Approximate the cove with a quarter ellipse. The underside springs
  // over two metres above the terrace. Both ends die into the old slabs.
  let x = north, y = spring;
  stone.quad(at(x,low,corner),at(x,low,face),at(x,y,face),at(x,y,corner));
  const segments = 20; // Less than 1 mm of chord error at the longer radius.
  for (let i=1; i<=segments; i++) {
    const angle = Math.PI*.5*i/segments;
    const u = north-run*(1-Math.cos(angle)), h = spring+rise*Math.sin(angle);
    stone.quad(at(x,y,corner),at(x,y,face),at(u,h,face),at(u,h,corner));
    stone.triangle(at(x,y,face),at(north,high,face),at(u,h,face));
    stone.triangle(at(x,y,corner),at(u,h,corner),at(north,high,corner));
    x = u;
    y = h;
  }
}

function finishFacing(geo: BufferGeometry) {
  const p = geo.getAttribute('position'), n = geo.getAttribute('normal');
  const color = new BufferAttribute(new Uint8Array(3*p.count),3,true);
  for (let i=0; i<p.count; i++) {
    const y = p.getY(i), v = p.getZ(i);
    // Only the underside follows the ellipse. Keep the two arrises sharp.
    if (v<=north+.001 && y>=spring-.001 && n.getZ(i)<0 && Math.abs(n.getX(i))<.001) {
      const dy = (spring-y)/(rise*rise), dz = (north-run-v)/(run*run);
      const length = Math.hypot(dy,dz);
      n.setXYZ(i,0,dy/length,dz/length);
    }
    // Shade the sheltered edge and the small inset in the same batch.
    const recessed = Math.abs(west-p.getX(i)-insetDepth)<.001;
    const value = recessed ? .087 : .997-.16*(y-low)/(high-low);
    color.setXYZ(i,value,value,value);
  }
  geo.setAttribute('color',color);
  geo.rotateY(-bearing);
}

export const xuhuiPavilionEaves: ShanghaiSite = {
  key: 'xuhuiPavilionEaves', ways: [], requires: [793718850,'relation/9653742'],
  build(lots, material) {
    const { g, finish, group } = block('Beipiao pavilion eaves',origin,lots,material);
    const stone = new Members(g,finish('Pale facing',0xdedbd2,.04,.796,.061));
    stone.material.vertexColors = true;
    facing(stone);
    returnWall(stone);
    stone.flush(finishFacing);
    return group();
  },
};
