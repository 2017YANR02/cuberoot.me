import { block, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yaohua waterfront, between the No. 15 station and the industrial quay.
// Aerial view centred on the flat-roofed park building. The open patch
// on its north side gives way to denser, uneven woodland to the south.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214320/439038
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214320/439039
// https://www.iflaapr.com/sites/default/files/content-files/IFLA%20APR%202019%20LA%20Excellence/IFLA_APR_LA_ParksOpenSpace_EX_P2.pdf#page=7
// https://360panorama.fehorizon.com/assets/resource/prod/e4d3acbes54/afejO0sauw2/42099867/imgs/mobile_r.jpg
// OSM 71118319 bank, 1038601340 walk, 730658599 run, 441860473 cycle.
// Planting groups, heights and construction details are estimates.
const anchor: Point = [-3335,8745];
const point=(x:number,y:number,z:number):Vec3=>[x-anchor[0],y,z-anchor[1]];
const bank=(z:number)=>-3349.8+(z-8755.9)*(z<8755.9 ? 35.5/129.8 : 54.4/137.3);
const run=(z:number)=>-3310.07+(z-8721.33)*(z<8721.33 ? 55.96/79.82 : 19.516/58.67);
const cycle=(z:number)=>z<8717.6 ? -3301.9+(z-8717.6)*22.6/28.1 :
  z<8742.8 ? -3301.9+(z-8717.6)*15.2/25.2 :
  z<8766.4 ? -3286.7+(z-8742.8)*16.3/23.6 : -3270.4+(z-8766.4)*19.5/37.3;
function section(z:number,u:number,y:number) {
  // The station ramp has a flush outer face. Ease into the projecting
  // cap used to the south, keeping the same walk surface at both seams.
  const t=Math.max(0,1-(z-8710)/6);
  const north=u<-.2 ? .032+.36*(u+.295) : Math.abs(u)<.055 && y>2.91 ? .1158+u*1.07 : u*1.07;
  return point(bank(z)+u*1.07+t*(north-u*1.07),y,z);
}
const tau=Math.PI*2;

export const bankAH09: ShanghaiSite = {
  key: 'bankAH09', ways: [],
  build(lots,material) {
    const {g,finish,group}=block('Yaohua bend shade walk',anchor,lots,material);
    const ash=new Members(g,exteriorFinish(finish('Granite facing',0x968e80,.023,.92,.036),'ashlar'));
    const pale=new Members(g,exteriorFinish(finish('Coping and pavers',0xc5c0b3,.014,.81,.044),'terrace'));
    const dark=new Members(g,finish('Dark rails and worn bark',0x473d32,.053,.79,.022));
    const track=new Members(g,exteriorFinish(finish('Running lane and autumn stems',0xa65b4d,.012,.93,.029),'tarmac'));
    const lawn=new Members(g,bedding(finish('Meadow',0x809444,.002,.94,.029)));
    const shade=new Members(g,bedding(finish('Shaded canopy',0x234d35,.003,.91,.024)));
    const mid=new Members(g,bedding(finish('River woodland',0x497741,.003,.89,.034)));
    const light=new Members(g,bedding(finish('Young growth',0x91aa4f,.002,.88,.039)));
    const tips=new Members(g,plantMaterial(finish('Twig and leaf sprays',0xbad68c,.004,.92,.022)));
    let seed=1371009;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const sway=()=>2*rand()-1;
    const edges=[8710,8716,8755.9,8780];
    for (let i=1;i<edges.length;i++) {
      const a=edges[i-1],b=edges[i];
      function line(m:Members, d:number,h:number,e:number,k:number) {
        m.quad(section(a,d,h),section(b,d,h),section(b,e,k),section(a,e,k),
          0,a-8710,Math.hypot(e-d,k-h),b-8710);
      }
      // Foundation stays landward of the water polygon. The cap and
      // upper face turn out above the waterline to meet the next reach.
      line(ash,.021,-.395,.021,.196);
      line(ash,.021,.196,-.295,.303);
      line(ash,-.295,.303,-.295,2.695);
      line(dark,-.306,.317,-.306,.453);
      line(dark,-.309,2.512,-.309,2.621);
      line(ash,-.295,2.695,-.34,2.695);
      line(pale,-.34,2.695,-.34,2.985);
      line(pale,-.34,2.985,.34,2.985);
      line(pale,.34,2.985,.34,2.72);
      line(pale,.34,2.72,4.14,2.72);
      line(lawn,4.14,2.72,11.5/1.07,-.18);
      line(lawn,11.5/1.07,-.18,11.5/1.07,-.39);
      const count=Math.round((b-a)/2.72);
      for(const y of [3.31,3.62,3.96]) {
        const t=y>3.9 ? .037 : .0175;
        const left=-.00355-t,right=-.00355+t;
        line(dark,left,y-t,left,y+t);
        line(dark,left,y+t,right,y+t);
        line(dark,right,y+t,right,y-t);
        line(dark,right,y-t,left,y-t);
      }
      for(let j=0;j<count;j++) {
        const z=a+(j+.5)*(b-a)/count;
        dark.strut(section(z,-.00355,2.941),section(z,-.00355,3.974),.062);
        dark.strut(section(z,-.00355,2.957),section(z,-.00355,3.069),.153);
        ash.strut(section(z,.346,2.722),section(z,4.136,2.722),.021);
        if(j%3===0) dark.strut(section(z,-.294,.308),section(z,-.294,2.701),.036);
      }
    }

    // Keep the full forecourt of AC08 clear. The two strips either side
    // follow the mapped greenway and jogging track, away from the crest.
    type Edge=(z:number)=>number;
    const level=(y:number,z:number)=>y===.036 && z===8710 ? .058 : y;
    function ribbon(m:Members,a:number,b:number,p:Edge,q:Edge,h:number) {
      m.quad(point(p(a),level(h,a),a),point(p(b),h,b),point(q(b),h,b),point(q(a),level(h,a),a),
        0,a-8710,q(a)-p(a),b-8710);
    }
    function curb(m:Members,a:number,b:number,x:Edge,h:number,s:number,bottom=-.38) {
      const p=point(x(a),level(h,a),a),q=point(x(b),h,b),u=point(x(a),bottom,a),v=point(x(b),bottom,b);
      if(s<0)m.quad(u,v,q,p);
      else m.quad(v,u,p,q);
    }
    const cuts=[8710,8717.6,8721.33,8728,8742.8,8755.9,8762,8766.4,8780];
    for (let i=1;i<cuts.length;i++) {
      const a=cuts[i-1],b=cuts[i];
      const left:Edge=z=>bank(z)+11.12;
      const right:Edge=z=>a>=8728 && b<=8762 ? -3333.61+(z-8728)*.279 : run(z)-1.5;
      ribbon(lawn,a,b,left,right,-.053);
      curb(lawn,a,b,left,-.053,-1);
      if (a>=8728 && b<=8762) curb(lawn,a,b,right,-.053,1);
      ribbon(lawn,a,b,z=>run(z)+1.5,z=>cycle(z)-2.55,-.053);
      ribbon(track,a,b,z=>run(z)-1.425,z=>run(z)+1.425,.036);
      ribbon(dark,a,b,z=>cycle(z)-2.55,z=>cycle(z)+2.55,.047);
      for(const s of [-1,1]) {
        curb(dark,a,b,z=>cycle(z)+s*2.55,.047,s);
        curb(pale,a,b,z=>run(z)+s*1.5,.036,s);
        ribbon(pale,a,b,z=>run(z)+s*1.4625-.0375,z=>run(z)+s*1.4625+.0375,.036);
        ribbon(pale,a,b,z=>cycle(z)+s*2.404-.044,z=>cycle(z)+s*2.404+.044,.057);
        curb(pale,a,b,z=>cycle(z)+s*2.448,.057,s,.034);
      }
    }
    for (let z=8711;z<8778;z+=3.6) {
      ribbon(pale,z,z+1.357,v=>cycle(v)-.053,v=>cycle(v)+.053,.063);
      curb(pale,z,z+1.357,v=>cycle(v)-.053,.063,-1,.034);
    }

    // Leaning forks carry several separate leaf masses. Keep a solid
    // interior at long range, with sprays on the outer twigs for the path.
    const normals=new Map<string,Vec3>();
    const key=(x:number,y:number,z:number)=>[Math.fround(x),Math.fround(y),Math.fround(z)].join(',');
    function foliage(x:number,y:number,z:number,r:number,h:number,spin:number,sunny:boolean,shrub=false) {
      const n=shrub ? 5 : 7, first:Vec3[]=[], second:Vec3[]=[];
      const base=point(x,y-h*.73,z), cap=point(x+r*.25*sway(),y+h,z+r*.24*sway());
      const fall=sunny ? mid : shade, sun=sunny ? light : mid;
      for(let i=0;i<n;i++) {
        const a=spin+tau*i/n, dx=r*(.72+.30*rand()), dz=r*(.69+.34*rand());
        first.push(point(x+dx*Math.cos(a),y-h*(.15+.29*rand()),z+dz*Math.sin(a)));
        second.push(point(x+dx*.83*Math.cos(a+.33),y+h*(.28+.43*rand()),z+dz*.84*Math.sin(a+.33)));
      }
      for(const p of [...first,...second,base,cap]) {
        const a=(p[0]+anchor[0]-x)/r, b=(p[1]-y)/h+.32,c=(p[2]+anchor[1]-z)/r;
        const v=1/Math.hypot(a,b,c);
        normals.set(key(...p),[a*v,b*v,c*v]);
      }
      for(let j=0;j<n;j++) {
        const k=(j+1)%n;
        fall.triangle(base,first[j],first[k]);
        (rand()<.24 ? sun : fall).quad(first[j],second[j],second[k],first[k]);
        sun.triangle(second[j],cap,second[k]);
        if (shrub || j%2===1) continue;
        const a=spin+j*tau/n, c=Math.cos(a),s=Math.sin(a);
        const node=second[j];
        const spray=(u:number,v:number):Vec3=>[
          node[0]+r*(-s*u*.407+c*v*.202),node[1]+h*(v*.441+u*.145),
          node[2]+r*(c*u*.407+s*v*.202),
        ];
        tips.quad(spray(-1,-1),spray(-1,1),spray(1,1),spray(1,-1),.002,.994,.446,.007);
      }
    }
    function tree(x:number,z:number,h:number,r:number) {
      const spin=rand()*tau,dx=.37*sway(),dz=.33*sway();
      const fork=point(x+dx,h*.314,z+dz);
      dark.strut(point(x,-.364,z),point(x+dx*1.437,h*.451,z+dz*1.437),h*.031,5);
      const sun=rand()<.34;
      for(let k=0;k<5;k++) {
        const a=spin+k*2.397, c=Math.cos(a),s=Math.sin(a);
        const w=k===4 ? .13 : .47+rand()*.17;
        const xx=x+r*w*c,zz=z+r*w*s;
        const y=h*(k===4 ? .827 : .541+.194*rand());
        const elbow=point(x+dx+r*c*w*.66,h*(.391+.077*rand()),z+dz+r*s*w*.66);
        const joint:Vec3=[elbow[0]+.091*c,elbow[1]+.067,elbow[2]+.091*s];
        dark.strut(fork,joint,h*.014,3);
        dark.strut([elbow[0],elbow[1]-.124,elbow[2]],point(xx,y,zz),h*.009,3);
        foliage(xx,y,zz,r*(.52+.172*rand()),h*(.164+rand()*.09),a,sun ? k!==0 : k===4 && rand()<.48);
      }
    }
    // Positions are in metres landward from the surveyed shoreline.
    // Stagger the lower canopy and keep the break in the northern lawn.
    for(const [z,offset,h,r] of [
      [8715.6,16.6,7.52,3.23],[8718.6,36.1,8.26,3.82],
      [8723.5,13.5,9.52,3.88],[8724.9,21.7,8.93,3.55],[8726,31.6,6.25,2.52],
      [8730.2,17.6,9.12,3.31],[8736.6,13.35,6.85,3.12],[8741.4,17.45,8.02,3.31],
      [8746.2,13.2,8.45,3.42],[8751.4,17.82,10.37,3.76],[8757.2,13.6,7.72,3.49],
      [8762.4,17.26,9.82,3.83],[8764.3,28.93,8.04,3.44],[8764.1,38.22,8.64,3.31],
      [8767.1,12.51,8.41,3.24],[8768.2,21.55,11.61,4.29],[8769.7,33.22,11.02,4.25],
      [8768.9,43.7,9.41,3.81],[8774.7,15.75,9.03,3.51],[8774.5,25.83,9.92,3.92],
      [8774.3,38.12,9.48,3.41],[8775.1,46.83,7.41,3.01],
    ]) tree(bank(z)+offset,z,h,r);
    for (const z of [8714.8,8722.6,8731.2,8739.5,8747.6,8755.8,8763.8,8774.7]) {
      tree(run(z)+5.273,z,7.74+1.365*sway(),z<8725 ? 2.71 : 3.147);
    }
    tree(-3289.8,8767.63,8.2,3.94);
    for(const z of [8744.7,8753.72,8761.35,8771.91]) tree(cycle(z)-6.52,z,7.26+rand()*2.7,3.08);

    // Low groups follow the bank slope. Leave longer openings towards
    // the north instead of filling the entire edge with a single hedge.
    for(let i=0;i<54;i++) {
      const z=8711.59+i*1.245+.31*sway();
      if(z<8718 || (z>8749 && z<8755))continue;
      const u=8.316+1.035*Math.sin(z*.551)+.601*sway();
      const y=2.72-2.9*(u-4.14*1.07)/(11.5-4.14*1.07);
      const h=.631+.57*rand();
      foliage(bank(z)+u,y+.29*h,z,.78+.63*rand(),h,rand()*tau,i%7<2,true);
    }
    for(let j=0;j<71;j++) {
      const z=8711.02+j*.958+.22*sway(),u=5.726+.66*sway();
      const y=2.72-2.9*(u-4.14*1.07)/(11.5-4.14*1.07);
      const x=bank(z)+u;
      for(let i=0;i<6;i++) {
        const a=i*2.399+z,c=Math.cos(a),s=Math.sin(a),h=.404+.419*rand();
        const tip=point(x+h*.547*c,y+h,z+h*.547*s);
        const p=point(x-.106*s,y-.117,z+.106*c), q=point(x+.106*s,y-.117,z-.106*c);
        const blade=i===0 && j%5<2 ? track : i<3 ? light : mid;
        blade.triangle(p,tip,q);
      }
    }
    for(const m of [ash,pale,dark,lawn,track,tips])m.flush();
    for(const m of [shade,mid,light])m.flush(geometry=>{
      const {position,normal}=geometry.attributes;
      for(let i=0;i<position.count;i++) {
        const v=normals.get(key(position.getX(i),position.getY(i),position.getZ(i)));
        if(v)normal.setXYZ(i,...v);
      }
    });
    return group();
  },
};
