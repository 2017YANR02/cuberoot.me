import type { Plan, Point } from './space-shanghai-block';
import { luochengApron } from './space-shanghai-huabin-botany-court-plan';
import type { LongchuanSection } from './space-shanghai-huabin-longchuan-plan';

// The kerbs below follow the landings of OSM 954622142, 144–150, 153,
// 155 and 156. Stop both diagonal markings short of the central overlap.
export const baiseNorth=12124.62,baiseSouth=12165.3;
type Zebra=[start:Point,end:Point,width:number];
type Rim=Pick<LongchuanSection['left'],'curb'|'edge'|'y'>;
type Corner={curb:Plan,edge:Plan,points:Plan,y:number};
export type StreetCorners={base:Plan[],corners:Corner[],crossings:Zebra[]};

function bend(start:Rim,curb:Plan,edge:Plan):Corner {
  const inside=[start.curb,...curb],outside=[start.edge,...edge];
  return {curb:inside,edge:outside,points:[...inside,...outside.slice().reverse()],y:start.y};
}

// Fill only the middle strip between the two existing Luocheng
// carriageways and the triangle below the arc of the old shop.
export function luochengCorners({left,right}:LongchuanSection):StreetCorners {
  const east:Plan=[[-6313.1,11319.3],[-6296.8,11312.6],[-6250.2,11292.9],[-6213.8,11278.8]];
  const west:Plan=[[-6314.3,11312.2],[-6299.1,11306],[-6252.8,11286.4],[-6216.3,11272.2]];
  const apron=bend(right,[[-6303.23,11317.91],[-6299.65,11316.58],luochengApron[0]],
    [luochengApron[1]]);
  const kerb=bend(left,[[-6326.72,11316.64],[-6325.2,11314.24],[-6322.67,11311.86],[-6315.43,11309.43]],
    [[-6330.05,11315.92],[-6328.12,11312.42],[-6324.27,11309.28],[-6316.61,11306.52]]);
  return {
    base:[[...east,...west.slice().reverse()],[east[0],east[1],...apron.curb.slice().reverse()],
      [...kerb.curb,west[0],east[0]]],
    corners:[apron,kerb],crossings:[],
  };
}

// All four corners and the crossings belong to one site even though
// the road group boundary runs through the middle of the intersection.
export function baiseCorners(n:LongchuanSection,s:LongchuanSection):StreetCorners {
  const nw=bend(n.left,
    [[-6221.02,12128.62],[-6222.84,12132.18],[-6226.54,12136.01],[-6229.9,12137.08]],
    [[-6224.31,12128.05],[-6225.68,12130.49],[-6228.44,12133.04],[-6230.38,12133.8]]);
  const ne=bend(n.right,
    [[-6198.14,12130.17],[-6196.44,12133.28],[-6193.46,12135.7],[-6190.72,12136.23],[-6181.42,12135.36]],
    [[-6194.97,12129.09],[-6193.56,12131.55],[-6191.72,12132.51],[-6189.92,12132.89],[-6181.8,12132.1]]);
  const sw=bend(s.left,
    [[-6210.33,12162.86],[-6213.8,12160.55],[-6217.97,12159.31],[-6224.16,12159.34]],
    [[-6213.17,12164.12],[-6215.59,12163.18],[-6218.19,12162.64],[-6224.12,12162.65]]);
  const se=bend(s.right,
    [[-6187.41,12159.64],[-6187.79,12157.4],[-6187.24,12155.1],[-6185.56,12153.73],[-6178.82,12152.97]],
    [[-6184.31,12158.57],[-6184.67,12157.3],[-6184.24,12156.76],[-6183.57,12156.66],[-6178.45,12156.22]]);
  return {
    base:[[...nw.curb,...sw.curb.slice().reverse(),...se.curb,...ne.curb.slice().reverse()]],
    corners:[nw,ne,sw,se],
    crossings:[
      [[-6220.97,12131.45],[-6199.43,12126.7],3.42],
      [[-6209.25,12162.2],[-6187.64,12160.23],3.54],
      [[-6189.24,12136.2],[-6185.65,12153.61],3.28],
      [[-6226.12,12136.74],[-6220.47,12158.87],3.38],
      [[-6221.96,12139.09],[-6188.13,12156.42],3.27],
      [[-6215.21,12159.14],[-6195.71,12134.86],3.32],
    ],
  };
}
