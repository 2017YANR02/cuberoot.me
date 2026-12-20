// The gallery, transparent desktop films and articulated parts share one studio.
import { ExtrudeGeometry, ImageLoader, Mesh, SphereGeometry, SRGBColorSpace, WebGLRenderer } from 'three';
import { headphoneCup } from '../../lib/rootbeast3d/daily';
import { paint, type Rig } from '../../lib/rootbeast3d/rig';
import { b2Angle, shell } from '../../lib/rootbeast3d/b2';
import { tiles } from '../../lib/rootbeast3d/tiles';
import { buildScene } from '../../lib/rootbeast3d/scene';
import { PEEK } from '../../lib/deskpet-bottom-emerge';
import { createHuntRenderer, idlePoseAt } from '../../lib/deskpet-mouse-hunt';
import { cover } from './aurora-cover';
import { desktopAction } from './desktop-actions';

// Pose the two controller-only documents before their first input sample.
export function initialPose(xml: string) {
  const svg = new DOMParser().parseFromString(xml,'image/svg+xml').documentElement as unknown as SVGSVGElement;
  if (svg.hasAttribute('data-rootbeast-peek')) {
    // The tucked rear feet must stay against the shorter B2 belly. Match the
    // controller's settled anchors so the first step out has no position jump.
    const style = svg.querySelector('style')!;
    style.textContent = style.textContent!.replaceAll('-303 + 0*max', PEEK.paws.L.x0+' + 0*max')
      .replace('-66 + 50*var(--pbc)', '-66 + '+(PEEK.hind.HL[1]+66)+'*var(--pbc)')
      .replace('-78 + 61*var(--pbc)', '-78 + '+(PEEK.hind.HR[1]+78)+'*var(--pbc)');
  } else createHuntRenderer(svg).render({...idlePoseAt(0),shadow:{x:0,scale:1,opacity:1}});
  return new XMLSerializer().serializeToString(svg);
}

// Export separate solids for the cursor-driven controllers. Keep the two
// pieces of the radical in the same projection so hanging never moves the hook.
function isolate(r: Rig, part: string) {
  const { actor, body, skin, tail, left, backLeft } = r;
  for (const o of r.stage.children) o.visible = part === 'cup' ? o.name === 'cup' : o === actor;
  if (part === 'cup') return;
  const target = part === 'paw' ? left : part === 'rear' ? backLeft : body;
  for (const o of actor.children) o.visible = o === target;
  left.rotation.y = b2Angle;
  const white = skin.children.find(o => o instanceof Mesh && o.geometry instanceof SphereGeometry);
  for (const o of skin.children) {
    o.visible = part === 'shell' ? o instanceof Mesh && (o.geometry === shell || o.geometry === tiles)
      : part === 'eye-outline' ? o === white : o === tail;
  }
  tail.rotation.set(0,b2Angle,0);
  tail.scale.y = 1;
  if (part === 'tail-root' || part === 'tail-tip') {
    for (const o of tail.children) {
      if (!(o instanceof Mesh)) continue;
      const { shapes, options } = o.geometry.parameters;
      o.geometry = new ExtrudeGeometry(shapes[part === 'tail-tip' ? 1 : 0],options).translate(0,0,-.03);
    }
  }
}

export async function desktop(coat: string) {
  paint.image = await new ImageLoader().loadAsync(coat);
  paint.colorSpace = SRGBColorSpace;
  paint.anisotropy = 4;
  paint.needsUpdate = true;
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
  let view: ReturnType<typeof buildScene>;
  let current = '', model: Rig;
  return (id: string, t: number) => {
    if (id.startsWith('cover')) {
      const narrow = id === 'cover-small';
      renderer.setSize(narrow ? 1104 : 2448,narrow ? 704 : 643);
      const panorama = buildScene('aurora',true);
      cover(panorama,narrow);
      renderer.shadowMap.enabled = true;
      renderer.render(panorama.scene,panorama.camera);
      renderer.shadowMap.enabled = false;
      panorama.dispose();
      return renderer.domElement.toDataURL().split(',')[1];
    }
    const part = id.startsWith('part/') ? id.slice(5) : '';
    if (id !== current) {
      view?.dispose();
      const res = part ? 1024 : 448;
      renderer.setSize(res,res);
      view = buildScene(id, false, part ? rig => {
        model = rig;
        if (part === 'cup') {
          const cup = headphoneCup(rig.stage);
          cup.name = 'cup';
          cup.position.y = 1.16;
          cup.rotation.y = .72;
        }
        return () => {};
      }
        : id.startsWith('motion/') ? rig => desktopAction(id.slice(7),rig) : undefined);
      current = id;
    }
    view.pose(t);
    if (part) isolate(model,part);
    renderer.render(view.scene, view.camera);
    return renderer.domElement.toDataURL().split(',')[1];
  };
}
