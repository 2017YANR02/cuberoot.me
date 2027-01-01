import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { worldExpoMuseum } from './space-shanghai-banks31-jiangnan-expo';
import { hangar, headquarters, hospital } from './space-shanghai-banks31-jiangnan-heritage';
import { dockMuseum, dockStage } from './space-shanghai-banks31-jiangnan-docks';
import { yuanwang } from './space-shanghai-banks31-jiangnan-yuanwang';
import { childrenTheatre } from './space-shanghai-banks31-jiangnan-theatre';
import { jiangnanRiverside } from './space-shanghai-banks31-jiangnan-riverside';
import { bansongyuan } from './space-shanghai-banks31-jiangnan-bansongyuan';
import { nanpuSouth } from './space-shanghai-banks31-jiangnan-nanpu';
import { northWorks } from './space-shanghai-banks31-jiangnan-works-north';
import { waimaBlock } from './space-shanghai-banks31-jiangnan-waima-block';
import { waimaCourt } from './space-shanghai-banks31-jiangnan-waima-court';
import { worksGarden } from './space-shanghai-banks31-jiangnan-works-garden';
import { baseOffice } from './space-shanghai-banks31-jiangnan-base';
import { miaojiangHalls } from './space-shanghai-banks31-jiangnan-miaojiang';
import { baotunResidences } from './space-shanghai-banks31-jiangnan-baotun';
import { baotunCourt } from './space-shanghai-banks31-jiangnan-baotun-court';
import { gardenCampus } from './space-shanghai-banks31-jiangnan-campus';
import { campusCourt } from './space-shanghai-banks31-jiangnan-campus-court';
import { baotunCorner } from './space-shanghai-banks31-jiangnan-corner';
import { cornerCourt } from './space-shanghai-banks31-jiangnan-corner-court';
import { designCentre } from './space-shanghai-banks31-jiangnan-joint-one';
import { jointTwo } from './space-shanghai-banks31-jiangnan-joint-two';
import { practiceService } from './space-shanghai-banks31-jiangnan-service';
import { designPlaza } from './space-shanghai-banks31-jiangnan-design-plaza';
import { cityFootprint } from './space-shanghai-banks31-jiangnan-footprint';
import { footprintCourt } from './space-shanghai-banks31-jiangnan-footprint-court';
import { practiceInfill } from './space-shanghai-banks31-jiangnan-infill';
import { practiceCourt } from './space-shanghai-banks31-jiangnan-practice-court';
import { livingWaterPark } from './space-shanghai-banks31-jiangnan-wetland';
import { stateGrid } from './space-shanghai-banks31-jiangnan-state-grid';
import { gridCourt } from './space-shanghai-banks31-jiangnan-grid-court';
import { expoWalk } from './space-shanghai-banks31-jiangnan-deck';
import { expoFittings } from './space-shanghai-banks31-jiangnan-deck-fittings';
import { expoAprons } from './space-shanghai-banks31-jiangnan-deck-aprons';
import { dockShop, dockWashroom } from './space-shanghai-banks31-jiangnan-dock-shops';
import { padelCourts } from './space-shanghai-banks31-jiangnan-padel';
import { dockSkate } from './space-shanghai-banks31-jiangnan-dock-skate';
import { dockServices } from './space-shanghai-banks31-jiangnan-dock-services';
import { dockArena } from './space-shanghai-banks31-jiangnan-arena';
import { arenaForumSite } from './space-shanghai-banks31-jiangnan-arena-forum';
import { dockFootball } from './space-shanghai-banks31-jiangnan-dock-football';
import { dockLobby } from './space-shanghai-banks31-jiangnan-lobby';
import { longhuaBus } from './space-shanghai-banks31-jiangnan-bus';
import { longhuaDepot } from './space-shanghai-banks31-jiangnan-bus-depot';
import { expoPier3, expoPier5 } from './space-shanghai-banks31-jiangnan-expo-piers';
import { expoQuay } from './space-shanghai-banks31-jiangnan-expo-quay';
import { expoWharf } from './space-shanghai-banks31-jiangnan-expo-wharf';
import { lubinHall } from './space-shanghai-banks31-jiangnan-jumen-lubin';
import { jumenEast } from './space-shanghai-banks31-jiangnan-jumen-east';
import { westExpoOffice } from './space-shanghai-banks31-jiangnan-jumen-west';
import { jumenCourt } from './space-shanghai-banks31-jiangnan-jumen-court';
import { jumenParking } from './space-shanghai-banks31-jiangnan-jumen-parking';
import { jiangbin99 } from './space-shanghai-banks31-jiangnan-haiwaitan-river';
import { bundOffices } from './space-shanghai-banks31-jiangnan-haiwaitan-offices';
import { rihuiSites } from './space-shanghai-banks31-jiangnan-haiwaitan-rihui';
import { binfenCourts } from './space-shanghai-banks31-jiangnan-haiwaitan-courts';
import { binfenWings } from './space-shanghai-banks31-jiangnan-haiwaitan-retail';
import { binfenLinks } from './space-shanghai-banks31-jiangnan-haiwaitan-links';
import { binfenTennis } from './space-shanghai-banks31-jiangnan-haiwaitan-tennis';
import { binfenSquare } from './space-shanghai-banks31-jiangnan-haiwaitan-square';
import { rihuiGarden } from './space-shanghai-banks31-jiangnan-haiwaitan-garden';
import { binfenParking } from './space-shanghai-banks31-jiangnan-haiwaitan-parking';
import { binfenRoofs } from './space-shanghai-banks31-jiangnan-haiwaitan-roofs';
import { springGarden } from './space-shanghai-banks31-jiangnan-spring-garden';
import { springFlowers } from './space-shanghai-banks31-jiangnan-spring-flowers';
import { shipWalk } from './space-shanghai-banks31-jiangnan-ship-walk';
import { shipGrove } from './space-shanghai-banks31-jiangnan-ship-grove';
import { translationHall } from './space-shanghai-banks31-jiangnan-translation';
import { industryHall } from './space-shanghai-banks31-jiangnan-industry-hall';
import { industryGate } from './space-shanghai-banks31-jiangnan-industry-gate';
import { industryWorks } from './space-shanghai-banks31-jiangnan-industry-works';
import { industryCourt } from './space-shanghai-banks31-jiangnan-industry-court';

