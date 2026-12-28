import { localFace, type Face } from './space-shanghai-block';
import { arc, depth, floors, half, north, pair, range, rect, south, street, type Kit, type Mat } from './space-bund-rock-museum-kit';

type Sash = { u: number; low: number; high: number; w: number; rows: number; columns: number; pane: Mat };
const hole = ({u,w,low,high}:Sash) => rect(u-w/2,low,u+w/2,high);

function sash(k: Kit, f: Face, {u,w,low,high,rows,columns,pane}: Sash) {
  const {box,sheet,m} = k;
  const y=(low+high)/2, h=high-low;
  sheet(f,u,y,-.191,w+.009,h+.011,pane);
  for(const s of pair) box(f,u+(w-.035)*s/2,y,-.172,.042,h+.008,.064,m.black);
  for(const j of range(rows+1))
    box(f,u,low+h*j/rows,-.166,w-.025,j===0||j===rows?.044:.023,.057,m.black);
  if(columns===2) box(f,u,y,-.155,.026,h-.011,.061,m.black);
  box(f,u,low-.027,-.065,w+.091,.06,.219,m.trim);
}

// The long south wall is exposed over the lane. The old library has twelve
// narrower windows, whereas the museum above has three groups of three.
function alleyWindows(k: Kit) {
  const {cut,box,m} = k;
  const sashes:Sash[]=[];
  function row(n:number, centres:number[], w:number, lo:number, hi:number, rows:number, columns:number) {
    for (const [i,u] of centres.entries()) {
      const pane = n===0 || n===4 ? m.glass : (i+n)%5===0 ? m.warm : (i+n)%3===0 ? m.sky : m.smoke;
      sashes.push({u,low:lo,high:hi,w,rows,columns,pane});
    }
  }
  const triplets=[9.12,15.09,21.13].flatMap(u=>[u-1.52,u,u+1.52]);
  row(0,triplets.slice(2),1.068,1.393,3.678,2,1);
  row(1,triplets,1.081,5.51,8.802,6,2);
  row(2,range(12).map(i=>6.842+i*1.494),.748,10.697,13.283,7,1);
  row(3,triplets,1.229,15.117,17.289,6,2);
  row(4,triplets,1.229,19.427,20.904,4,2);
  cut(south,rect(6.03,-.113,24.079,22.063),-.333,.333,m.lime,sashes.map(hole));
  k.lining(south,rect(6.039,.528,24.05,21.915),-.34,sashes.map(hole));
  for(const a of sashes) sash(k,south,a);
  for(const y of [1.321,5.46,10.64,15.06,19.374]) box(south,15.042,y,.009,18.04,.067,.065,m.trim);
  // The north wall backs onto the adjacent building. Only the top café
  // receives an opposing ribbon of windows on this side.
  cut(north,rect(-26.342,-.092,-6.03,22.065),-.366,.366,m.lime);
  box(north,-16.182,11.198,-.372,20.313,21.38,.052,m.plaster);
  for(const face of [south,north]) {
    const sign=face===south?1:-1;
    const end=face===south?24.05:26.36;
    for(const i of range(6)) {
      const t=floors[i];
      box(face,sign*(end+6.04)/2,t-.115,-.009,end-6.04,.046,.041,m.trim);
    }
    const u=sign*5.969;
    k.cyl(face(u,11.302,.083),.052,22.605,m.zinc);
    for(const i of range(10)) box(face,u,.716+2.386*i,.068,.153,.051,.138,m.zinc);
    box(face,sign*(end+6.032)/2,.154,.009,end-6.032,.34,.052,m.trim);
  }
}

function westReturn(k: Kit, face:Face) {
  const { cut, box, sheet, m }=k;
  const left=face===north, sign=left?-1:1;
  const limits = (d0:number,d1:number) => left ? [-d1,-d0] as const : [d0,d1] as const;
  const [a,b]=limits(1.31,3.036);
  const [u,v]=limits(1.213,3.035);
  const first=left?arc(-1.896,2.383,.468,Math.PI/8,15*Math.PI/8,7):rect(1.496,1.784,2.236,2.701);
  cut(face,rect(a,-.085,b,4.165),-.34,.34,m.stone,[first]);
  if (!left) {
    sheet(face,1.861,2.26,-.151,.756,1.024,m.glass);
    box(face,1.861,2.245,-.115,.045,.945,.076,m.black);
  }
  box(face,(a+b)/2,4.31,-.134,b-a,.334,.337,m.trim);
  const wing:Sash[]=(left?[[19.242,20.871]]:
    [[4.553,6.212],[7.256,8.96],[10.56,12.899],[14.957,17.235],[19.242,20.871]])
    .map(([low,high])=>({u:1.766*sign,low,high,w:.574,rows:2,columns:1,pane:left?m.smoke:m.glass}));
  cut(face,rect(u,4.473,v,21.975),-.368,.368,m.brick,wing.map(hole));
  for(const w of wing) sash(k,face,w);
  box(face,(u+v)/2,22.688,-.182,v-u,1.458,.386,m.trim);
  for(const y of [22,23.194]) box(face,(u+v)/2,y,.003,v-u,.049,.062,m.chalk);

  const [l,r]=limits(3.026,6.026);
  const stair:Sash[] = (left?[[2.19,2.54],[9.01,9.259],[13.283,13.587],[17.52,17.89]]:
    [[1.784,2.724],[5.713,7.083],[8.12,10.01],[11.729,13.901],[15.552,17.364],[20.061,21.921]])
    .map(([low,high])=>({u:4.174*sign,low,high,w:.747,rows:left?1:2,columns:1,pane:left?m.black:m.glass}));
  cut(face,rect(l,-.117,r,22.062),-.364,.368,m.stone,stair.map(hole));
  for(const opening of stair) sash(k,face,opening);
  // The south stair has a continuous limewashed inner face around the original reveals.
  if(!left) k.lining(face,rect(1.414,.534,5.721,21.956),-.389,[first,...wing.map(hole),...stair.map(hole)]);
}

