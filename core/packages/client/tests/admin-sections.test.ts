import { describe, expect, it } from 'vitest';
import { CONTENT_BUSINESS_HREFS } from '../app/[lang]/admin/ContentBusinessHub';
import { ADMIN_SECTIONS, COMPETITION_ADMIN_DESTINATIONS, DESTINATION_SECTIONS, SYSTEM_DESTINATION_VIEWS, SYSTEM_VIEWS, adminSectionForPath } from '../app/[lang]/admin/sections';

describe('admin navigation sections', () => {
  it('selects the current section for both languages and existing detail pages', () => {
    expect(adminSectionForPath('/admin', null)).toBe('overview');
    expect(adminSectionForPath('/zh/admin/', 'content')).toBe('content');
    expect(adminSectionForPath('/zh/admin/', 'commerce')).toBe('content');
    expect(adminSectionForPath('/admin', 'unknown')).toBe('overview');
    expect(adminSectionForPath('/zh/admin/users', null)).toBe('users');
    expect(adminSectionForPath('/admin/releases', null)).toBe('system');
  });

  it('assigns every configured destination to a valid management section', () => {
    expect(Object.keys(DESTINATION_SECTIONS).length).toBeGreaterThan(20);
    expect(Object.values(DESTINATION_SECTIONS).every(section => ADMIN_SECTIONS.includes(section))).toBe(true);
    expect(new Set(Object.values(DESTINATION_SECTIONS)).size).toBe(4);
    const contentAndCommerce = Object.keys(DESTINATION_SECTIONS)
      .filter(href => DESTINATION_SECTIONS[href] === 'content' || DESTINATION_SECTIONS[href] === 'commerce')
      .sort();
    expect([...CONTENT_BUSINESS_HREFS].sort()).toEqual(contentAndCommerce);
    for (const { href } of COMPETITION_ADMIN_DESTINATIONS) {
      expect(CONTENT_BUSINESS_HREFS).toContain(href);
    }
    expect(Object.keys(SYSTEM_DESTINATION_VIEWS).sort()).toEqual(Object.keys(DESTINATION_SECTIONS).filter(href => DESTINATION_SECTIONS[href] === 'system').sort());
    expect(Object.values(SYSTEM_DESTINATION_VIEWS).every(view => SYSTEM_VIEWS.includes(view))).toBe(true);
  });
});
