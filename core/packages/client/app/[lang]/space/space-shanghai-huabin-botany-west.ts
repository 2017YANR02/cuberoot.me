import { DoubleSide } from 'three';
import { between, block, length, type Point } from './space-shanghai-block';
import { avenueSurface } from './space-shanghai-huabin-botany-avenue';
import { drawGardenSpans } from './space-shanghai-huabin-botany-bridges';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { roadParapet, westBank, westChannels, westLawn, westPoint, westSpans, westWalk, westWaterLines } from './space-shanghai-huabin-botany-west-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { contains } from './space-shanghai-sightlines';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';
import { segmentDistance } from './space-xuhui-survey';

function riverEdges({g,finish}:ReturnType<typeof block>,p:Plot,plants:Plants) {
  const wall=new Members(g,finish('Granite facing',0x5d5b52,.02,.91));
  const cap=new Members(g,finish('Stone coping',0x978e7e,.03,.9));
  wall.material.side=DoubleSide;
  const at=(q:Point,y:number):Vec3=>{
    const [x,z]=westPoint(q);
    return [x,y+.65,z];
  };
  for (const {line,seam} of westWaterLines) {
    for (let j=seam?1:0;j<line.length;j++) {
      const a=line[j],b=line[(j+1)%line.length],run=length(a,b);
      wall.quad(at(a,-.83),at(b,-.83),at(b,-.421),at(a,-.421));
      cap.strut(at(a,-.421),at(b,-.421),.16);
      // The closing edge follows the eastern abutment of Longchuan North
      // Road. Planting on its landward side would occupy the bridge walk.
      if (line===westChannels.upstream&&j===line.length-1) continue;
      const dx=(b[1]-a[1])/run, dz=(a[0]-b[0])/run;
      const count=Math.ceil(run/(seam?3.42:2.65));
      for (let i=0;i<count;i++) {
        const [u,v]=between(a,b,(i+.41)/count);
        const band=.46+.22*Math.cos(u*.26)+.39*Math.sin(.15*v-.09*u);
        if (p.random()>band+.05) continue;
        const x=u+dx*.97,z=v+dz*.97;
        if (westWalk.some((q,n)=>n&&segmentDistance(x,z,westWalk[n-1],q)<3.57)) continue;
        const [tx,tz]=westPoint([x,z]);
        if (westBank.paving.some(path=>contains(path,tx,tz))) continue;
        if (westSpans.some(({section})=>segmentDistance(tx+westBank.origin[0],tz+westBank.origin[1],
          section[0].centre,section[section.length-1].centre)<length(section[0].centre,section[0].left)+1.71)) continue;
        plants.tuft(i%2?leaf.panicle:leaf.blade,tx,-.078,tz,2.58,.429+.642*band,4,.146);
        if (band>.59) plants.tuft(leaf.spiraea,tx+dx*.824,-.08,tz+dz*.824,3.15,.991+.45*band,4,.214);
      }
    }
  }
  botanySlab(g,roadParapet,.387,wall.material);
  const rail=(t:number,y:number):Vec3=>{
    const [x,z]=between(roadParapet[0],roadParapet[1],t);
    return [x,y,z];
  };
  for (const y of [.386,.792,1.065]) cap.strut(rail(0,y),rail(1,y),y===.386?.172:.089,4,.174);
  for (let j=0;j<=12;j++)
    cap.strut(rail(j/12,.423),rail(j/12,1.091),.137);
  wall.flush();
  cap.flush();
}

export const westBankSite: ShanghaiSite = {
  key:westBank.key, ways:[], requires:[163798693],
  build(lots,material,font) {
    const site=block('Sanyou River gardens',westBank.origin,lots,material);
    const {g,finish}=site, [ox,oz]=westBank.origin;
    const plot=new Plot(material,font,0,0,'Western riverbank'),plants=new Plants(plot);
    const path=finish('Fine aggregate',0xb2a592,.025,.94),asphalt=avenueSurface(finish);
    const grass=plot.surface('West lawn','turf',0x718549,0,.959,.006);
    for (const [i,points] of westBank.paving.entries())
      botanySlab(g,points,westBank.grade,i===1||i===2?asphalt:path);
    botanySlab(g,westLawn.points.map(([x,z])=>[x-ox,z-oz]),.65+westLawn.top,grass);
    riverEdges(site,plot,plants);
    drawGardenSpans(site,westBank.origin,westSpans);
    plants.flush();
    g.group.add(...plot.finish().children);
    return site.group();
  },
};