function serviceStair(k: Kit) {
  const {box,cut,sheet,m}=k;
  // The short stair volume stepping out towards the National Industrial
  // Bank is visible on the east and west elevations and the 1F / 6F plans.
  const a=24.061, b=26.351, outer=half+2.057;
  const west=localFace(0,-a,0), east=localFace(0,-b,Math.PI);
  const windows:Sash[] = [1.23,5.43,9.56,13.74,17.92,22.11,26.18]
    .map((low,i)=>({u:7.099,low,high:low+1.85,w:1.449,rows:4,columns:2,pane:i===2?m.warm:m.smoke}));
  cut(west,rect(5.926,-.109,outer,29.046),-.269,.269,m.lime,windows.map(hole));
  for(const w of windows) sash(k,west,w);
  box(south,(a+b)/2,14.436,1.999,b-a-.022,29.212,.098,m.lime);
  box(east,-7.144,14.452,-.124,2.225,29.183,.248,m.lime);
  // Width of the overrun follows both elevations. The maintenance door
  // next to its highest stair window opens onto the flat roof.
  box(south,25.205,25.458,-1.769,b-a-.028,7.211,3.283,m.lime);
  box(south,25.205,29.093,-.678,b-a+.077,.109,5.549,m.trim);
  box(south,25.205,29.153,-.678,b-a-.101,.021,5.407,m.zinc);
  box(west,4.621,26.685,.019,1.636,2.256,.128,m.trim);
  for(const s of pair) {
    box(west,4.621+.371*s,26.621,.086,.729,2.116,.034,m.zinc);
    box(west,4.621+.372*s,26.623,.103,.676,2.043,.029,m.lime);
    box(west,4.621+.101*s,26.524,.155,.033,.304,.097,m.zinc);
  }
  box(south,25.204,27.739,2.061,1.246,.607,.033,m.zinc);
  for(const i of range(10)) sheet(south,25.204,27.48+i*.057,2.082,1.194,.022,m.black);
  for(const f of [north,south]) {
    const s=f===south?1:-1;
    const end=depth-.227;
    box(f,s*(b+end)/2,11.272,-.19,end-b+.033,22.724,.36,m.lime);
    box(f,s*(b+end)/2,22.65,-.128,end-b+.054,.085,.282,m.trim);
  }
}

function roofWindows(k: Kit) {
  const {box,m,cut}=k;
  for(const f of [south,north]) {
    const s=f===south?1:-1, end=s===1?24.077:26.351;
    const bays:Sash[]=range(9).map(i=>({u:s*(6.83+i*2.041),low:23.359,high:24.974,w:1.015,rows:3,columns:2,pane:m.glass}));
    const [u,v] = s===1?[3.026,end]:[-end,-3.026];
    cut(f,rect(u,22.047,v,25.615),-.347,.355,m.lime,bays.map(hole));
    k.lining(f,rect(u+.121,22.036,v-.103,25.495),-.355,bays.map(hole));
    for(const w of bays) sash(k,f,w);
    box(f,(u+v)/2,25.631,-.126,v-u+.049,.064,.362,m.trim);
    box(f,(u+v)/2,25.436,-.007,v-u,.088,.086,m.trim);
  }
  // The west parapet hides most of the sixth storey from the pavement.
  box(street,0,23.692,-3.18,2*half-.056,3.864,.272,m.lime);
  box(street,0,25.632,-3.123,2*half,.071,.334,m.trim);
  box(street,0,22.074,-2.022,12.089,.214,1.868,m.floor);
  box(street,0,23.438,-1.287,6.256,2.847,.178,m.lime);
  for(const sign of pair) {
    box(street,4.658*sign,23.437,-2.063,3.073,.095,1.997,m.trim);
    box(street,3.151*sign,24.063,-2.081,.147,1.441,2.027,m.lime);
  }
}

export function sideElevations(k: Kit) {
  for(const f of [south,north]) westReturn(k,f);
  alleyWindows(k);
  serviceStair(k);
  roofWindows(k);
}
