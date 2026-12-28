import { between, front, localFace, planPoint, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import {
  expand, face, fillet, pitch, plot, point, rect, roof, service, signs, xyz, type Site,
} from './space-shanghai-qiantan-taikoo-kit';
import { portal } from './space-shanghai-qiantan-taikoo-arcade';
import { readingCourt } from './space-shanghai-qiantan-taikoo-books';
import { skyLoop } from './space-shanghai-qiantan-taikoo-loop';

function pergola(k:Site,f:Face,y:number) {
  const {m,beam,g}=k;
  for(const side of signs){
    for(const u of [-4.63,0,4.63])beam(f,u,y+1.414,side*1.68,.098,2.832,.098,m.bronze);
    beam(f,0,y+2.827,side*1.68,10.3,.155,.206,m.bronze);
    beam(f,0,y+2.734,side*1.68,9.79,.049,.075,m.night);
    for(const u of [-2.39,2.39]){
      for(let j=0;j<5;j++)beam(f,u,y+.481,side*(.959+j*.128),3.36,.077,.111,m.teak);
      for(const dx of [-1.39,1.39])beam(f,u+dx,y+.217,side*1.211,.094,.458,.546,m.dark);
    }
  }
  for(let i=-15;i<=15;i++){
    const u=i*.329;
    const t=2.996+.047*Math.cos(i*.4);
    g.beam(f(u,y+t,-2.09),f(u,y+t,2.09),.144,m.teak,.151);
  }
}

function readingLawn(k:Site) {
  const {m,plate,band,trim,beam,tree}=k;
  const high=pitch[4];
  // The green roof sits inside the raised part of the track. The inner
  // lane opens to the lawn twice. No parapet cuts across either threshold.
  const raw:Plan=[[531,621],[534,587],[545,563],[553,550],[580,557],[646,588],[668,600],
    [669,614],[654,629],[544,629]];
  const shop=fillet(plot(raw),4.06,6);
  const cladding=expand(shop,-.41);
  band(cladding,roof-.021,high-.42,m.bay);
  band(cladding,roof+.048,roof+.43,m.wood,.068);
  band(cladding,high-1.34,high-.39,m.wood,.062);
  band(cladding,high-1.423,high-1.344,m.night,.086);
  plate(shop,high,.581,m.wood);
  trim(shop,high+.034,.226,.19,m.bronze);
  plate(expand(shop,-.22),high+.032,.061,m.grass);
  const shopFront=front(point(580,557),point(646,588));
  beam(shopFront,0,roof+3.574,-.37,16.21,1.26,.229,m.wood);
  k.letters('TSUTAYA BOOKSTORE',shopFront,roof+3.54,14.95,.628,-.232);
  for(const side of signs){
    const x=side*11.98;
    beam(shopFront,x,roof+2.44,-.309,4.705,4.78,.354,m.bush);
    for(let i=-4;i<=4;i++)beam(shopFront,x+i*.447,roof+2.44,-.089,.056,4.783,.115,m.wood);
    beam(shopFront,x,roof+.213,.124,4.91,.426,.799,m.teak);
    for(let i=-5;i<=5;i++)k.crown(planPoint(shopFront,x+i*.423,.182),roof+.513,.477,.284,i%3===0?m.lime:m.turf,i);
  }
  for(const x of [570,627])beam(face(x,629),0,high+.052,0,8.59,.084,1.74,m.pave);
  // Planted walls hide the plant room within the raised garden.
  const core=face(586,594,.428);
  const shell=fillet(rect(core,0,0,22.18,9.22),1.11,4);
  plate(shell,high+3.48,3.494,m.bush);
  plate(expand(shell,.308),high+3.734,.365,m.wood);
  plate(expand(shell,-.388),high+3.762,.068,m.pave);
  for(const s of signs){
    beam(core,0,high+2.95,s*4.60,20.96,.777,.084,m.teak);
    beam(core,0,high+2.53,s*4.652,20.65,.059,.046,m.night);
    for(let j=-10;j<=10;j++)beam(core,j*.943,high+1.419,s*4.659,.088,2.335,.092,m.bronze);
  }
  for(const x of [-5,4.5]){
    beam(core,x,high+3.919,0,3.43,.32,2.61,m.grey);
    beam(core,x,high+4.095,0,3.05,.059,2.25,m.vent);
  }
  k.planting(plot([[576,580],[614,598],[627,605]]),high+.033,1.08,.71,26,2,true);
  pergola(k,face(614,619),high+.036);
  for(const [x,z,h,a] of [[549,581,3.23,1],[541,599,3.51,3],[561,615,3.11,5],[654,614,2.77,6]]){
    const ring=roundedPlan(face(x,z),1.28,1.09,2.1,14);
    k.flowerBed(ring,high+.025,.5,m.lime);tree(point(x,z),high+.474,h,a);
  }
  const seats=face(548,611,-.612);
  for(const u of [-1.33,1.33]){
    beam(seats,u,high+.182,0,.73,.32,1.94,m.bronze);
    beam(seats,u,high+.383,.08,.85,.113,2.25,m.teak);
    k.g.beam(seats(u,high+.43,-.88),seats(u,high+.87,-1.42),.706,m.teak,.098);
  }
  readingCourt(k);
}

function bookshopEaves(k:Site) {
  const {m,plate,band,beam,planting}=k;
  // Low north-facing shop bars leave the central glass roof exposed.
  const high=pitch[4]-.175;
  const bars:Plan[]=[
    [[615,514],[624,498],[752,550],[738,579],[695,558],[672,545]],
    [[542,462],[565,452],[593,464],[581,487],[555,480],[538,478]],
  ];
  for(const [i,raw] of bars.entries()){
    const p=fillet(plot(raw),1.73,4);
    band(p,roof,high-.378,i===0?m.shop:m.bay);
    plate(expand(p,.33),high,.519,m.wood);
    plate(expand(p,-.31),high+.073,.124,m.grass);
    band(p,high-1.353,high-.349,m.bush,.014);
    band(p,high-1.431,high-1.356,m.night,.03);
    const [a,b]=i===0?[point(624,498),point(752,550)]:[point(565,452),point(593,464)];
    const n=i===0?28:8;
    for(let j=1;j<n;j++){
      const q=between(a,b,j/n);
      k.g.beam(xyz(q,roof),xyz(q,high-1.28),.106,m.bronze);
    }
  }
  service(k,face(717,550,.423),high+.08,11.28,3.65,1.33);
  const f=face(568,488,-2.695);
  beam(f,0,roof+.241,0,6.6,.465,.575,m.teak);
  planting(plot([[544,482],[557,485],[575,493]]),roof,.94,.763,13,2.9,true);
  planting(plot([[551,539],[545,551],[541,561],[536,574],[533,590]]),roof,1.173,.82,24,1.89,true);
  planting(plot([[556,546],[562,547],[570,549]]),roof,1.079,.727,9,2.08);
  k.tree(point(562,547),roof+.632,3.179,1.07);
  for(const [x,z] of [[533,589],[542,558]]){
    const bench=face(x,z,-1.15);
    beam(bench,0,roof+.241,-.69,3.111,.41,.48,m.bronze);
    for(let j=0;j<4;j++)beam(bench,0,roof+.475,-.893+j*.134,3.386,.093,.115,m.teak);
  }
  planting(plot([[641,631],[656,630],[667,624]]),roof,1.027,.921,14,3);
  // Façade ribs and vertical greenery screen an additional service core.
  const outer=face(497,596,.425);
  const r=fillet(rect(outer,0,0,12.81,7.54),1.315,4);
  plate(r,roof+3.912,3.932,m.bush);
  plate(expand(r,.226),roof+4.21,.389,m.bronze);
  plate(expand(r,-.31),roof+4.235,.062,m.pave);
  for(let i=-7;i<=7;i++)beam(outer,.713*i,roof+1.95,3.846,.113,3.78,.154,m.teak);
  const heading=localFace(...point(536,480),.438);
  portal(k,heading,5.134,3.168,roof,2.428);
  beam(heading,0,roof+3.736,0,5.26,1.13,.309,m.wood);
}

export function stoneGarden(k:Site) {
  readingLawn(k);
  bookshopEaves(k);
  skyLoop(k);
}
