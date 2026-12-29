// Shared by the canopy and terrain. Local X follows the average long edge
// of the OSM roof, local Z points towards Yangshupu Road.
export const stationWay = 1090253906;
export const stationId: string = 'way/' + stationWay;
export const stationCenter: [number, number] = [733.3, -15.225];
export const stationHeading = Math.atan2(-4.35, 22.5);
export const stationFoot = { width: 1.46, depth: .92 };
export const stationPosts: [number, number][] = [[-6, -2.95], [-6, 2.95], [6, -2.95], [6, 2.95]];
