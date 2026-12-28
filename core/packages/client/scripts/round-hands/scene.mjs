// Keep experimental hand code and private asset dependencies out of the site.
// Instrument only the in-memory copy of the film scene used by this offline build.
export function instrument(source) {
  function edit(anchor, replacement) {
    const next = source.replace(anchor, replacement);
    if (next === source) throw Error('Film scene changed. Review offline adapter at ' + anchor);
    source = next;
  }
  edit("import { contentZoom } from './content-zoom';", 'const contentZoom=()=>1;');
  edit(
    'const track = performanceTrack(clip);',
    `
    const take=window.take;
    const track=performanceTrack(clip);
    for (const k of ['pickup','release','impact'])if(Number.isFinite(take[k]))track[k]=take[k]
    if(!(track.start<track.pickup && track.pickup<track.release && track.release<track.impact && track.impact<=track.stop))
      throw Error('Invalid pickup or landing markers')
  `,
  );
  edit('camera.setViewOffset(1080, 988, 180, 0, 720, 810);', '');
  edit('720, 810, false', '1080, 988, false');
  edit(/  const shutter =[\s\S]*?  const scene =/, '  const scene =');
  edit(
    'function drawTable(',
    'const hands=await setup({clip,track,cube,scene,model,camera,take});function drawTable(',
  );
  edit('const turning = driver.draw(time);', 'hands.turn(time);');
  edit('wrist(time), lift', 'wrist(time), lift*.76');
  edit('1.21 - .07 * lift', '1.21 - .16 * lift');
  edit('3.64 + lift * 8.64', '3.64 + lift * 8.04');
  edit(
    'q.multiply(cube.quaternion);',
    `
    if(lift>.98)for(const [start,span,dir] of take.accents??[]){
      const pulse=dir*Math.sin(Math.PI*clamp((time-start)/span))**2
      q.multiply(new Quaternion().setFromAxisAngle(axes[1],.105*pulse))
      q.premultiply(new Quaternion().setFromAxisAngle(axes[0],.064*pulse))
    }
    q.multiply(cube.quaternion);`,
  );
  edit(
    /    \/\/ Integrate a short exposure[\s\S]*?\n  function sound\(/,
    `
    hands(time)
    renderer.render(scene,camera)
    hands.compose(ctx,renderer.domElement,time)
  }
  function sound(`,
  );
  return "import {setup} from '../../../scripts/round-hands/motion.js';\n" + source;
}
