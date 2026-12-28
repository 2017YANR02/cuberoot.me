import { between, length, type Plan, type Point } from './space-shanghai-block';
import { at, closed, garden, oval, pi, quad, samples, tools, type ShangriLa } from './space-shanghai-qiantan-shangrila-kit';

// Shallow Oxygen Garden, labelled level 7 by the hotel. The two lawns sit
// on either side of the event doors in the south-facing guest wing.
export function skyGarden(k: ShangriLa) {
  const { f,m }=k, frame=at(f,0,garden,0);
  const {plate,strip,box,guard,rod,drum,orb}=tools(k,frame);
  function hedge(ring:Plan, h=.52) {
    plate(m.shadow,ring,.3,.319);
    plate(m.plant,ring,h,h-.288);
  }
  function border(path:Plan, depth: number, h=.59) {
    const back: Plan=path.map(([x,z])=>[x,z+depth]);
    hedge([...path,...back.reverse()],h);
  }
  // Five shallow sweeps in the paving lead to the garden's oval portal.
  for(let i=0;i<5;i++) {
    const line=samples(16,t=>[81.37+52.63*t,27.3+3.2*i+3.7*Math.sin(t*pi*1.42)]);
    const back:Plan=line.map(([a,b])=>[a,b+.084]);
    plate(m.pearl,[...line,...back.reverse()],.012,.02);
  }
  const deck:Plan=[[6,18.94],[31.4,20.31],[69.8,20.46],[68.14,33.1],[58.42,32.96],[53.57,38.83],
    [48.17,36.43],[43.15,40.13],[37.22,33.63],[26.94,36.84],[15.11,29.93],[6.48,29.33]];
  plate(m.decking,deck,.032,.061);
  plate(m.decking,[[73.18,20.07],[90.32,18.38],[90.14,26.16],[74.4,27.84]],.029,.055);
  const west=samples(18,t=>[3.67+33*t,31.6+4.9*t-4.06*Math.sin(1.41*pi*t)]);
  const east=samples(20,t=>[92.46+43.9*t,20.56+3.41*t-4.82*Math.sin(2.17*pi*t)]);
  const gardenA:Plan=[...west,...quad([36.81,41.44],[33.8,47.47],[22.24,48.02],6),
    [3.39,48.67]];
  const gardenB:Plan=[...east,[132.28,40.16],...quad([129,43.15],[110.37,39.66],[96.44,39.19],9),
    [92.83,38.13]];
  plate(m.meadow,gardenA,.065,.086);
  plate(m.meadow,gardenB,.054,.089);
  border(west,-.86,.53);
  border(east,-.86,.62);
  const south=samples(38,t=>[4.44+138.8*t,49.16-2.68*Math.sin(t*9.86)]);
  border(south,1.54,.674);
  for(const [x,z] of [[41,40.1],[52.7,38.9],[69,34.4],[76,35.3],[85.4,31.94]]) {
    const d:Plan=[[x-2.41,z-3.22],[x+3.12,z-1.46],[x+1.3,z+2.61],[x-3.16,z+.73]];
    hedge(d,.68);
    for(let i=0;i<6;i++) {
      const a=i*2.39, u=1.46*Math.cos(a)+x, v=1.19*Math.sin(a)+z;
      orb(i%2?m.meadow:m.plant,[u,.825+.071*i,v],[.686,.374+.066*i,.63],6);
    }
  }
  for(let i=0;i<14;i++) {
    const x=9.3+i*9.83,z=49.89-2.68*Math.sin((x-4.44)/138.8*9.86), h=2.03+.27*Math.cos(i*1.7);
    drum(m.decking,[x,h*.53+.61,z],.049,h,.124,6);
    for(let j=0;j<3;j++) {
      const a=2.4*j+i*3.25, u=x+.69*Math.cos(a),v=z+.69*Math.sin(a),y=h+.6+j*.33;
      rod(m.decking,[x,1.41,z],[u,y,v],.063);
      orb(j===2?m.meadow:m.plant,[u,y,v],[.83,.94,.83],6);
    }
  }
  // A sinuous canopy running east of the room stack and its planted caps.
  const front=samples(24,t=>[95.96+39.56*t,15.94+2.23*Math.sin(2.54*pi*t+.34)]);
  const back=samples(24,t=>[95.96+39.56*t,-2.47+.87*Math.sin(2.33*pi*t)]);
  const canopy:Plan=front.concat(back.slice().reverse());
  for(const path of [front,back]) {
    strip(m.clear,path,0,3.09);
    strip(m.clear,path,3.14,3.18);
  }
  for(const i of [0,front.length-1]) strip(m.clear,[front[i],back[i]],0,3.71);
  plate(m.clear,canopy,3.78,.092);
  for(let i=0;i<front.length;i++) {
    const [a,b]=front[i],[x,z]=back[i];
    box(m.pearl,[a,3.82,(b+z)/2],[.112,.247,b-z+.14]);
    if(i%3===0) {
      box(m.shadow,[a,1.84,b],[.122,3.68,.151]);
      box(m.shadow,[x,1.84,z],[.122,3.68,.151]);
    }
  }
  for(const path of [front,back]) {
    strip(m.pearl,path,3.18,3.98);
    strip(m.line,path,3.09,3.14);
  }
  const portal=oval(119.4,17.12,4.08,3.35,24);
  strip(m.pearl,closed(portal).slice(0,6),0,3.91);
  strip(m.pearl,closed(portal).slice(8),0,3.91);
  plate(m.pearl,portal,4.13,.251);
  plate(m.meadow,oval(119.4,17.12,3.89,3.16,24),4.21,.106);
  for(const x of [117.32,118.62,119.91]) box(m.champagne,[x,1.71,20.15],[.066,3.42,.113]);
  box(m.clear,[118.6,1.72,20.09],[2.62,3.44,.021]);
  // West and east service strips and the open path round the lightwell.
  for(const x of [2.34,258.5]) {
    const start:Point=[x,x<3?18:12],end:Point=[x,44];
    const span=length(start,end);
    for(let i=0;i<=Math.round(span/1.18);i++) {
      const [u,v]=between(start,end,i/Math.round(span/1.18));
      box(m.shadow,[u,.19,v],[2.4,.26,.091]);
    }
  }
  guard([[94.4,-2.98],[94.4,15.56]],0,1.09,2.04);
}
