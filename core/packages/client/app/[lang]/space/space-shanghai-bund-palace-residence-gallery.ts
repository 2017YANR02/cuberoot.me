import { front, length, type Plan, type Point } from './space-shanghai-block';
import { apartment38, both, clear } from './space-shanghai-bund-palace-residence-plan';
import { type House, row } from './space-shanghai-bund-palace-residence-kit';
import { book, loungeChair, table, taskLight } from './space-shanghai-bund-palace-residence-objects';

function screen(k:House,a:Point,b:Point,label='',open=false) {
  const {m,box,fill,place,number}=k;
  const w=length(a,b);
  const f=front(a,b);
  k.face(f,()=>{
    // The dark channel is recessed above the full-height sliding rail.
    box(m.teak,0,clear-.033,0,w+.019,.068,.136);
    box(m.iron,0,clear-.078,.041,w+.016,.025,.077);
    if(!label) {
      box(m.ash,0,1.745,0,w+.021,3.491,.161);
      return;
    }
    const x=w*.5-1.033, l=x-.582, r=x+.582;
    fill(m.ash,-w/2-.024,l,.001,clear-.086,-.082,.081);
    fill(m.ash,r,w/2+.024,.001,clear-.086,-.082,.081);
    fill(m.ash,l,r,2.596,clear-.086,-.082,.081);
    box(m.iron,x,2.592,0,1.151,.028,.149);
    for(const s of both) {
      box(m.grey,x+s*.57,1.296,.003,.025,2.59,.151);
      box(m.teak,x+s*.552,1.296,-.082,.026,2.59,.027);
    }
    const margin=(l+w/2)*.5;
    const title=-w/2+margin;
    number(label,title,1.768,.084,Math.min(margin*1.56,2.618),3.268);
    const selector=x+.782;
    box(m.steel,selector,1.364,.09,.234,.13,.023);
    box(m.iron,selector+.044,1.367,.109,.094,.092,.018);
    box(m.moss,selector+.051,1.398,.122,.043,.012,.007);
    for(const s of both)for(const t of both)box(m.grey,selector+s*.104,1.364+t*.053,.102,.006,.006,.004);
    if(label==='38'||label==='39') {
      number(label,selector,1.515,.088,.093,.068,m.iron);
      // Slim shadow joints at either side of the white removable sign.
      for(const u of [-w/2+.116,l-.094])box(m.grey,u,1.742,.082,.006,3.476,.003);
    }
    if(open) {
      // The sliding leaf parks behind the wall panel on the studio side.
      box(m.ash,x-1.145,1.304,-.138,1.14,2.578,.083);
      box(m.steel,x-1.627,1.074,-.187,.091,.082,.019);
    }else{
      box(m.ash,x,1.289,.027,1.112,2.573,.091);
      box(m.iron,x-.45,1.073,.077,.124,.066,.021);
      box(m.steel,x-.45,1.074,.091,.081,.039,.01);
    }
    const u=title+.052;
    taskLight(k,u,.709,.064);
    if(w>4.1)taskLight(k,x,.624,.056);
    // Small flush panel on the closed rooms, facing the circulation.
    if(!open&&w>4.91)place(x,0,0,()=>{
      box(m.grey,0,1.75,.079,.661,1.225,.009);
      box(m.ivory,0,1.766,.085,.639,1.182,.009);
      box(m.iron,0,1.181,.088,.639,.09,.013);
      box(m.paper,-.201,1.181,.096,.158,.052,.004);
    });
  });
}

