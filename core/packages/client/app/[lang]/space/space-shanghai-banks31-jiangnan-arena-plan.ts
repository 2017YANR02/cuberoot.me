import type { Plan, Point } from './space-shanghai-block';
import { dockAngle, dockOrigin } from './space-shanghai-banks31-jiangnan-dock-plan';

// The white roof has a step on its north-west corner to clear the
// Expo deck. The small visitor tent is on the east side of the service
// court. Both are west of Dock 3. The older roof east of the football
// fields falls inside the Industrial Museum works (plot 102-14).
// https://m.jfdaily.com/wx/detail.do?id=859680
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214284/439065
// https://mt1.google.com/vt/lyrs=s&x=439067&y=214284&z=19
const c=Math.cos(dockAngle),s=Math.sin(dockAngle);
const east=-162.49, north=48.668;
export const arenaOrigin:Point=[dockOrigin[0]+east*c-north*s,dockOrigin[1]+east*s+north*c];
export const arenaAngle=dockAngle+Math.PI/2;
export const arenaKey='jiangnanDockArena';
export const arenaFront=54.287, arenaDepth=56.949, arenaStep=5.528, arenaCut=46.694;
export const arenaFootprint:Plan=[
  [0,0],[arenaFront,0],[arenaFront,arenaDepth],[arenaStep,arenaDepth],
  [arenaStep,arenaCut],[0,arenaCut],
];
export const arenaOutline:Plan=arenaFootprint.map(([x,z])=>[
  arenaOrigin[0]-s*x-c*z,arenaOrigin[1]+c*x-s*z,
]);
export const arenaEave=15.925;

// Public access to the washrooms and both the east and south screens
// runs between the flags. Keep the main row clear of the six doors.
export const arenaForumKey='jiangnanArenaForum';
export const arenaForum={x:45.742,z:-53.907,w:20,d:25,h:5.396,angle:0};
const courtFlags:Point[]=[3,7,11,15,19,37,41,45,49,53].map(x=>[x,-8.864]);
export const arenaFeet=courtFlags.map(([x,z])=>({x,z,w:.864,d:1.285,h:.69,angle:0}));
