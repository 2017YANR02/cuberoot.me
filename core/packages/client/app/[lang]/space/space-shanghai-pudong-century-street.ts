import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot, Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { course, streetKit, type Route, type Street } from './space-shanghai-pudong-century-street-kit';
import { eastRoad, merchants, ring, ringRoads } from './space-shanghai-pudong-century-street-ring';
import { east, west, pudongRoad } from './space-shanghai-pudong-century-street-pudong';
import { serviceCourts } from './space-shanghai-pudong-century-street-courts';

function crossings(k: Street) {
  // crossCore / crossOuter already supply the original stripes, stop bars,
  // columns and signal heads. A thin course BELOW the asphalt spans the
  // median breaks and provides continuous support to the local walk index.
  const link=(line: Plan, width=3.754, paint=false) => {
    const r=course(line), half=width/2;
    k.slab(r.band(0,r.total,-half,half),-.353,-.012,k.m.macadam);
    if(!paint) return;
    const n=Math.floor((r.total-.892)/.828);
    for(let i=0;i<n;i++) {
      const s=(r.total-.892)*(i+.5)/n+.446;
      k.run(r,s-.185,s+.185,-half+.14,half-.14,.034,k.m.paint);
    }
  };
  link([[455,1599.4],[461.7,1597.1],[475,1592.5],[490.2,1587.2],[500.6,1583.6],
    [512.6,1602.5],[522.1,1617.5],[530.5,1630.9]],4.104);
  // Two interruptions in the older dongcheng flags by the west entry
  // of no. 161. The first already has its stripes in crossOuter.
  link([[469.034,1512.536],[470.7,1516.2],[472.46,1520.081]],3.184);
  link([[492.802,1565.907],[494.2,1569],[495.579,1572.146]],2.725,true);
  link([[447.4,1619.4],[458.8,1649],[461.4,1655.9]],4.28);
  link([[480.8,1664.3],[488.3,1662.6],[512.5,1657],[525.565,1654.088]],4.36);
  link([[500,1761.8],[511.6,1759],[532.6,1753.8],[545.7,1750.9]],4.384);
  link([[564.4,1775.9],[566.8,1790.5],[565.1,1802.9],[562.9,1816.2],[560.6,1829.7],[559.28,1837.814]],4.23);
  link([[584.085,1540.271],[590.932,1534.703]],3.68);
  link([[580.514,1514.163],[583.269,1519.885]],2.211,true);
  link([[577.433,1528.202],[580.031,1533.264]],2.217,true);
  link([[683.98,1532.18],[693.7,1527.2],[705.8,1520.9],[714.9,1516.1]],4.462);
  link([[721.813,1602.458],[730.5,1597.7],[742.9,1590.9],[751.385,1586.25]],4.417);
  link([[785.608,1728.721],[795.6,1723.3],[809.8,1715.6],[818.947,1710.62]],4.284);
  // Newly connected local driveways. Keep the short vehicle entries
  // traversable. No new traffic, signal phases or below-grade routes.
  link([[596.54,1579.747],[601.135,1576.395]],3.349,true);
  link([[533.002,1559.624],[535.943,1564.494]],2.84,true);
  link([[722.064,1605.071],[724.775,1609.961]],3.191,true);
  link([[788.411,1732.947],[791.231,1738.242]],3.126,true);
  link([[759.937,1602.382],[763.819,1609.736]],2.947,true);
  link([[770.695,1621.94],[774.571,1629.28]],2.934,true);
  link([[601.219,1666.291],[607.525,1667.742]],2.862,true);
  link([[605.92,1686.686],[610.591,1682.797]],2.791,true);
  link([[680.733,1704.562],[685.714,1705.566]],2.577,true);
  link([[640.758,1635.797],[642.604,1642.778]],2.74,true);
  link([[675.721,1707.738],[679.456,1716.685]],2.576);
  link([[631.992,1713.293],[626.434,1716.883]],2.992,true);
  link([[658.024,1648.239],[664.585,1640.837]],2.735);
  link([[736.781,1759.908],[740.317,1764.421],[745.483,1766.096]],2.891);
}

function approachLines(k: Street) {
  function lanes(r: Route, ranges: [number,number][], width: number, count: number, side: number) {
    for(const [a,b] of ranges) {
      const edge=(width*.5-.352)*side;
      k.run(r,a,b,edge-.072,edge+.072,.027,k.m.paint);
      for(let j=1;j<count;j++) {
        const d=width*(j/count-.5);
        for(let u=a;u<b-.6;u+=8.77) k.run(r,u,Math.min(u+3.37,b),d-.069,d+.069,.027,k.m.paint);
      }
    }
  }
  lanes(ring,[[35.188,119.923]],11.5,3,-1);
  lanes(eastRoad,[[30.813,103.1],[115.7,190.207]],11.5,3,1);
  lanes(merchants,[[27.582,110.064],[124.327,164.279]],11.5,3,-1);
  lanes(west,[[39.673,105.015],[124.588,245.611],[268.801,361.61]],15,4,1);
  lanes(east,[[41.646,104.885],[117.278,128.083],[161.221,246.512],[260.974,318.418]],11.5,3,-1);
}

export function pudongCenturyStreet(lots: Lot, material: MaterialFactory, font: Font) {
  const k=streetKit(lots,material,font);
  ringRoads(k);
  pudongRoad(k);
  serviceCourts(k);
  crossings(k);
  approachLines(k);
  return k.finishGroup();
}
