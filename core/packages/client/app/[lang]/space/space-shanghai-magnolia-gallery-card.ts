import { localFace, panel, type Face } from './space-shanghai-block';
import { both, half, type Stage } from './space-shanghai-magnolia-gallery-kit';

// Shanghai's December 2026 photo shows the red second-act card dispenser.
// Its shell is placed against the side wall to leave both lift queues clear.
const face = localFace(-half, 1.003, -Math.PI/2);

function poster({ g, m, disc, sign }: Stage) {
  const f: Face = (u,h,d=0) => face(u, 1.318 + h, .257 + d);
  panel(g,f,[.355,.518,.018],[0,0,.006],m.mirror);
  panel(g,f,[.32,.486,.013],[0,0,.014],m.brass);
  panel(g,f,[.306,.47,.008],[0,0,.021],m.carpet);
  for (const s of both) {
    panel(g,f,[.003,.502,.025],[.17*s,0,.016],m.nickel);
    panel(g,f,[.347,.003,.023],[0,.25*s,.016],m.nickel);
    for (const t of both) {
      disc(f,[s*.146,t*.227,.025], .022,.002,m.brass);
      disc(f,[s*.15,t*.231,.027], .0026,.002,m.mirror);
    }
  }
  sign(f,'上升',[0,.081,.027],.049,.024,m.strip);
  sign(f,'ASCENSION',[0,.056,.027],.125,.014,m.strip);
  sign(f,'Pick your second card',[0,-.036,.027],.173,.0117,m.strip);

  // Stencil the five missing glyphs directly on the small metal insert.
  const marks: Record<string,string> = {
    '抽':'21 2D 1D/14 44/18 46/54 A4 AD 5D 54/71 7D/58 A8',
    '取':'11 61/21 2B/51 5D/24 54/27 57/1C 5A/63 A3 98 7C 6D/64 78 AD',
    '的':'31 23/13 53 5C 1C 13/17 57/81 66/73 A3 9D 7D/77 88',
    '第':'31 13/22 52/42 53/71 63/72 A2/92 A3/25 95 97 27 19 A9 9C 8C/55 5D/59 1D',
    '卡':'51 57/54 94/17 A7/57 5D/59 9B',
  };
  const h = .021;
  [...'抽取你的第二张卡牌'].forEach((ch,i) => {
    const u = (i-4) * .025;
    if (!marks[ch]) { sign(f,ch,[u,-.011,.0276],.019,h,m.strip); return; }
    for (const [k, line] of marks[ch].split('/').entries()) {
      const points = line.split(' ').map(a => f(u + h * (parseInt(a[0],16)-5.5)/11,
        -.011 + h * (7 - parseInt(a[1],16))/12, .0276 + .00012*k));
      for (let j=1;j<points.length;j++) g.beam(points[j-1],points[j],.00162,m.strip);
    }
  });
}

function card({ g, m, rod }: Stage) {
  // The card runs downhill a few millimetres between the rollers and
  // remains attached to the slot, directly over the large illuminated key.
  const f: Face = (u,y,out=0) => face(u, .965 + y - out*.115, .257 + out);
  panel(g,f,[.142,.0019,.095],[0,0,.036],m.brass);
  panel(g,f,[.133,.001,.087],[0,.001,.036],m.coral);
  for (const s of both) {
    rod(f(s*.064,.002,.076), .0055,.0011,m.brass);
    rod(f(s*.064,.0027,.076), .0021,.001,m.red);
  }
  panel(g,face,[.554,.077,.224],[0,.816,.351],m.cords);
  panel(g,face,[.553,.013,.21],[0,.857,.36],m.carpet);
  for (const [r,y,h,mat] of [
    [.089,.876,.038,m.shadow], [.077,.894,.018,m.nickel], [.068,.901,.014,m.ice],
  ] as const) rod(face(0,y,.361),r,h,mat);
}

export function cardStand(stage: Stage) {
  const { g, m, rod } = stage;
  panel(g,face,[.699,.162,.485],[0,.085,.234],m.shadow);
  panel(g,face,[.656,.634,.429],[0,.456,.209],m.mirror);
  panel(g,face,[.582,.544,.013],[0,.461,.427],m.red);
  panel(g,face,[.698,1.043,.214],[0,1.254,.103],m.cords);
  for (const s of both) {
    panel(g,face,[.062,1.704,.46],[s*.325,.912,.231],m.cords);
    panel(g,face,[.021,1.68,.018],[s*.328,.914,.458],m.red);
    panel(g,face,[.195,.077,.053],[s*.192,.964,.233],m.carpet);
  }
  panel(g,face,[.594,.078,.071],[0,.888,.223],m.cords);
  panel(g,face,[.594,.703,.071],[0,1.353,.223],m.cords);
  panel(g,face,[.19,.07,.02],[0,.964,.208],m.shadow);
  panel(g,face,[.703,.097,.473],[0,1.748,.233],m.mirror);
  rod(face(0,1.691,.377),.036,.024,m.shadow);
  rod(face(0,1.678,.377),.026,.007,m.strip);
  poster(stage);
  card(stage);
}
