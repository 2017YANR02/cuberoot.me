import { guestService } from './space-bund-regent-interiors-service';
import { amenities } from './space-bund-regent-interiors-amenities';
import * as THREE from 'three';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import type { Furniture } from './space-bund-regent-interiors-furniture';
import type { Salon } from './space-bund-regent-interiors-salon';
import { diningCeiling, lobbyCeiling, restaurant, stairAtrium } from './space-bund-regent-interiors-stair';
import type { Vec3 } from './space-state';

export function hotelLobby(k: Studio, f: Furniture, seats: Salon) {
  const { m, add, tone, place, box, disc, turn, ball, ring, tube, rod, strip } = k;
  const { spotlight, blooms, books, candles, lamp, armchair, pedestal, glazing,
    teaCup, fruit, sofa, bottle, drape } = f;
  const h = lobbyCeiling;
  const { teaBowl, teaPot } = guestService(k);
  const { towelRoll } = amenities(k);

  function envelope(y: number, height: number, dining: boolean) {
    place(0,y,0,0,() => {
      for (let i=0;i<6;++i) {
        const x = -13 + i*5.2;
        place(x,0,15.767,0,() => glazing(5.2,height,3,m.bronze,i===0));
        box(m.bronze,x,1.164,15.763,5.19,.038,.067);
        box(m.wenge,x,height-.112,15.676,5.198,.228,.272);
        if (!dining) for (const s of both) drape(x+2.286*s,15.466,.56,height-.186,m.grey,6);
      }
      for (const s of both) {
        box(m.washed,s*15.511,height*.5,5.873,.149,height,19.741);
        box(m.bronze,s*15.425,.104,5.871,.038,.201,19.728);
        for (let i=0;i<12;++i) box(m.gold,s*15.429,height*.5,-3.883+i*1.659,.048,height-.027,.012);
      }
      if (dining) {
        box(m.wenge,0,height*.5,-3.91,31.17,height,.146);
        add(m.plaster,new THREE.PlaneGeometry(31.2,19.8,86,51).rotateX(pi/2),0,height,5.9);
      } else {
        add(m.lobby,new THREE.PlaneGeometry(31.2,19.8,152,92).rotateX(-pi/2),0,0,5.9);
        box(m.washed,-5.299,height*.5,-3.912,20.598,height,.137);
        box(m.washed,13.305,height*.5,-3.912,4.611,height,.137);
        for (const x of [4.934,11.066]) {
          box(m.bronze,x,2.114,-3.861,.132,4.217,.27);
          box(m.glow,x,2.179,-3.722,.034,3.821,.017);
        }
        box(m.wenge,8,4.247,-3.868,6.144,.042,.179);
        for (const x of [-12.4,-8.86,-5.82,-2.76,.823,3.79,7.16,10.381,13.81]) {
          for (const z of [-1.74,1.34,4.251,7.561,10.568,13.524]) {
            if (Math.hypot(x,z-5)<4.19 || Math.hypot(x-8,z-4.9)<2.74) continue;
            spotlight(x,height,z);
            spotlight(x+.156,height,z,.75);
            spotlight(x-.156,height,z,.75);
          }
        }
      }
    });
  }

  function flowers() {
    place(8,0,4.9,0,() => {
      disc(m.persian,0,.017,0,3.069,.034,2.97,1,80);
      ring(m.ochre,0,.031,0,3.036,.012,2.942,false,84);
      disc(m.maple,0,.944,0,1.769,.094,1.248,1,68);
      ring(m.gold,0,.945,0,1.768,.012,1.246,false,68);
      // Four interlaced timber loops form an open pedestal under the table.
      for (const side of both) {
        const path = samples<Vec3>(40,t => {
          const a=2*pi*t;
          return [1.334*Math.cos(a),.478+.387*Math.cos(2*a),side*(.527*Math.sin(a)+.225*Math.cos(3*a))];
        });
        tube(m.maple,path.slice(0,-1),.056,80,true);
        tube(m.walnut,[[-1.034,.076,side*.514],[-.567,.081,side*.577],[.165,.481,side*.613],[1.187,.888,side*.362]],.046,24);
      }
      disc(m.bronze,0,.852,0,1.412,.085,.836);
      // Dense burgundy hydrangeas in a low black urn.
      blooms(0,.994,0,.774,544);
      for (const s of both) {
        books(1.151*s,.993,.307*s,2);
        candles(1.081*s,.994,-.368*s,.462);
        candles(1.379*s,.996,-.287*s,.319);
        candles(.847*s,.995,-.539*s,.232);
        blooms(1.165*s,1.073,.303*s,.074,12);
      }
      disc(m.shale,0,h-.013,0,2.628,.028,2.547,1,64);
      disc(m.washed,0,h-.046,0,2.424,.047,2.333,1,64);
      ring(m.wenge,0,h-.078,0,2.522,.096,2.445,false,72);
      ring(m.glow,0,h-.083,0,2.387,.024,2.286,false,72);
      for (let i=0;i<6;++i) {
        const a=i*pi/3;
        spotlight(1.284*Math.cos(a),h-.068,1.281*Math.sin(a),.82);
      }
    });
  }

  function crystal() {
    place(13.081,0,4.9,0,() => {
      for (let j=-3;j<=3;++j) place(2.171-.053*j*j,0,j*.981,pi/2+.106*j,() => {
        const width = .991 + .006*j*j;
        box(m.shell,0,h/2,0,width,h,.119);
        box(m.bronze,-width/2,h/2,.058,.021,h,.031);
        box(m.wenge,0,h-.121,.06,width,.224,.043);
        box(m.glow,0,.082,.072,width-.027,.022,.028);
        if (Math.abs(j)===2) {
          box(m.bronze,0,1.919,.129,.789,1.442,.078);
          box(m.lacquer,0,1.918,.172,.733,1.386,.016);
          box(m.gold,0,1.918,.191,.377,.028,.021,0,0,.743);
        }
      });
      // A pair of lit display cases encloses the stepped chandelier.
      disc(m.shale,0,.104,0,1.309,.208,1.309,1,48);
      disc(m.mirror,0,.227,0,1.304,.043,1.304,1,48);
      disc(m.gold,0,.053,0,1.341,.032,1.341,1,48);
      const radius = (t: number) => t<.63 ? 1.275 : .61+.665*Math.cos((t-.63)*pi/.74);
      for (let i=0;i<14;++i) {
        const a = (i+.5)*pi/7;
        const rib = samples<Vec3>(16,t => [radius(t)*Math.cos(a),.217+2.699*t,radius(t)*Math.sin(a)]);
        tube(m.silver,rib,.021,24);
      }
      for (let i=0;i<8;++i) {
        const y=.29+i*.357, r=radius((y-.217)/2.699);
        ring(m.silver,0,y,0,r,.014,r,false,42);
        turn(m.glass,0,y,0,[[r,.003],[r*.62,.003]],1,36);
        if (i>6) continue;
        for (let j=0;j<13;++j) {
          const a=(j+.596)*2*pi/13;
          const x=.931*r*Math.cos(a), z=.931*r*Math.sin(a);
          if((i+j)%3===0) {
            turn(m.crystal,x,y,z,[[.033,.018],[.069,.107],[.047,.161],[.021,.19],[.024,.222],[.019,.234]],1,8);
          } else {
            ball(m.crystal,x,y+.141,z,.057,.132,.057,6);
          }
          disc(m.bronze,x,y+.023,z,.059,.035,.059,.71,8);
        }
      }
      for(let i=0;i<5;++i) {
        const y=.493+i*.541;
        const r=.313+.174*Math.sin(pi*i/4);
        disc(m.glow,0,y,0,r,.189,r,1,24);
        ring(m.silver,0,y+.105,0,r+.038,.019,r+.038,false,28);
        for (let j=0;j<14;++j) {
          const a = j*pi/7;
          const x=(r+.064)*Math.cos(a), z=(r+.064)*Math.sin(a);
          rod(m.crystal,[x,y-.202,z],[x,y+.141,z],.044,.044,false);
          const dx=x*1.188,dz=z*1.188;
          rod(m.glass,[dx,y-.178,dz],[dx,y+.217,dz],.053,.053,false);
        }
      }
      rod(m.silver,[0,.319,0],[0,h,0],.054);
      disc(m.glow,0,h-.076,0,.638,.14,.638,1,32);
      for (const z of [-2.24,2.298]) {
        armchair(.035,z,pi/2,m.walnut,.942,m.grey);
        pedestal(.083,z+Math.sign(z)*.731,.253,.463);
      }
    });
  }

  function reception() {
    place(8,0,11.946,0,() => {
      const begin = -.5*pi+.52, arc = 2*pi-1.04, r=3.065;
      const point = (u: number,radius: number,y: number): Vec3 =>
        [radius*Math.cos(begin+arc*u),y,radius*Math.sin(begin+arc*u)];
      strip(m.washed,80,(u,up) => point(1-u,r,up?h:.018));
      strip(m.wenge,80,(u,up) => point(u,r-.174,up?h:.018));
      tube(m.wenge,samples(72,t=>point(t,r,h-.134)),.118,95);
      tube(m.bronze,samples(72,t=>point(t,r,.118)),.104,95);
      for (const s of both) {
        // Glazed double leaves stay open, framing the round reception desk.
        place(1.492*s,0,-2.643,1.296*s,() => {
          const x=-.631*s;
          box(m.wenge,x,2.005,0,1.297,3.998,.091,.029);
          box(m.frost,x,2.311,-.047,.931,2.736,.022);
          box(m.gold,-1.124*s,1.733,-.093,.027,1.186,.042);
        });
        const a=-pi/2+.822*s;
        place(Math.cos(a)*r,0,Math.sin(a)*r,a+pi/2,() => {
          box(m.shale,0,.48,.005,1.339,.504,.117,.037);
          box(m.bronze,0,.287,-.063,1.368,.085,.427,.03);
          box(m.ochre,0,.354,-.132,1.228,.062,.099);
          for (let i=0;i<15;++i)
            ball(i%3===0?m.wick:m.glow,-.568+i*.081,.4,-.122,.042,.064+.068*Math.sin(i*5)**2,.039,6,0,.178*Math.sin(i*19));
        });
      }
      disc(m.walnut,0,.018,0,2.859,.036,2.859,1,64);
      place(0,0,2.433,pi,() => {
        box(m.bronze,0,1.733,0,2.591,3.039,.124);
        box(m.aqua,0,1.735,.071,2.489,2.943,.033);
        for (const s of both) {
          box(m.glow,1.261*s,1.757,.091,.017,2.989,.024);
          box(m.glow,0,1.757+s*1.482,.091,2.533,.017,.024);
        }
        for(let j=-8;j<=8;++j) box(m.bronze,.143*j,1.751,.098,.008,2.944,.011);
      });
      disc(m.walnut,0,.541,0,1.354,1.003,.81,1,40);
      for (let i=0;i<=32;++i) {
        const a = pi+pi*i/32;
        box(m.bronze,1.351*Math.cos(a),.569,.821*Math.sin(a),.026,.92,.029);
      }
      disc(m.shell,0,1.093,0,1.413,.092,.874,1,48);
      blooms(.023,1.14,-.082,.26,51);
      books(.742,1.143,-.323,3);
      lamp(-.749,1.141,-.222,'reed');
      // Guests approach from the north. The tea service and two rolled
      // face cloths sit within the oval counter, clear of the door leaves.
      place(-.373,1.14,-.559,pi+.16,() => {
        box(m.wenge,0,.012,0,.512,.024,.257,.011);
        box(m.gold,0,.024,0,.499,.003,.245);
        box(m.walnut,0,.027,0,.489,.004,.237);
        teaPot(.11,.03,-.017,.246);
        for (const s of both) teaBowl(-.132+.059*s,.03,.026);
      });
      place(.298,1.14,-.592,pi-.13,() => {
        box(m.walnut,0,.013,0,.266,.025,.242,.011);
        for (const s of both) towelRoll(.056*s,.074,0,.048,.181);
      });
      box(m.wenge,.947,1.157,.022,.389,.032,.372,.013);
      box(m.silk,.916,1.176,.022,.25,.004,.311);
      rod(m.gold,[1.071,1.185,-.091],[1.087,1.185,.075],.011);
      for (const x of [-.739,.739]) armchair(x,1.272,pi,m.ochre,.853);
      disc(m.wenge,0,h-.198,0,1.91,.387,1.91,1,48);
      turn(m.glow,0,0,0,[[1.812,2.943],[1.974,3.157],[1.941,3.556],[1.762,3.821],[1.536,3.959]],1,48);
      disc(m.ochre,0,2.958,0,1.829,.025,1.829,1,48);
      ring(m.gold,0,2.944,0,1.839,.038,1.839,false,52);
      for (let i=0;i<12;++i) {
        place(0,2.932,0,i*pi/6,() => {
          ball(m.glow,1.163,0,0,.582,.037,.221,12,0,.032);
          ball(m.petal,.691,-.013,.051,.457,.031,.139,10);
        });
      }
    });
  }

  function salonBar() {
    // A quieter seating area continues west of the stair wall.
    place(-10.126,0,-2.096,0,() => {
      box(m.wenge,0,2.106,-1.537,9.657,4.191,.219);
      box(m.lacquer,0,2.251,-1.399,8.771,3.536,.097);
      box(m.bronze,0,.507,-1.078,8.784,1.009,.673);
      box(m.shell,0,1.034,-1.078,8.936,.056,.724);
      for (let row=0;row<3;row++) {
        const y=1.572+.653*row;
        box(m.walnut,0,y,-1.167,8.643,.055,.392);
        box(m.glow,0,y-.035,-1.033,8.576,.021,.024);
        for (let j=0;j<14;++j) {
          const x=-3.922+.604*j;
          bottle(x,y+.037,-1.135,.304+.073*Math.cos(j*19+row*17),[m.tea,m.bronze,m.ruby,m.ink][(j+row)%4]);
        }
      }
      for (const x of [-4.04,-1.337,1.336,4.038]) box(m.gold,x,2.333,-1.007,.034,2.946,.031);
      box(m.jade,0,.557,1.076,8.137,1.095,1.011,.124);
      box(m.shell,0,1.144,1.076,8.264,.089,1.134,.044);
      box(m.glow,0,1.072,1.581,7.901,.014,.019);
      box(m.bronze,0,.205,1.704,7.721,.03,.039);
      for (let i=0;i<6;++i) {
        const x=-3.21+i*1.29;
        disc(m.wenge,x,.042,2.151,.238,.079);
        disc(m.bronze,x,.377,2.151,.042,.695);
        disc(m.ochre,x,.762,2.151,.247,.151);
        teaCup(x,1.192,1.244);
        disc(m.gold,x,3.122,1.076,.017,2.285);
        disc(m.glow,x,2.156,1.076,.187,.339,.187,.71);
      }
    });
    for (const [x,z,heading] of [[-11.201,5.134,0],[-10.649,11.544,pi],[-4.644,12.814,0],[1.487,12.625,0]]) {
      place(x,0,z,heading,() => {
        disc(m.pearl,0,.018,0,2.351,.036,1.997,1,40);
        sofa(0,-1.212,0,2.613,m.boucle,[m.aqua,m.ochre,m.grey]);
        for (const s of both) armchair(s*1.244,.896,pi-.736*s,m.aqua,1.069,m.linen);
        pedestal(0,0,.731,.462,m.walnut,m.wenge,.521);
        books(-.315,.465,0,2);
        fruit(.158,.467,.097);
        candles(.394,.464,-.157,.179);
        pedestal(1.752,-1.267,.349,.559,m.shell);
        lamp(1.752,.561,-1.267);
      });
    }
    for (const z of [3.223,7.883,12.282]) {
      tone(.79,() => box(m.shale,-15.263,2.163,z,.171,2.952,3.421));
      box(m.lacquer,-15.156,2.164,z,.048,2.776,3.226);
      box(m.glow,-15.123,3.585,z,.053,.038,3.319);
    }
    for (const x of [3.284,12.856]) {
      pedestal(x,12.271,.524,.844,m.jade);
      blooms(x,.846,12.271,.239,52);
      books(x+.213,.855,12.344,2);
    }
  }

  place(0,.18,0,0,() => {
    envelope(0,h,false);
    envelope(restaurant,diningCeiling,true);
    stairAtrium(k,f,seats);
    flowers();
    crystal();
    reception();
    salonBar();
  });
}
