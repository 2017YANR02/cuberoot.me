import { avenue, park } from './space-shanghai-banks31-nanmatou-gardens';
import { eachFacet, turfRoofKey, turfRows, type RoofVertex } from './space-shanghai-banks31-nanmatou-nanpu-roof-plan';
import { pavementBottom, shiboAxis, shiboCourtWay, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// Rust-coloured retaining faces seen from the upper path and the lawn.
// Their profile follows the folds in the roof. The two branching paths
// approach from Shibo Avenue; neither one extends over a mapped road.
export const nanpuRoofSite: ShanghaiSite = {
  key:turfRoofKey, ways:[],requires:[shiboCourtWay],
  build(_lots,material,font) {
    const point = siteAxis(shiboAxis);
    const p = new Plot(material,font,...point(144,36),'Nanpu folded garden roof');
    const plants = park(p);
    p.surface('wall','weathered',0x934931,.197,.633,.029);
    p.surface('blade','oxide',0x703d2b,.247,.576,.024);
    const at = ([u,v,h]: RoofVertex,dy=0): Vec3 => {
      const [x,z] = point(u,v);
      return [x,h+dy,z];
    };
    const row = turfRows;
    const slab = (outline: [number,number][]) =>
      p.slab('flags',outline.map(([x,z])=>point(x,z)),pavementBottom,-.677);
    slab([[105.638,2.878],[148.963,8.459],[151.481,7.641],[165.489,-1.417],
      [182.671,5.626],[185.346,24.47],[190.29,60.63],[187.143,86.167],
      [178.785,93.87],[151.388,95.136],[124.14,93.908],[103.131,91.065],
      [102.759,44.46],[104.469,19.974]]);

    const along = (a: RoofVertex,b: RoofVertex,t: number): RoofVertex =>
      [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

    function pathEdge(a: RoofVertex,b: RoofVertex) {
      p.beam('precast',at(a,.019),at(b,.019),.173,4,.091);
      p.beam('blade',at(a,.048),at(b,.048),.045);
    }
    eachFacet((j,i,a,b,c)=>{
      const path = j===1 || (j>1&&(i===1||i===4));
      const finish = path?'flags':j>=2 && (i===0||i===5)?'verge':'turf';
      p.tri(finish,at(a),at(b),at(c));
    });
    for (const line of [row[1],row[2]]) {
      for (let i=0; i<line.length-1; i++) {
        if (line===row[2]&&(i===1||i===4)) continue;
        pathEdge(line[i],line[i+1]);
      }
    }
    for (let i=2; i<5; i++) for (const j of [1,2,4,5]) pathEdge(row[i][j],row[i+1][j]);
    for (let i=0; i<7; i++) {
      const a=row[5][i], b=row[5][i+1];
      p.quad('precast',at(b,-.481),at(b),at(a),at(a,-.481));
    }

    function face(a: RoofVertex,b: RoofVertex,storey: boolean,glass: boolean,entry=false) {
      const w = Math.hypot(b[0]-a[0],b[1]-a[1]);
      const f = (u: number,h: number,d=0): Vec3=>{
        const v = along(a,b,u/w);
        return at([v[0]+(b[1]-a[1])*d/w,v[1]-(b[0]-a[0])*d/w,h]);
      };
      const height = (u: number)=>a[2]+(b[2]-a[2])*u/w;
      const lo = pavementBottom;
      p.quad('wall',f(0,lo),at(a),at(b),f(w,lo));
      p.beam('blade',at(a,.068),at(b,.068),.252,4,.186);
      if (!storey) {
        const n=Math.ceil(w/2.327);
        for (let j=0; j<n; j++) {
          const x=j*w/n;
          p.beam('blade',f(x,lo,.027),f(x,height(x),.027),.059);
        }
        return;
      }
      p.quad('precast',f(0,lo,.049),f(0,-.161,.049),f(w,-.161,.049),f(w,lo,.049));
      const n = Math.ceil(w/1.509), pitch=w/n;
      for (let j=0; j<n; j++) {
        const u = pitch*j, v=u+pitch;
        const h=height(u), y=height(v);
        const door = entry && (j===Math.floor(n/2)-1||j===Math.floor(n/2));
        const window = door || (glass && j>0 && j<n-1);
        const base = door?-.599:.117;
        if (window) {
          p.quad('ink',f(u,base-.079,.079),f(u,h-1.416,.079),f(v,y-1.416,.079),f(v,base-.079,.079));
          p.quad('pane',f(u+.112,base,.119),f(u+.112,h-1.532,.119),
            f(v-.105,y-1.532,.119),f(v-.105,base,.119));
          p.beam('ink',f(u,2.251,.152),f(v,2.251,.152),.083);
          if (door) {
            const hand = j===Math.floor(n/2) ? u+.187 : v-.187;
            p.beam('precast',f(hand,.222,.233),f(hand,1.262,.233),.047,6);
            p.beam('precast',f(u,-.614,.294),f(v,-.614,.294),.592,4,.159);
          } else {
            for (let j=1; j<=3; j++) {
              const x = u+.25*j*pitch;
              p.beam('wall',f(x,.045,.182),f(x,height(x)-1.457,.182),.097,4,.137);
            }
          }
        }
        const edge = j===0 || j%3===0;
        const k = edge?'blade':'wall';
        if (edge||window) p.beam(k,f(u,-.272,.173),f(u,h+.031,.173),edge?.249:.107);
        p.beam('blade',f(u,window?h-1.449:-.213,.063),f(u,h,.063),.059);
        if (j%4===1) p.beam('honey',f(u+.219,h-1.386,.294),f(v-.219,y-1.386,.294),.061);
      }
      const reach=glass?.783:.399;
      p.quad('blade',f(0,a[2]-1.357,reach),f(0,a[2]-1.066,reach),
        f(w,b[2]-1.066,reach),f(w,b[2]-1.357,reach));
      p.quad('wall',f(0,a[2]-1.066,reach),f(0,a[2]-1.066),
        f(w,b[2]-1.066),f(w,b[2]-1.066,reach));
      p.quad('blade',f(0,a[2]-1.357),f(0,a[2]-1.357,reach),
        f(w,b[2]-1.357,reach),f(w,b[2]-1.357));
      p.beam('wall',at(a,.669),at(b,.669),.113);
      const rail = Math.ceil(w/1.683);
      for (let j=0; j<rail; j++) {
        const pos = along(a,b,j/rail);
        p.beam('blade',at(pos),at(pos,.705),.091);
      }
    }
    for (let i=0; i<7; i++) face(row[0][i],row[0][i+1],true,i===0||i===2||i===3||i===5,i===2);
    for (let j=0; j<5; j++) {
      face(row[j+1][0],row[j][0],j===0,j===0);
      face(row[j][7],row[j+1][7],j===0,false);
    }

    // Position tree roots by interpolation in individual triangles.
    // Bilinear interpolation would let them float at the roof folds.
    let index=0;
    eachFacet((j,i,a,b,c)=>{
      const second=index++%2===1;
      if (j===1 || (j>1&&(i===1||i===4))) return;
      const sample = (u: number,v: number): Vec3 => {
        const q=along(a,b,u/(1-v));
        return at(along(q,c,v));
      };
      const roof = j===0;
      if (roof && (i%2||second)) return;
      if (i===2&&j===3) return;
      const [x,y,z] = sample(.262+p.random()*.213,.192+p.random()*.139);
      const height=roof ? 4.615+p.random()*1.787 : 6.817+p.random()*2.746;
      avenue(p,plants,[x,z],y-.042,height,roof?1.838:2.524+p.random()*.654,5);
      if (roof) return;
      for (let n=0; n<7; n++) {
        const [u,h,v] = sample(.139+.334*p.random(),.184+.292*p.random());
        plants.tuft(n%3?leaf.privet:leaf.spiraea,u,h-.082,v,1.581,.56+p.random()*.481,5,.147);
      }
    });

    // Recessed light posts along the upper return mark the two forks.
    for (let i=1; i<=6; i++) {
      const a = along(row[2][i],row[3][i],.043);
      p.beam('ink',at(a,-.086),at(a,.797),.156);
      p.beam('honey',at(a,.591),at(a,.758),.168);
      p.beam('wall',at(a,.767),at(a,.852),.192);
    }
    plants.flush();
    return p.finish();
  },
};