// Existing powerArt, expoShip and expoPingpong own their surveyed parcels.
// See design/space/references/banks31-jiangnan.md for photo dates and scope.
export const jiangnanSites: ShanghaiSite[] = [
  worldExpoMuseum, hospital, hangar, headquarters, dockMuseum, yuanwang, dockStage, childrenTheatre,
  ...jiangnanRiverside,
  ...bansongyuan,
  ...nanpuSouth,
  northWorks, waimaBlock, waimaCourt,
  worksGarden, baseOffice, miaojiangHalls,
  baotunResidences, baotunCourt,
  gardenCampus, campusCourt,
  baotunCorner, cornerCourt,
  designCentre, jointTwo, practiceService, designPlaza,
  cityFootprint, footprintCourt,
  practiceInfill, practiceCourt, livingWaterPark,
  stateGrid, gridCourt, expoWalk, expoFittings, expoAprons,
  dockShop, dockWashroom, padelCourts, dockSkate, dockServices,
  dockArena, arenaForumSite, dockFootball, dockLobby,
  longhuaBus, longhuaDepot,
  expoPier3, expoPier5, expoQuay, expoWharf,
  lubinHall, jumenEast, westExpoOffice, jumenCourt, jumenParking,
  jiangbin99, ...bundOffices, ...rihuiSites,
  binfenCourts, ...binfenWings, binfenLinks, binfenTennis, binfenSquare, rihuiGarden, binfenParking, binfenRoofs,
  springGarden, springFlowers,
  shipWalk, shipGrove, translationHall,
  industryHall, industryGate, industryWorks, industryCourt,
];
