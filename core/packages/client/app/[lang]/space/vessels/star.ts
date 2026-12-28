import { box, type ShipKit } from './kit';
import { buildDecks, levels, pane, starMaterials, type StarMaterials } from './star-decks';
import { fairings, sideGlazing, slidingEntry } from './star-sides';
import { terraceEquipment } from './star-terrace';
import { wheelhouse } from './star-wheelhouse';

// Launch broadside and three-quarter view. The reference ship already moored
// at the Pearl Tower supplies the station convention and profile curves.
// https://mma.prnasia.com/media2/2518376/image_825504_7589515.jpg?p=publish
// https://smgpictures.opg.cn/userfiles/images/20260828/1787906241255043838.jpg
// http://sh.people.com.cn/n2/2023/1122/c176737-40650907.html confirms the
// open gallery and double-height curtain wall. Storey heights, stair locations,
// sliding leaves, cockpit, deck fittings and light output are visual estimates.
function salons(kit:ShipKit,m:StarMaterials) {
  const [main,gallery]=levels;
  const p=kit.part('star-salon-glass','decks','双层玻璃幕墙与舱门','Panoramic glazing and doors',[0,2.5,-5.2]);
  sideGlazing(kit,p,m);
  box(p,m.enamel,[0,main+1.41,-14.906],[12.86,2.82,.119]);
  for(const [y,z,orientation] of [[main,18,0],[gallery,16.8,0],[gallery,-14.865,Math.PI]]) {
    if(!kit.detail) {
      pane(p,m,[[-6.423,z],[6.423,z]],y,y+2.82);
      continue;
    }
    slidingEntry(kit,p,m,0,y,z,orientation);
    for(const side of [-1,1]) {
      pane(p,m,[[side,z],[side*6.423,z]],y,y+2.82);
      for(const x of [2.36,3.717,5.069,6.423])box(p,m.frame,[x*side,y+1.41,z],[.117,2.82,.113]);
      for(const h of [.087,2.732])box(p,m.frame,[side*3.713,y+h,z],[5.427,.171,.134]);
    }
  }
}

export function buildStar(kit:ShipKit) {
  const m=starMaterials(kit);
  buildDecks(kit,m);
  fairings(kit,m);
  salons(kit,m);
  wheelhouse(kit,m);
  terraceEquipment(kit,m);
}
