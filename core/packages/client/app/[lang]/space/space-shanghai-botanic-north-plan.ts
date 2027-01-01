import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { offsetPoint } from './space-shanghai-plan-path';

// Local metres east and south. Keep the lake, clearings and raised promenade
// in one coordinate system. The centre lines and short axes are estimated from the roofline.
export const northPark = ([u,v]:Point):Point => [u-6270,v+10910];
const water = (id:string, loop:Plan):ShanghaiPolygon =>
  ({id,kind:'water',points:[...loop,loop[0]].map(northPark)});

export const northWaters = [
  water('botanicColdHousePond',[
    [598,399],[612,400],[627,395],[638,383],[644,370],[656,364],[672,362],[690,359],[697,363],
    [702,373],[711,375],[718,364],[728,360],[742,365],[753,360],[761,367],[770,369],[776,362],
    [791,365],[805,364],[827,358],[837,348],[842,352],[841,378],[844,388],[839,402],[829,406],
    [806,402],[799,405],[791,398],[778,398],[772,408],[776,426],[770,435],[760,439],[752,436],
    [748,428],[738,434],[723,441],[703,459],[684,469],[662,471],[643,466],[632,456],[630,445],
    [638,430],[634,419],[625,411],[614,415],[610,412],[598,412],
  ]),
  water('botanicWetland',[
    [446,388],[456,387],[469,395],[481,393],[495,374],[510,360],[530,347],[545,343],[560,346],
    [573,353],[581,375],[579,394],[586,402],[586,412],[577,418],[572,441],[563,462],[554,466],
    [558,456],[564,444],[564,429],[552,419],[545,416],[543,405],[553,401],[567,398],[569,385],
    [563,361],[556,354],[541,353],[516,365],[502,381],[490,395],[474,405],[474,428],[468,450],
    [479,466],[494,472],[511,468],[527,475],[543,471],[553,475],[552,486],[546,492],[532,490],
    [510,482],[482,485],[468,480],[451,464],[449,448],[455,429],[455,413],[440,399],
  ]),
  // The two banks flank footbridge way/152856062. End the eastern bend
  // where the mapped channel resumes, without a second sheet of water.
  water('botanicZhangjiatang',[
    [382,540],[398,569],[454,568],[517,560],[560,550],[580,548],[633,554],[688,550],[740,531],
    [795,513],[845,501],[873,500],[917,507],[952,501],[984,487],[1010,473],[1046,469],[1079,478],
    [1096,495],[1100,513],[1092,540],[1083,568],[1079.7,612.8],[1055.7,615.9],[1056,581],[1067,541],
    [1071,520],[1062,504],[1046,497],[1020,497],[985,515],[951,526],[918,530],[875,523],[850,524],
    [796,536],[746,551],[700,570],[671,575],[629,578],[579,571],[526,584],[474,590],[396,596],
  ]),
];

// Length and peak height from the published construction survey,
// doi:10.12677/wjf.2026.151015, section 3.1.
export const shells = [
  { key:'alpine', centre:[647,330] as Point, axis:.694, radius:16, half:9.57, height:13.95 },
  { key:'subalpine', centre:[686.6,322] as Point, axis:2.284, radius:20.45, half:15.63, height:19.65 },
];
export type Shell = (typeof shells)[number];
export function shellPoint(h:Shell, along:number, across:number):Point {
  const c=Math.cos(h.axis), s=Math.sin(h.axis);
  return [h.centre[0]+along*c-across*s,h.centre[1]+along*s+across*c];
}
export const shellLots = shells.map((h):ShanghaiPolygon => ({
  id:'botanic-'+h.key,kind:'building',height:h.height,
  points:Array.from({length:49},(_,i)=>{
    const a=Math.PI*i/24;
    return northPark(shellPoint(h,Math.cos(a)*h.radius,Math.sin(a)*h.half));
  }),
}));

function path(points:Plan,width:number, level=-.603, grade?:(p:Point)=>number) {
  const strip=points.map((p,i)=>({
    left:offsetPoint(points,i,-width/2),right:offsetPoint(points,i,width/2),
    centre:p,y:grade?grade(p):level,
  }));
  return {points,width,strip};
}

// The north ramp starts beyond the full width of the intersecting lake path.
// Use a separate short deck with ramps rather than raising its entire run.
export const lakeCrossing = path([345,354.5,361.7,364,369,376,383,390,398,405,412,421].map(v=>
  [v<361.7?781.3+(361.7-v)*.9/23.3:781.3+(v-361.7)*12.7/150.2,v] as Point),
  3.68,0,([,v])=>-.195-.4*Math.max(0,Math.min(1,(364-v)/9.5),Math.min(1,(v-405)/16)));
export const parkPaths = [
  path([[403,562],[465,559],[513,553],[558,542],[583,540],[636,546],[676,543],[733,525],[793.5,505.5],
    [850,493],[876,493],[923,499],[951,493],[978,482],[1002,468]],3.8,-.607),
  path([[584,513],[577,487],[576,472],[581,457],[595,439],[596,421],[593,402],[589,377],[587,353],
    [591,342],[607,337],[621,339],[646,350],[659,354],[675,354],[694,350],[711,344],[733,340],
    [749,344],[762,352],[781.73,351]],4.65),
  path([[586,351],[592,331],[615,301],[629,286],[657,273],[704,262],[724,265],[745,275]],4.35,-.593),
  path([[617,301],[628,313],[637,311],[655,303],[670,306],[682,297],[700,288],[711,287],[718,302],
    [714,321],[705,336],[684,350]],2.75,-.588),
  path([[579,515],[596,521],[618,529],[640,530],[664,525],[684,513],[706,492],[727,477],[744,471],
    [761,470],[792,481],[810,480],[837,469],[866,465],[902,469],[923,465],[940,449],[945,426],[932,411],
    [921,393],[921,372],[931,356],[945,327],[939,294],[925,273],[890,256],[866,258]],5.3,-.6),
  path([[694,507],[680,502],[664,485],[649,475],[631,471],[610,461],[594,446],[592,434]],2.38,-.59),
  path([[727,477],[743,484],[745,498],[736,512],[725,516],[709,514],[697,507]],2.27,-.587),
  path([[895,466],[900,480],[919,490],[939,487],[954,476],[967,461],[967,447],[961,434],[943,430]],2.52,-.59),
  lakeCrossing,
];

export function paveNorthPark(terrain:ShanghaiTerrain) {
  for (const {strip} of parkPaths) {
    for (let i=1;i<strip.length;i++) {
      const a=strip[i-1],b=strip[i];
      const [x,z]=northPark(a.centre),dx=b.centre[0]-a.centre[0],dz=b.centre[1]-a.centre[1];
      const pad=([u,v]:Point,t:number)=>northPark([u+t*dx,v+t*dz]);
      terrain.addPaving([pad(a.left,-.00005),pad(a.right,-.00005),pad(b.right,.00005),pad(b.left,.00005)],(u,v)=>{
        const t=((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz);
        return a.y+Math.min(1,Math.max(0,t))*(b.y-a.y);
      });
    }
  }
}
