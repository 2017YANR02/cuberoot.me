import { facade, utilityCover, type Facade } from './space-xuhui-elements';
import { curbTop, type AvenueStation } from './space-xuhui-avenue';
import type { Plot } from './space-xuhui-plot';
import type { Plants } from './space-xuhui-botany';
import signs from './space-shanghai-inscriptions.json';

const stop=565.52;
export const shelterBay=(z:number)=>Math.abs(z-stop)<8.8;

// Two illuminated panels facing the bicycle lane. Line art is original.
// There are no route numbers, timetables or commercial photographs.
function poster(f:Facade,u:number,screen:boolean) {
  const z=screen?1:-1;
  f.box('ink',u,1.198,.062,2.651,1.805,.164);
  f.box('opal-face',u,1.197,.151,2.529,1.686,.032);
  f.box('night-face',u,1.28,.173,2.392,1.216,.021);
  for(let j=-13;j<=13;j++) {
    const d=Math.cos(.316*j+.349*z);
    const h=screen?.564+.362*d+.151*Math.sin(j*.768):.892-.726*Math.abs(d);
    const y=screen?1.286+.165*Math.sin(.311*j):.694+h*.5;
    f.box(j%5===0?'honey':screen?'sky-face':'rose-face',u+j*.084,y,.193,.055,h,.014);
  }
  if(screen)f.label('ink','MEDIA',u-.718,.507,.172,.695,.095,.006);
  else f.label('ink','WEST BUND',u-.511,.507,.172,1.109,.103,.006);
  for(let i=0;i<2;i++)f.box('seam',u+.855+i*.076,.54-i*.052,.178,.485-.152*i,.016,.012);
  for(const s of [-1,1]){
    f.box('zinc',u+1.315*s,1.198,.114,.064,1.856,.142);
    f.box('slate',u+1.094*s,-.023,.04,.098,.683,.127);
  }
}

export function mediaBusStop(p:Plot,plants:Plants,survey:(v:number)=>AvenueStation) {
  p.paint('opal-face',0xf1ead9,.02,.408,.553);
  p.paint('night-face',0x162c4a,.04,.5,.088);
  p.paint('sky-face',0x77c5e7,.041,.351,.595);
  p.paint('rose-face',0xe87761,.051,.411,.53);
  const q=survey(stop),a=q.a-Math.PI/2;
  const f=facade(p,q.bikeWest-4.819*q.scale,stop,a);
  f.box('ink',0,2.482,.613,12.31,.171,2.438);
  f.box('zinc',0,2.571,.613,12.351,.04,2.45);
  f.box('chalk',0,2.408,1.857,12.344,.208,.091);
  f.box('honey',0,2.391,1.581,12.18,.019,.094);
  for(let j=-3;j<=3;j++) {
    const u=j*1.888;
    f.pole('slate',u,-.125,curbTop,curbTop+.137,.206,8);
    f.box('ink',u,1.065,-.125,.125,2.733,.172);
    f.beam('steel',[u,2.063,-.048],[u,2.416,.721],.085);
    f.box('zinc',u,2.383,.599,.087,.049,2.337);
    if(j===0||j===3||j===-3)continue;
    f.box('rail',u,1.011,-.082,1.866,2.528,.021);
    f.box('silver',u,1.428,-.068,1.819,.047,.025);
  }
  for(const s of [-1,1]){
    poster(f,s*4.078,s>0);
    f.box('rail',s*5.662,.936,.583,.013,2.488,1.43);
    f.box('ink',s*5.653,1.076,1.258,.056,2.645,.068);
    f.box('steel',s*5.658,1.317,.683,.07,.051,1.26);
    f.box('slate',s*1.784,curbTop+.223,.644,.098,.446,.455);
    f.box('slate',s*.329,curbTop+.223,.644,.098,.446,.455);
    for(let j=0;j<4;j++)f.box('plank',s*1.156,curbTop+.459,.447+j*.127,2.244,.061,.11);
    f.box('plank',s*1.156,curbTop+.781,.343,2.244,.184,.048);
    f.box('seam',s*1.784,curbTop+.636,.315,.046,.481,.045);
    f.box('seam',s*.329,curbTop+.636,.315,.046,.481,.045);
    const [x,,z]=f.at(s*7.36,0,0);
    p.box('lip',x,curbTop-.012,z,1.38,.13,2.168,q.a);
    p.box('verge',x,curbTop+.037,z,1.25,.077,2.022,q.a);
    plants.bush(x,curbTop+.052,z,.81,.725);
  }
  f.box('ink',0,2.071,.117,3.497,.451,.164);
  f.label('opal-face',signs.longteng,-.811,2.088,.203,1.387,.233,.015);
  f.label('opal-face','LONGTENG AVE',.795,2.068,.203,1.431,.118,.012);
  f.box('zinc',2.107,1.23,.121,.747,1.069,.038);
  f.box('chalk',2.107,1.23,.147,.695,1.039,.026);
  for(let i=0;i<5;i++){
    f.box(i%2?'rust':'smoke',2.105,1.663-.171*i,.164,.6,.046,.009);
    for(let j=1;j<=2;j++)f.box('slate',2.121,1.663-.171*i-.043*j,.163,.529-j*.05,.013,.008);
  }
  const [u,,z]=f.at(6.17,0,.991);
  utilityCover(p,u,curbTop+.003,z,.338);
}
