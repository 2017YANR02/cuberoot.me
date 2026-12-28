import { type Face, type Plan, type Point } from './space-shanghai-block';
import { at, indices, sides, type Metropole } from './space-shanghai-bund-metropole-kit';

// Paired stepped M on the lintel, tower cap and Jiangxi Road blade.
function monogram(k: Metropole, f: Face, u: number, y: number, z: number, size: number) {
  const { relief, m }=k;
  for (const s of sides) {
    const path:Plan=[[0,.406],[.32,.5],[.32,.213],[.495,.267],[.495,-.481],
      [.383,-.481],[.383,.111],[.215,.058],[.215,.344],[0,.282]];
    const inset:Plan=[[.017,.198],[.134,.235],[.134,-.475],[.017,-.475]];
    for (const points of [path,inset]) {
      relief(f,points.map(([x,h])=>[u+s*x*size,y+h*size]),z,.052,m.letters);
    }
  }
}

export function brand(k: Metropole, f: Face, y: number, size: number, stack: boolean) {
  const {m, label,box}=k;
  const x=stack?0:size*.629;
  const centre=stack?0:-size*2.182, level=stack?y+size*.821:y;
  for (const s of sides) {
    box(f,centre+s*size*.274,level-.02,-.032,size*.076,size*.572,.154,m.sash);
    box(f,centre+s*size*.145,level-.01,.023,size*.289,.033,.057,m.sash);
  }
  monogram(k,f,centre,level,.039,size);
  const h=stack?y-size*.213:y+size*.128;
  box(f,x,h,.026,4.214*size,.43*size,.065,m.steel);
  label(f,'METROPOLO',x,h,.064,4.125*size,.358*size,m.letters);
  const sub=h-size*.436;
  for (const s of sides) box(f,x+s*size*1.746,(sub+h)/2,-.042,.039,size*.631,.132,m.sash);
  box(f,x,sub,.025,4.093*size,.293*size,.061,m.steel);
  label(f,'JINJIANG HOTELS CLASSIQ',x,sub,.062,4.009*size,.236*size,m.letters);
}

// The hotel blade reads 锦江都城经典酒店 in the restoration photograph.
// Three forms are absent from the common subset. Trace only their metal
// strokes here so every other architectural inscription uses the same font.
const strokes: Record<string, Plan[]> = {
  锦:[
    [[.203,.044],[.092,.29],[.025,.361]], [[.162,.166],[.363,.166]], [[.115,.382],[.343,.382]],
    [[.039,.576],[.385,.576]], [[.222,.38],[.222,.915],[.378,.788]],
    [[.652,.031],[.59,.151]], [[.452,.164],[.886,.164],[.886,.509],[.452,.509],[.452,.164]],
    [[.45,.327],[.89,.327]], [[.426,.9],[.426,.644],[.916,.644],[.916,.875],[.812,.875]], [[.668,.5],[.668,.972]],
  ],
  经:[
    [[.228,.041],[.047,.352],[.26,.325]], [[.335,.204],[.053,.655],[.353,.599]], [[.039,.887],[.358,.795]],
    [[.405,.135],[.877,.135],[.715,.31],[.515,.451],[.36,.499]], [[.673,.328],[.932,.498]],
    [[.43,.591],[.909,.591]],[[.669,.596],[.669,.889]],[[.351,.893],[.96,.893]],
  ],
  典:[
    [[.047,.669],[.959,.669]], [[.151,.662],[.151,.191],[.858,.191],[.858,.668]],
    [[.153,.425],[.85,.425]], [[.388,.054],[.388,.664]],[[.617,.054],[.617,.664]],
    [[.368,.756],[.232,.863],[.067,.941]], [[.628,.754],[.914,.945]],
  ],
};

export function blade(k: Metropole) {
  const {m,jiangxi,box,relief,strap,label}=k;
  const origin=at(jiangxi.f,jiangxi.span/2-.531,1.073,Math.PI/2);
  const blade=at(origin,0,0,Math.PI);
  const hull:Plan=[[-.962,6.069],[-.598,6.069],[0,5.817],[.963,6.069],
    [.963,14.047],[.553,14.047],[.117,14.38],[-.45,14.38],[-.962,14.047]];
  relief(blade,hull,-.256,.512,m.black);
  for (const y of [6.37,8.94,11.613,13.882]) box(jiangxi.f,jiangxi.span/2-.531,y,.246,.361,.125,.679,m.steel);
  for (const s of sides) {
    const f=at(blade,0,s*.256,s===1?0:Math.PI);
    for (const n of indices(3)) {
      const x=-s*(.762+n*.082);
      box(f,x,10.046,.038,.045,7.928,.075,n===0?m.letters:m.sash);
    }
    monogram(k,f,0,13.569,.017,.643);
    const text='锦江都城经典酒店';
    for (const [i,c] of Array.from(text).entries()) {
      const y=12.731-i*.843;
      if (!strokes[c]) {
        label(f,c,0,y,.077,.597,.632,m.letters);
        continue;
      }
      const pixel=([x,h]: Point): Point=>[(x-.5)*.683,y+(.5-h)*.69];
      for (const stroke of strokes[c]) for (let j=1;j<stroke.length;j++)
        strap(f,pixel(stroke[j-1]),pixel(stroke[j]),.076,.049,m.letters);
    }
    for (const v of [5.974,14.109]) {
      for (const j of indices(3)) box(f,s*.391,v+.059*j,.016,.912,.027,.036,m.sash);
    }
  }
}