function partitions(k:House) {
  const {m,box,fill}=k;
  // Eastern studios 39 to 36. The angle opens the long view from kitchen
  // to stair. The west wing has the opposite splay and a shorter return.
  const A:Point=[6.787,-10.572], [B,C]=apartment38;
  screen(k,A,B,'39');
  screen(k,B,C,'38',true);
  screen(k,C,[21.878,-13.395],'37');
  screen(k,[21.878,-13.395],[24.294,-7.142],'36');
  screen(k,[24.294,-7.142],[30.683,-7.142]);
  fill(m.ash,6.697,6.874,-.004,clear+.014,-10.618,-.31);
  for(const i of row(13)) {
    const z=-10.483+i*.777;
    k.place(6.675,z,i%2?.045:-.045,()=>{
      box(i%2?m.ash:m.ivory,0,1.754,0,.038,3.482,.782);
    });
  }
  const west:Plan=[[40.113,-7.142],[41.909,-7.142],[43.473,-13.399],[47.781,-13.399],
    [51.804,-13.399],[54.126,-13.399],[56.677,-9.183],[61.09,-9.183],[65.732,-9.183],
    [67.121,-6.922],[69.971,-6.922]];
  const rooms=new Map([[1,'35'],[2,'34'],[3,'33'],[6,'32'],[7,'31']]);
  for(let i=1;i<west.length;i++)screen(k,west[i-1],west[i],rooms.get(i-1));
  // Deep concrete columns between rooms are continuous to the oak soffit.
  for(const [x,z,w] of [[11.505,-11.704,.274],[16.679,-13.43,.309],[21.87,-13.374,.397],
    [24.322,-7.091,.319],[30.694,-7.122,.308],[40.085,-7.143,.343],[41.883,-7.128,.349],
    [43.473,-13.396,.291],[47.781,-13.395,.253],[51.799,-13.395,.264],[54.112,-13.385,.281],
    [56.681,-9.185,.286],[61.092,-9.185,.301],[65.734,-9.186,.307],[67.131,-6.934,.289]]) {
    box(m.concrete,x,clear*.5,z,w,clear+.019,w);
    box(m.iron,x,.049,z,w+.017,.103,w+.016);
  }
}

function gathering(k:House) {
  const {m,box}=k;
  // Lounge pairs beside the glazing, with clearance along the broad
  // timber lane. Visible seats trace the positions on the published plan.
  for(const [x,z,yaw] of [[17.903,-15.993,.157],[19.702,-16.011,-.718],
    [23.406,-15.948,.148],[24.955,-15.781,-.807],[42.085,-15.882,.799],
    [43.691,-15.946,-.52],[53.935,-15.563,.602],[55.474,-15.28,-.755]]) {
    loungeChair(k,x,z,yaw);
  }
  for(const [j,[x,z]] of ([[18.861,-15.636],[24.057,-15.563],[42.991,-15.24],[54.779,-14.918]] as Plan).entries()) {
    table(k,x,z,.394,.422);
    if(j%2===0)book(k,x+.059,.424,z,.361,m.indigo);
    taskLight(k,x,z,.052);
  }
  const lights:Plan=[[4.691,-7.084],[4.709,-8.942],[5.021,-10.511],
    [23.292,-12.998],[24.491,-11.283],[25.13,-9.197],[27.744,-8.36],[30.461,-8.46],
    [32.225,-8.686],[34.602,-8.678],[36.481,-8.678],[38.453,-8.635],[40.694,-8.679],
    [41.518,-11.706],[42.529,-13.392],[54.571,-13.908],[56.722,-12.737],
    [57.751,-10.226],[60.476,-10.226],[63.49,-10.193],[66.304,-10.171],[67.978,-8.625]];
  for(const [x,z] of lights)taskLight(k,x,z,.063);
  for(const x of [7.55,11.42,15.57,20.702,43.654,48.777,52.462]) {
    const z=x<25?-16.416:-16.236;
    // Blind cords and narrow convector covers are tucked into the sills.
    box(m.ivory,x,.219,z,1.249,.357,.209);
    for(const y of [.112,.169,.226,.283,.34])box(m.grey,x,y,z+.109,1.147,.014,.009);
    for(const s of both) box(m.iron,x+.421*s,.02,z,.055,.044,.139);
  }
}

export function gallery(k:House) {
  partitions(k);
  gathering(k);
}
