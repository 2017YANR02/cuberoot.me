import * as THREE from 'three';
import { both, type Wellness } from './space-shanghai-w-wellness-kit';

// Two stepped shelves. Rubber hexagonal ends keep the lighter pairs in
// place on top while the larger weights sit on the bottom rail.
function dumbbells(k:Wellness) {
  const {m,bar}=k;
  for(const x of [-2.237,0,2.237]){
    bar(m.piano,x,.399,.021,.077,.824,.082,-.196);
    bar(m.carbon,x,.058,.091,.114,.109,.822);
  }
  let n=0;
  for(const row of [0,1]) {
    const span=14-row*2, pitch=row===0?.322:.373;
    const y=.794-row*.394,z=-.143+row*.406;
    for(const s of both){
      bar(m.piano,0,y,z+s*.139,4.49,.047,.127,.139);
      bar(m.silver,0,y+.028,z+s*.112,4.553,.015,.021);
    }
    for(let j=0;j<span;j++){
      const x=(j-(span-1)*.5)*pitch,r=.069+n*.00274;
      const length=.265+n*.00471;
      k.place(x,y+r+.024,z,0,()=>{
        k.add(m.silver,new THREE.CylinderGeometry(.021,.021,length,6).rotateX(Math.PI*.5));
        for(const s of both){
          k.add(m.carbon,new THREE.CylinderGeometry(r,r,.069+.0022*n,6).rotateX(Math.PI*.5),0,0,s*length*.5);
          k.add(m.silver,new THREE.CircleGeometry(r*.371,6).rotateY(s>0?0:Math.PI),
            0,0,s*(length*.5+.035+.0011*n+.003));
        }
      });
      if(j%2)n++;
    }
  }
}

function benchRack(k:Wellness){
  const {bar,m,rod,wheel}=k;
  for(const s of both){
    bar(m.carbon,s*.595,.059,0,.129,.118,1.531);
    bar(m.silver,s*.595,.706,-.429,.082,1.412,.085);
    bar(m.piano,s*.595,1.221,-.359,.094,.054,.169);
    bar(m.piano,s*.595,1.255,-.286,.094,.112,.041);
    bar(m.silver,0,.166,.573*s,.481,.091,.107);
    rod(m.carbon,[0,.064,s*.538],[0,.379,.433*s],.103,.092,false);
    for(let i=0;i<4;i++)wheel(i===1?m.gold:m.piano,s*(.763+i*.067),1.278,-.344,.194-i*.015,.063,12);
    wheel(m.silver,s*1.049,1.278,-.344,.051,.067,8);
  }
  wheel(m.silver,0,1.278,-.344,.026,2.239,8);
  bar(m.carbon,0,.359,0,.228,.117,1.423);
  bar(m.wall,0,.462,-.245,.353,.087,.921,.092);
  bar(m.wall,0,.418,.506,.391,.092,.461,-.054);
}

function unit(k:Wellness,kind:number) {
  const {m,wheel,rod,bar}=k;
  for(const s of both){
    bar(m.piano,.326*s,.074,-.193,.116,.142,1.228);
    bar(m.silver,s*.299,1.041,-.603,.072,1.945,.116);
    bar(m.piano,s*.212,1.015,-.572,.031,1.794,.033);
    wheel(m.carbon,s*.15,1.93,-.534,.087,.049,9);
  }
  bar(m.piano,0,1.951,-.655,.723,.216,.152);
  bar(m.gold,0,1.958,-.565,.277,.033,.031);
  for(let i=0;i<11;i++){
    bar(m.carbon,0,.214+i*.046,-.591,.487,.043,.184);
  }
  bar(m.orange,0,.217+.046*(3+kind),-.471,.066,.022,.077);
  bar(m.silver,0,.771,-.625,.054,.372,.071);
  bar(m.piano,0,1.361,-.576,.023,1.288,.017);
  if(kind<2){
    for(const s of both){
      rod(m.silver,[.314*s,1.871,-.633],[.526*s,1.873,.276],.071,.094,false);
      wheel(m.piano,.516*s,1.857,.25,.092,.053,10);
      rod(m.carbon,[.132*s,1.942,-.546],[.519*s,1.939,.241],.013,.013,false);
      rod(m.carbon,[.513*s,1.851,.316],[.513*s,1.416,.316],.014,.014,false);
      rod(m.silver,[.513*s,1.416,.316],[.513*s,1.292,.201],.023,.023,false);
      wheel(m.piano,.513*s,1.278,.212,.024,.222,8);
    }
    return;
  }
  bar(m.piano,0,.352,.214,.111,.512,.125);
  bar(m.wall,0,.566,.265,.47,.127,.573);
  bar(m.carbon,0,1.048,-.077,.446,.813,.142,-.142);
  if(kind===2){
    for(const s of both) rod(m.silver,[.208*s,.463,.207],[.176*s,.301,.719],.039,.051,false);
    wheel(m.carbon,0,.288,.742,.09,.568,10);
    wheel(m.silver,0,.288,.742,.048,.636,8);
  }else{
    const lift=kind===3?.03:.319;
    for(const s of both) {
      rod(m.silver,[s*.277,1.697,-.514],[s*.481,1.265+lift,-.058],.053,.066,false);
      rod(m.piano,[s*.481,1.265+lift,-.058],[s*.378,1.109+lift,.429],.036,.051,false);
      wheel(m.piano,s*.3,1.097+lift,.424,.031,.232,7);
    }
  }
}

export function weights(k:Wellness) {
  const {m,bar,place,panel}=k;
  bar(m.carbon,17.424,.031,57.245,11.517,.058,11.18);
  place(12.449,.06,56.124,-Math.PI/2,()=>dumbbells(k));
  place(16.664,.06,55.127,-1.247,()=>benchRack(k));
  for(const [x,z,a,t] of [[21.763,53.146,1.571,0],[21.763,55.473,1.571,1],[21.763,58.143,1.571,2],
    [21.763,61.014,1.571,3],[16.456,61.19,Math.PI,4]])place(x,.06,z,a,()=>unit(k,t));
  place(11.646,0,56.003,-Math.PI/2,()=>{
    bar(m.piano,0,1.759,0,7.994,3.399,.099);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*1.987;
      panel(m.spa,x,1.814,.057,1.953,3.092);
      bar(m.gold,x-.986,1.814,.063,.016,3.121,.023);
    }
    bar(m.wick,0,3.404,.113,7.934,.023,.057);
  });
}
