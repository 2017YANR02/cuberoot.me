import { SphereGeometry } from 'three';
import { printSign } from './space-bund-chen-square-inscriptions';
import { localFace, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { lattice } from './space-shanghai-banks31-jiangnan-kit';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { waimaLots, waimaOrigin } from './space-shanghai-banks31-jiangnan-waima-block';

// District Sports Hall boulder, planting and bollards by the entrance.
// https://dynamic-media-cdn.tripadvisor.com/media/photo-o/16/e2/d7/8b/caption.jpg
export const waimaCourt: ShanghaiSite = {
  key: 'bansongWaimaCourt', ways: [], requires: waimaLots,
  build(lots, material, font, roads) {
    const k = landscape('Waima Road Garden Court', waimaOrigin, 0, lots, material, roads);
    const { pad, fill, strip, paving, granite, lawn, light, steel, g, alley, shrubs, tree } = k;
    const stone = k.paint('Weathered sandstone', 0xbaad8e, .041, .841, .134, 'ashlar');
    const ink = k.paint('Lettering', 0x355d51, .291, .509, .093);
    pad(granite, [[-31.99,-80.77], [-7.35,-89.62], [38.58,-48.78], [76.17,-13.921],
      [61.091,3.931], [52.146,32.107], [54.13,51.91], [50.87,65.241], [25.37,102.328],
      [-18.51,102.74], [-34.193,54.711], [-33.092,-48.451]], -.084);
    pad(paving, [[-19.013,-80.879], [10.269,-64.598], [32.259,-37.314], [53.531,-27.627],
      [62.251,-7.46], [58.873,10.921], [50.192,34.678], [52.194,55.924], [19.837,77.257],
      [-19.957,32.316]], -.039);
    // Two separate drives, each following a bend in the survey rather
    // than the nominal centre of the nearest building.
    const drive: Plan = [[59.193,-13.418], [53.972,-3.123], [48.865,13.931],
      [45.81,25.887], [49.78,42.315], [51.211,55.631], [45.039,66.513]];
    strip(granite, drive, 4.512, -.022);
    for (const s of [-2.24, 2.24]) strip(paving, drive, .154, -.013, s);
    strip(granite, [[54.304,-4.057], [39.581,-4.067], [20.571,.28], [-20.826,.023]], 3.41, -.017);
    for (const p of [[[52.421,12.593], [32.868,8.326], [24.036,11.442]],
      [[45.233,26.378], [38.712,30.493], [33.22,34.876]],
      [[39.68,-4.196], [37.593,-13.17], [24.34,-15.863]]] as Plan[])
      strip(granite, p, .231, -.006);

    // The water-facing plaque sits on a low planted island. Its front
    // stays planar so that the incised characters do not clip the rock.
    const f = localFace(49.674, -16.116, -Math.PI/2 + .133);
    const oval = (a: number, b: number) => Array.from({length: 18}, (_, i) => {
      const t = i * Math.PI/9;
      const [x,,z] = f(a * Math.cos(t), 0, b * Math.sin(t));
      return [x,z];
    }) as Plan;
    pad(granite, oval(4.012, 2.118), .177);
    fill(lawn, oval(3.86, 1.989), .216);
    const rim = [[-2.67,-.119], [-2.443,-.653], [-1.019,-.893], [.928,-.817],
      [2.439,-.611], [2.678,-.168], [2.511,.532], [2.041,.705], [-2.096,.705], [-2.541,.517]];
    const profile = [[.991,.161], [1.018,.362], [1,.921], [.894,1.264], [.672,1.39]];
    const vertex = (i: number, row: number): Vec3 => {
      const [a,b] = rim[i], [s,y] = profile[row];
      const face = i === 7 || i === 8;
      return f(a*s + .094*row, y + Math.sin(i * 2.974 + row)*.052, face && row < 4 ? .705 : b*s);
    };
    for (let i = 0; i < rim.length; i++) {
      const j = (i+1) % rim.length;
      for (let row = 0; row < 4; row++)
        stone.quad(vertex(i,row), vertex(i,row+1), vertex(j,row+1), vertex(j,row));
      stone.triangle(vertex(i,4), f(.219,1.465), vertex(j,4));
    }
    printSign(g, f, font, '黄浦区工人', [-.437,.866,.732], 2.044,.368,ink.material);
    printSign(g, f, font, '馆', [1.439,.866,.732], .371,.368,ink.material);
    // The city font lacks 体 and 育.
    const origin = f(0,0), outward = f(0,0,1);
    const normal: Vec3 = [outward[0]-origin[0],0,outward[2]-origin[2]];
    for (const [x, strokes] of [[.422, [
      [2.9,0,0,4.8], [1.86,1.93,1.86,9.84], [2.98,2.751,9.61,2.751], [6.164,.23,6.164,9.86],
      [6.035,2.877,2.844,7.972], [6.412,2.877,9.928,7.794], [4.519,7.473,7.964,7.473],
    ]], [.847, [
      [4.4,0,5.33,1.511], [.23,1.631,9.627,1.631], [3.993,1.802,1.263,3.966], [1.263,3.966,8.534,3.416],
      [7.213,2.176,9.148,4.209], [2.052,4.882,2.052,9.884], [2.052,4.882,8.157,4.882],
      [8.157,4.882,8.157,9.535], [8.157,9.535,6.484,9.535], [2.052,6.515,8.157,6.515], [2.052,7.99,8.157,7.99],
    ]]] as const)
      for (const [a,b,c,d] of strokes)
        lattice(ink, f(x + .037*a, 1.051 - .037*b, .737), f(x + .037*c, 1.051 - .037*d, .737), .032, normal);

    fill(lawn, [[-14.217,-78.129], [-4.592,-87.933], [35.639,-48.193], [56.273,-28.154],
      [45.789,-22.413], [28.626,-33.16]], .022);
    alley([-6.923,-78.94], [37.765,-37.928], 7, 7.316);
    shrubs([-8.187,-76.72], [25.59,-44.032], 1.886);
    shrubs([25.617,-44.021], [43.327,-28.239], 1.896);
    fill(lawn, [[27.828,-27.621], [38.116,-26.257], [46.592,-22.638], [45.217,-12.567],
      [41.128,-7.117], [38.675,-16.815], [27.352,-20.561]], .018);
    tree([42.313,-18.734], 7.722);
    tree([33.516,-23.14], 6.826);
    shrubs([31.411,-23.911], [42.671,-20.933], 1.446);
    shrubs([44.853,-18.89], [44.251,-11.912], 1.527);
    fill(lawn, [[27.012,2.967], [38.896,-1.446], [49.722,-1.661], [47.281,8.124],
      [38.119,7.218], [30.517,6.523]], .021);
    tree([43.044,4.37], 7.912);
    shrubs([35.086,2.817], [47.282,1.039], 1.873);
    shrubs([45.132,5.867], [32.792,3.948], 1.137);
    fill(lawn, [[56.592,1.354], [62.119,1.766], [54.522,20.127], [50.637,19.312]], .018);
    tree([56.199,10.173], 6.612);

    // The low oblong planter and sloping handrail in the south entry
    // photo sit behind the pairs of stone bollards.
    const entrance = localFace(39.807, 53.135, -.649);
    const bed = (w: number, d: number) => [[-w+.526,-d],[w-.526,-d],[w,-d+.526],[w,d-.526],
      [w-.526,d],[-w+.526,d],[-w,d-.526],[-w,-d+.526]].map(([u,v]): Point => {
        const [x,,z] = entrance(u,0,v);
        return [x,z];
      });
    pad(granite, bed(3.92, 1.456), .276);
    fill(lawn, bed(3.76, 1.311), .298);
    tree([39.807,53.135], 7.121, .306);
    shrubs([37.411,54.92], [42.157,51.305], 1.163);
    for (const [x,z] of [[47.788,-7.661], [39.79,-10.021], [36.27,18.651],
      [42.408,29.442], [44.621,49.281], [35.355,57.932]]) {
      g.add(new SphereGeometry(.308,10,6), granite.material, [x,.265,z]);
      k.post(granite, x,z,-.229,.101,.254,.223,8);
    }
    for (const [x,z] of [[52.434,-21.27], [42.911,-8.154], [28.367,-23.838],
      [49.723,5.171], [44.721,17.117], [43.437,51.561], [36.008,56.124]]) {
      k.post(steel,x,z,-.244,3.247,.081,.058,7);
      k.post(light,x,z,3.109,3.527,.071,.191,8);
      k.post(steel,x,z,3.512,3.629,.206,.205,8);
    }
    fill(lawn, [[-32.336,-75.721], [-23.557,-74.099], [-26.678,33.902], [-33.338,26.519]], .017);
    alley([-27.963,-72.326], [-29.479,32.958], 16, 9.356, 1.315);
    fill(lawn, [[-24.426,34.119], [20.471,83.417], [11.919,93.819], [-31.744,53.217]], .024);
    alley([-23.276,40.582], [13.211,86.218], 8, 9.276, 1.152);
    shrubs([-23.11,49.857], [11.471,87.152], 2.453);
    return k.build();
  },
};
