/**
 * Pudong riverfront cultural-facility handoff, kept independent from the
 * scene registry so the main integrator can choose the smallest safe patch.
 */
export type PudongCulturalAudit = {
  key: string;
  zh: string;
  en: string;
  existingViews: string[];
  status: 'covered' | 'covered-with-small-gaps';
  next: string[];
};

export const PUDONG_CULTURAL_AUDIT: readonly PudongCulturalAudit[] = [
  { key: 'museumPudong', zh: '浦东美术馆', en: 'Museum of Art Pudong', existingViews: ['museumPudong', 'museumMirror', 'museumWindow'], status: 'covered-with-small-gaps', next: ['entrance signage', 'river rail and night glow'] },
  { key: 'aurora', zh: '震旦博物馆', en: 'Aurora Museum', existingViews: ['aurora', 'auroraCourt'], status: 'covered-with-small-gaps', next: ['Fucheng Road entrance scale', 'low-intensity interior glow'] },
  { key: 'conference', zh: '上海国际会议中心', en: 'Shanghai International Convention Center', existingViews: ['conferenceCenter', 'conferenceGlobe'], status: 'covered-with-small-gaps', next: ['globe material segmentation', 'entry canopy lights'] },
  { key: 'pearlPier', zh: '东方明珠游船码头', en: 'Oriental Pearl Cruise Dock', existingViews: ['pearlPier'], status: 'covered-with-small-gaps', next: ['edge safety rails', 'wayfinding'] },
  { key: 'shipyard1862', zh: 'MIFA 1862 船厂', en: 'MIFA 1862 Shipyard', existingViews: ['shipyardBridge', 'galaHall', 'galaCantilever'], status: 'covered-with-small-gaps', next: ['1862 gate sign', 'north entrance and gold outline lighting'] },
  { key: 'artMuseum', zh: '艺仓美术馆', en: 'Modern Art Museum', existingViews: ['artMuseum'], status: 'covered-with-small-gaps', next: ['entry canopy', 'river-facing wayfinding'] },
  { key: 'oceanAquarium', zh: '上海海洋水族馆', en: 'Shanghai Ocean Aquarium', existingViews: ['oceanAquarium', 'aquarium'], status: 'covered-with-small-gaps', next: ['尖角入口 sign', 'night logo'] },
  { key: 'galaHall', zh: '滨江金融城展览中心', en: 'Gala Hall', existingViews: ['galaHall', 'galaCantilever'], status: 'covered-with-small-gaps', next: ['truss ends', 'waterside handrail'] },
] as const;
