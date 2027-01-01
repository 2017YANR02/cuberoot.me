import type cameras from './space-room-cameras.json';
import type { Layout } from './space-state';

// One URL choice corresponds to one camera in the Blender set. Keep the
// familiar room keys so existing layout files and walking shortcuts survive.
export type CompanyView = keyof typeof cameras.company;
export const companyViews = {
  '406': 'interior', '407': 'studio407', window: 'window406', corner: 'corner406',
  desk: 'workstation', lounge: 'study',
  booths: 'courtyard', pantry: 'pantry', salon: 'salon', tour: 'interior',
} as const satisfies Record<string, CompanyView>;
export type CompanyPlace = keyof typeof companyViews;
export const companyPlaces = Object.keys(companyViews) as CompanyPlace[];

export function companyLayout(layout: Layout): Layout {
  return layout.room === 'company' && layout.environment === 'original'
    ? layout : { ...layout, room: 'company', environment: 'original' };
}

// The old picker saved the company and an outdoor Shanghai launch in the
// same layout. A direct city URL can still preview Shanghai above this save.
export function restoreRoom(layout: Layout): Layout {
  return layout.room === 'company' && layout.environment === 'shanghai'
    ? companyLayout(layout) : layout;
}
