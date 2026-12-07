import { describe, expect, it } from 'vitest';
import { identityContentPlan, identityLayoutSpec, identityPhotoAspect, teacherIdentitySlotImageId, tileSize, type TeacherIdentityCard } from '@/lib/teacher-bento-layout';

const context = { columns: 4 } as const;

describe('identity layout spec', () => {
  it.each([
    [2, .5, 'avatar', 1, 0],
    [1, 1, 'avatar', .36, 0],
    [2, 1, 'left', .35, 2],
    [1, 1.5, 'top', .52, 0],
    [1, 2, 'top', .52, 2],
    [2, 1.5, 'left', .39, 4],
    [2, 2, 'top', .48, 4],
  ] as const)('%s × %s sets the photo region and text capacity', (w, h, edge, fraction, leadLines) => {
    expect(identityLayoutSpec(tileSize({ w, h }))).toMatchObject({ photo: { edge, fraction }, leadLines });
  });

  it('prefers a saved slot, then avatar, then another slot, then the legacy portrait', () => {
    const cover = { kind: 'identity', variant: 'cover', stylePhotos: { cover: 5 } } as const;
    expect(identityLayoutSpec(tileSize({ w: 2, h: 1 }), cover)).toMatchObject({ photo: { edge: 'full' }, factsLimit: 2, badge: 'icon' });
    expect(teacherIdentitySlotImageId(cover, 2, 'cover')).toBe(5);
    expect(teacherIdentitySlotImageId({ ...cover, stylePhotos: { cover: null } }, 2, 'cover')).toBeUndefined();
    expect(teacherIdentitySlotImageId({ ...cover, avatarId: 4 }, 2, 'feature')).toBe(4);
    expect(teacherIdentitySlotImageId(cover, 2, 'feature')).toBe(5);
    expect(teacherIdentitySlotImageId(undefined, 2, 'feature')).toBe(2);
    expect(identityLayoutSpec(tileSize({ w: 3, h: 2 }), { kind: 'identity', variant: 'editorial' })).toMatchObject({
      photo: { edge: 'avatar', slot: 'compact' }, arrangement: 'essay',
    });
  });

  it('computes the crop from the actual region inside the grid cell', () => {
    const size = tileSize({ w: 2, h: 1.5 });
    const [w, h] = identityPhotoAspect(size, undefined, { w: 516, h: 384 });
    expect(w / h).toBeCloseTo(.39 * 516 / 384, 4);
  });
});

describe('identity content plan', () => {
  it('keeps the introduction and specialties independently editable', () => {
    const size = tileSize({ w: 3, h: 2 });
    expect(identityContentPlan(size, { kind: 'identity', showIntro: false, showSpecialties: false }, context)).toMatchObject({
      intro: { state: 'hiddenByUser' }, specialties: { state: 'hiddenByUser' },
    });
  });

  it('feeds back the same fit result used by visitors and offers a reachable size', () => {
    const size = tileSize({ w: 2, h: 1 });
    const path = { ...context, columns: 2 } as const;
    const plan = identityContentPlan(size, undefined, { ...path, fitted: { intro: false } });
    expect(plan.intro.state).toBe('hiddenBySize');
    if (plan.intro.state === 'hiddenBySize') {
      expect(plan.intro.minSizes).not.toContainEqual(size);
      expect(plan.intro.minSizes.length).toBeGreaterThan(0);
      for (const next of plan.intro.minSizes) {
        expect(next.w).toBeLessThanOrEqual(2);
        expect(identityContentPlan(next, undefined, path).intro.state).toBe('shown');
      }
    }
    expect(identityContentPlan(size, undefined, { ...path, fitted: { intro: 1 } }).intro).toEqual({ state: 'shown', lines: 1 });
  });

  it('keeps the verified eyebrow and optional WCA ID for roomy cards', () => {
    const size = tileSize({ w: 2, h: 1.5 });
    expect(identityContentPlan(size, undefined, context)).toMatchObject({
      intro: { state: 'shown', lines: 4 }, location: { state: 'shown' },
      teachingMode: { state: 'shown' }, wcaId: { state: 'shown' },
    });
  });

  it('keeps explicit hidden settings even at sizes that cannot fit the field', () => {
    const block: TeacherIdentityCard = { kind: 'identity', showIntro: false, showSpecialties: false };
    const strip = tileSize({ w: 2, h: .5 });
    expect(identityContentPlan(strip, block, context).intro.state).toBe('hiddenByUser');
    expect(identityContentPlan(strip, { ...block, showIntro: true }, context).intro.state).toBe('hiddenBySize');
  });
});
