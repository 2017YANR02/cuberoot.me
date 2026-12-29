import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { cruiseDetail } from './space-shanghai-north-cruise-detail';
import { dockDetail } from './space-shanghai-north-dock-detail';
import { hyattDetail } from './space-shanghai-north-hyatt-detail';
import { magnoliaDetail } from './space-shanghai-north-magnolia-detail';
import { qinhuangdaoDetail } from './space-shanghai-north-qinhuangdao-detail';
import { rafflesDetail } from './space-shanghai-north-raffles-detail';
import { seagullDetail } from './space-shanghai-north-seagull-detail';
import { shippingDetail } from './space-shanghai-north-shipping-detail';
import { warehouseDetail } from './space-shanghai-north-warehouse-detail';
import { waterworksDetail } from './space-shanghai-north-waterworks-detail';

// Follow the river eastwards. The original sites retain their footprints.
export const northCraftAdditions: ShanghaiSite[] = [
  seagullDetail, hyattDetail, cruiseDetail, magnoliaDetail, rafflesDetail,
  shippingDetail, qinhuangdaoDetail, warehouseDetail, dockDetail, waterworksDetail,
];
