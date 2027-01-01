import { printSign } from './space-bund-chen-square-inscriptions';
import { localFace, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { baotunAngle, baotunKey, baotunLots, baotunOrigin, baotunPodium, baotunSign } from './space-shanghai-banks31-jiangnan-plan';

// No. 288 Baotun Road. Stone shops and the lower club stand in front of
// the two taller towers. Walks and the courtyard continue on either side.
// https://img8.jiwu.com/newbuildpic/11/2/16735/16735543_m.jpg
// https://www.fang.com/xiaoqu/sh-1211098368/
export const baotunCourt: ShanghaiSite = {
  key: baotunKey, ways: [], requires: baotunLots,
  build(lots, material, font, roads) {
    const k = landscape('Baotun Road Courtyard', baotunOrigin, baotunAngle, lots, material, roads);
    const { box, paint, g, foundation, light, steel, granite, paving, lawn, fill, pad, strip, alley, shrubs } = k;
    const stone = paint('Honed limestone', 0xd8c6ab, .082, .673, .117, 'cladding');
    const bronze = paint('Burnished brass', 0x8f7051, .383, .391, .098, 'bronze');
    const dark = paint('Polished granite', 0x373531, .226, .352, .081);
    const glass = paint('Shop panes', 0x3c5161, .417, .201, .033, 'glass');

    function door(f: Face, u: number, width: number, club: boolean) {
      const span = width - .896;
      box(dark,u,2.594,.171,width-.263,5.255,.376,f);
      for (const s of signs) {
        box(glass,u+s*span*.244,2.451,.438,span*.478,3.553,.179,f);
        box(bronze,u+s*.119,1.984,.576,.081,1.104,.169,f);
      }
      const w = club ? 9.872 : width+.361, depth = club ? 4.269 : 1.496;
      box(dark,u,4.478,depth/2,w,.354,depth+.171,f);
      box(bronze,u,4.656,depth/2,w+.109,.103,depth+.272,f);
      box(light,u,4.257,depth*.613,w*.771,.086,.206,f);
      for (const s of signs) {
        const x = u+w*s*.415;
        steel.strut(f(x,5.826,.219),f(x,4.726,depth*.847),.074);
      }
      for (let j=0;j<4;j++) {
        const d = 2.847 - j*.394;
        foundation(granite,u,.142+j*.178,d,width+.452,.402,f);
      }
      foundation(granite,u,.679,.628,width+.452,1.729,f);
    }
    function elevation(f: Face, width: number, high: number, front: boolean, club: boolean) {
      const count = Math.max(2, Math.round((width-1.447)/5.15));
      const pitch = (width-1.447)/count;
      const middle = Math.floor((count-1)/2);
      for (let i=0;i<count;i++) {
        const u = pitch*(i+.5-count/2);
        const left = u-pitch/2+.457, right = u+pitch/2-.457;
        if (front && (i===middle || (!club && (i===3 || i===count-4)))) {
          door(f,u,pitch-.723,club);
        } else {
          sheet(glass,f,.618,4.612,left,right,.094,0,0,3,1);
          for (const s of signs) box(dark,u+s*pitch*.14,2.591,.147,.094,4.062,.176,f);
          box(bronze,u,3.261,.181,right-left,.13,.152,f);
          box(dark,u,.594,.175,right-left+.339,.118,.282,f);
          if (front && i%3===1) {
            box(dark,u,4.294,.565,right-left+.447,.198,1.189,f);
            box(light,u,4.174,.792,1.128,.067,.149,f);
          }
        }
        sheet(glass,f,5.84,high-1.067,left+.168,right-.168,.101,0,0,3,1);
        for (const s of signs) box(bronze,u+s*pitch*.119,7.316,.149,.133,3.046,.159,f);
        box(dark,u,5.827,.183,right-left+.031,.162,.354,f);
      }
      for (let i=0;i<=count;i++) {
        const u = pitch*(i-count/2);
        box(stone,u,high/2,.169,.752,high+.082,.409,f);
        box(stone,u,high-.872,.263,.89,.36,.568,f);
        if (i%2===0 && front) {
          box(bronze,u,2.948,.426,.168,1.134,.151,f);
          box(light,u,2.953,.517,.118,1.038,.092,f);
        }
      }
      box(dark,0,.298,.108,width,.623,.249,f);
      box(stone,0,5.134,.12,width+.606,.688,.396,f);
      box(bronze,0,5.491,.352,width+.722,.09,.196,f);
      box(stone,0,high-.336,.117,width+.832,.64,.669,f);
      box(bronze,0,high+.036,.192,width+.913,.138,.679,f);
    }
    for (const [i, {x,z,w,d,h,angle}] of baotunPodium.entries()) {
      const at = localFace(x,z,angle);
      foundation(stone,0,h,0,w,d,at);
      box(granite,0,h+.063,0,w-.698,.142,d-.622,at);
      for (const s of signs) {
        const edge: Face = (u,y,v = 0) => at((w/2+v)*s,y,-s*u);
        const end: Face = (u,y,v = 0) => at(s*u,y,(d/2+v)*s);
        elevation(edge,d,h,s>0,i===0);
        elevation(end,w,h,false,i===0);
      }
      if (i===0) {
        box(stone,0,h+.733,.283,w-.526,1.384,10.592,at);
        box(bronze,0,h+1.485,.283,w-.469,.172,10.927,at);
        box(granite,0,h+1.582,.283,w-1.247,.136,10.116,at);
      } else {
        box(lawn,0,h+.189,0,w-1.499,.16,d-4.919,at);
        for (const s of signs) {
          box(stone,0,h+.778,s*31.297,6.929,1.34,10.667,at);
          box(granite,0,h+1.542,s*31.297,7.186,.189,10.836,at);
          for (let j=0;j<4;j++) box(steel,-1.654,h+1.743,s*31.297 + (j-1.5)*2.31,1.613,.357,1.536,at);
        }
      }
    }

    // The lettered tablet sits to one side of the driveway. There is
    // no curb, solid or planting across the middle of the drive.
    const gate = localFace(baotunSign.x, baotunSign.z, baotunSign.angle);
    foundation(stone,0,baotunSign.h,0,baotunSign.w,baotunSign.d-.198,gate);
    foundation(dark,0,.284,0,5.906,.693,gate);
    box(stone,0,2.937,0,5.823,.184,.741,gate);
    for (const s of signs) {
      foundation(stone,s*2.627,3.116,0,.645,.876,gate);
      box(bronze,s*2.627,3.164,0,.731,.136,.947,gate);
      box(light,s*2.627,3.378,0,.366,.359,.439,gate);
      box(dark,s*2.627,3.601,0,.426,.111,.522,gate);
      box(stone,s*2.115,1.563,.271,.153,1.819,.186,gate);
      box(stone,0,1.563+s*.961,.271,4.371,.128,.186,gate);
    }
    printSign(g,gate,font,'黄浦滩名苑',[0,1.869,.324],2.736,.477,dark.material);
    printSign(g,gate,font,'South Bund',[0,1.257,.322],2.129,.317,dark.material,.217);

    pad(granite,[[-82.343,-42.611],[-16.853,-41.347],[3.473,-70.211],
      [42.728,-69.663],[38.612,86.827],[-59.777,89.118],[-85.386,82.397],[-101.834,71.718]],-.063);
    const street: Plan = [[38.922,-67.789],[32.928,83.669]];
    strip(paving,street,6.811,.033);
    strip(granite,street,.206,.059,2.763);
    strip(granite,street,.303,.069,3.361);
    const drive: Plan = [[41.151,-16.931],[16.938,-17.649],[-18.31,-18.099],[-67.771,-20.784]];
    strip(paving,drive,7.416,.056);
    for (const s of signs) strip(granite,drive,.403,.081,s*2.537);

    // The two tower entrances face the court. The central cross path
    // and the round turning space stay clear of the front gardens.
    strip(paving,[[-18.714,82.148],[-21.427,-17.996]],4.271,.021);
    strip(paving,[[16.542,51.413],[-21.462,52.004],[-45.403,40.561],[-83.656,29.116]],3.684,.044);
    strip(paving,[[-46.11,4.791],[-76.344,-7.027]],3.114,.041);
    const circle: Plan = Array.from({length:41},(_,i) => {
      const a=Math.PI*i/20;
      return [-21.375 + 8.798*Math.cos(a), -21.048 + 8.798*Math.sin(a)];
    });
    strip(paving,circle,4.112,.075);
    strip(granite,circle,.333,.096,-1.488);
    k.post(lawn,-21.375,-21.048,-.188,.122,4.286,4.286,24);
    k.tree([-21.375,-21.048],6.787,.125);
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      k.crown(k.hedge,-21.375+3.29*Math.cos(a),.476,-21.048+3.29*Math.sin(a),1.009,.532);
    }
    fill(lawn,[[-15.201,16.163],[12.736,15.914],[13.534,47.642],[-15.315,47.129]],.028);
    strip(paving,[[.467,14.501],[.731,49.167]],2.917,.073);
    strip(paving,[[-17.556,33.621],[16.998,33.546]],2.967,.081);
    for (const x of [-12.444,-4.613,5.488,11.334]) {
      alley([x,17.464],[x,31.028],2,6.653);
      alley([x,36.121],[x,47.659],2,6.173);
      shrubs([x,17.136],[x,30.917],1.618);
      shrubs([x,36.777],[x,46.661],1.51);
    }
    fill(lawn,[[-68.912,-12.279],[-52.048,-9.687],[-30.463,-5.493],[-27.216,26.538],
      [-38.473,26.441],[-33.831,9.625],[-69.132,-3.493]],.026);
    alley([-66.604,-8.821],[-32.581,-2.294],5,7.839);
    alley([-30.166,1.612],[-30.362,24.771],4,6.568);
    fill(lawn,[[-89.086,32.156],[-47.253,45.319],[-47.625,57.046],[-85.771,43.328]],.032);
    alley([-87.672,37.431],[-48.122,51.675],6,7.295);
    shrubs([-84.761,40.12],[-49.512,52.552],2.021);
    fill(lawn,[[-71.918,74.256],[-54.511,81.138],[-36.483,81.692],[-34.433,87.277],
      [-56.33,87.697],[-76.361,80.126]],.024);
    alley([-73.512,77.671],[-51.132,84.798],4,6.292);
    alley([-48.236,84.268],[-29.133,84.116],3,6.334);
    fill(lawn,[[-70.136,-40.598],[-32.473,-39.886],[-32.541,-24.707],[-72.903,-26.284]],.039);
    alley([-70.337,-31.617],[-35.038,-30.393],5,7.724);
    shrubs([-64.522,-27.292],[-35.037,-26.381],2.164);
    fill(lawn,[[-8.437,-40.422],[14.697,-42.212],[14.862,-23.224],[-9.134,-23.164]],.034);
    alley([-7.692,-30.568],[13.172,-27.918],3,7.926);
    alley([-7.248,-37.456],[13.184,-36.193],3,6.858);
    shrubs([-5.872,-25.973],[14.314,-25.354],1.897);
    fill(lawn,[[-71.622,-5.863],[-72.412,19.529],[-76.332,26.487],[-90.566,24.217],
      [-80.921,-4.219]],.027);
    alley([-77.614,-3.221],[-84.608,25.914],4,7.379);
    alley([-81.871,1.413],[-88.946,24.138],4,6.847);
    shrubs([-82.161,19.24],[-75.818,20.594],1.718);
    fill(lawn,[[-32.661,32.682],[-26.176,33.224],[-27.019,45.653],[-34.386,42.204]],.024);
    alley([-29.191,32.718],[-30.407,43.714],2,6.214);
    fill(lawn,[[-41.938,51.926],[-25.861,58.646],[-25.241,78.864],
      [-35.648,79.123],[-37.727,63.532]],.029);
    alley([-30.639,57.771],[-30.814,78.154],3,7.281);
    shrubs([-36.08,59.493],[-31.57,70.947],1.715);
    for (const x of [-18.611,16.358])
      for (const z of [18.679,30.462,36.679,47.611]) k.lamp([x,z],3.823);

    // Baotun Road alternates planting bays with pedestrian approaches.
    for (const z of [-58.944,-50.246,-33.226,-25.121,-2.321,5.826,21.168,27.591,41.631,48.313,65.356,73.441]) {
      const x=38.638 - .039*z;
      box(granite,x,.022,z,2.241,.176,3.113);
      box(lawn,x,.124,z,1.965,.131,2.883);
      k.tree([x,z],6.815,.173);
    }
    for (const z of [-52.962,-25.128,3.721,27.214,46.126,71.123])
      k.lamp([36.884-.04*z,z],4.238);
    return k.build();
  },
};
