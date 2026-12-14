// Scene space is 640². The prop, gaze, and anticipation beats share a timeline.
import { at, circle, cream, gold, heart, ink, line, moon, opacity, p, pink, rect, star, t } from './rig.mjs';
import { turningCube } from './cube-motion.mjs';

const row = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const oval = (x,y,w,h,c) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
const twilight = '<defs><linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#191d54"/><stop offset=".65" stop-color="#414998"/><stop offset="1" stop-color="#9781ee"/></linearGradient><clipPath id="sky-window"><circle cx="320" cy="299" r="264"/></clipPath></defs>';
const sky = art => twilight + '<g clip-path="url(#sky-window)">' + circle(320,299,265,'url(#dusk)') + art + '</g>';
const stars = a => row(35,i=>{
  const x = 72+(i*97)%501, y = 44+(i*137)%316;
  return i % 5 ? circle(x,y,1.3+i%3,cream) : at(a(star(i%2?cream:gold),
    [[0,t(0,0,0,.26)],[20+i,t(0,0,35,.85)],[76,t(0,0,90,.26)]]), x,y);
});

export function registerSkyStories(add) {
  add('aurora','拧亮极光','Northern lights','拧好最后一层，山谷上空亮起了极光。','The last turn lights up the sky above a snowy valley.',({a,pet,glints})=>{
    const ribbon = '<defs><linearGradient id="curtain" x2="0" y2="1"><stop stop-color="#49ffde" stop-opacity="0"/><stop offset=".62" stop-color="#3effbd" stop-opacity=".5"/><stop offset=".90" stop-color="#84ffdb"/><stop offset="1" stop-color="#a9ecff"/></linearGradient></defs>'
      +p('M-40 0H720V100Q580 88 477 187T286 184T-40 288Z','url(#curtain)')
      +line('M-40 288C112 150 191 120 286 184S420 254 477 187Q580 88 720 100','#acffde',5);
    const lights = a(ribbon,[[0,t(-78,-60)+opacity(.12)],[35,t(-38,-26)+opacity(.32)],[51,t(0,15)+opacity(1)],[78,t(48,-7)+opacity(1)],[96,t(-78,-60)+opacity(.12)]]);
    const peaks = p('M0 404 118 280 195 361 316 224 470 368 540 299 640 387V590H0Z','#7976bc')
      +p('M71 330 118 280 157 321 121 305 112 320 104 311ZM248 301 316 224 382 288 332 269 322 288 307 267Z','#dad3fc')
      +p('M0 330 184 431 412 345 497 365 592 287 660 333V575H0Z','#263468')
      +row(13,i=>at(p('M0-74-18-37H-9L-26-8H-14L-35 19H35L14-8H26L9-37H18Z','#182351'),53+i*46,438+27*Math.sin(i),.65+i%3*.21))
      +p('M0 470Q145 422 298 474T660 438V605H0Z','#d5edff');
    const cube = turningCube(a,120,{alg:'U2',moves:["U'","U'"],beats:[[10,23],[29,42]]});
    return sky(stars(a)+lights+peaks)+oval(320,543,183,16,'#9daed8')
      +pet({scale:.6,y:502})+at(cube,303,519)+a(glints(196,495)+glints(385,470),[[0,opacity(0)],[40,opacity(0)],[47,opacity(1)],[76,opacity(1)],[92,opacity(0)]]);
  },.62);

  add('sakura','花粉喷嚏','Petal sneeze','一片花瓣在鼻尖挠痒。阿嚏！满树樱花都飞了起来。','A petal tickles a nose. One sneeze sets the whole tree dancing.',({a,pet})=>{
    const petal = p('M0 0C-26-7-28-41-8-39L0-31 7-39C29-42 26-8 0 0Z','#ff98b4');
    const flower = row(5,j=>at(petal,0,0,1,j*72))+circle(0,0,9,'#ffe39e')+row(5,j=>at(circle(0,-13,2.1,cream),0,0,1,j*72));
    const limb = line('M604 93Q499 138 433 120T235 144M388 118Q319 115 277 69M525 117Q495 167 450 187','#713e55',13)
      +row(13,i=>at(flower,...[[590,89],[535,115],[504,165],[444,178],[457,127],[403,115],[351,109],[316,98],[270,66],[301,133],[238,148],[197,115],[152,136]][i],.5+i%4*.145,23*i))
      +row(6,i=>at(p('M0 0Q6-27 40-28Q31 1 0 0','#69b998'),179+65*i,96+i%3*34,.84,22*i-86));
    const bloom = a(limb,[[0,t()],[48,t()],[53,t(0,-6,6)],[61,t(0,3,-3)],[73,t()]],'604px 93px');
    const flurry = row(19,i=>{
      const x=75+i*79%478,y=59+i*53%118;
      return at(a(petal,[[0,t()+opacity(0)],[49+i*.55,t()+opacity(0)],[55+i*.55,t(-9,25,36)+opacity(1)],
        [67+i*.65,t((i%2?66:-55),110+i*71%120,145,.55,1)+opacity(1)],[88+i*.5,t(18-i%3*30,355+i%4*16,320)+opacity(0)]]),x,y,.42+i%4*.16);
    });
    const tickle = a(petal,[[0,t(247,132,42,.2)+opacity(0)],[8,t(205,152,60,.62)+opacity(1)],[23,t(92,298,-20,.72)+opacity(1)],[38,t(257,419,78,.62)+opacity(1)],[46,t(260,413,89,.68)+opacity(1)],[51,t(248,428,95,.7)+opacity(1)],[69,t(45,285,-142,.78)+opacity(0)]]);
    return bloom+pet({scale:.66})+flurry+tickle+at(flower,474,546,.69,14)+at(petal,117,544,.66,-55);
  },.68);

  add('airmail','星际邮差','Star mail','趴上长翅膀的信封，绕过土星，把一颗心送给你。','A winged envelope loops past Saturn with a heart for you.',({a,pet})=>{
    const planet=at(circle(0,0,62,'#f5a479')+p('M-61-9Q0 7 61-9L58 15Q0 36-58 15Z','#ffd06d')
      +p('M-61-10C-136-4-109 35 0 35S136-4 61-10V1C114 12 67 21 0 21S-114 12-61 1Z',cream),181,169,.94,-19);
    const feather = p('M0 0Q36 0 99-54Q122-47 89-9Q114-14 94 11Q114 11 78 37Q34 59 0 34Z','#c5deff')
      +p('M0-5Q49-14 99-54Q117-49 82-11L54 1Q90-11 99-8Q99 12 49 21Q73 19 85 20Q75 40 0 32Z',cream);
    const wing = a(feather,[[0,t(0,0,22)],[13,t(0,0,-28)],[25,t(0,0,22)],[38,t(0,0,-28)],[50,t(0,0,22)],[63,t(0,0,-28)],[75,t(0,0,22)],[88,t(0,0,-28)],[100,t(0,0,22)]]);
    const envelope=at(wing,146,-12)+'<g transform="translate(-146 -12) scale(-1 1)">'+wing+'</g>'
      +rect(-154,-57,308,146,'#aabcee',19)+rect(-154,-62,308,140,cream,19)
      +p('M-151-48 0 34 151-48 0 6Z','#849bd8')+p('M-150-50-133-62H133L150-50 0 22Z','#e3f1ff')
      +line('M-143 66-42 4M143 66 42 4','#c2d8ed',5)+circle(0,22,34,'#c62a46')+circle(0,19,31,'#f4495c')+at(heart,0,20,.84);
    const mail=pet({scale:.53,y:396})+at(envelope,320,451);
    return sky(stars(a)+planet+at(moon,493,213,.63,-18))
      +a(mail,[[0,t(-22,6,-6)],[27,t(0,-29,2)],[53,t(26,4,6)],[78,t(0,-12,0)],[100,t(-22,6,-6)]],'320px 396px')
      +row(3,i=>at(a(heart,[[0,t(0,60,0,.1)+opacity(0)],[20+i*9,t(0,28,0,.2)+opacity(0)],[45+i*9,t(0,-10,16,1)+opacity(1)],[75+i*9,t(-21,-90,-8,.4)+opacity(0)]]),127+i*32,347-i*32,.66+i*.14));
  },.55);
}
