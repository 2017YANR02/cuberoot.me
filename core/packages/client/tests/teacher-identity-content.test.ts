import { describe, expect, it } from 'vitest';
import { defaultBlockSize, identityContentPlan, recommendedSizes, identityLayoutSpec, identityPhotoAspect, teacherIdentitySlotImageId, withoutTeacherIdentityPhoto, tileSize, type TeacherIdentityCard } from '@/lib/teacher-bento-layout';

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

  it.each([
    [2, 1, 'coverWide', [2, 1]], [2, 1.5, 'coverFeature', [4, 3]], [2, 2, 'coverSquare', [1, 1]],
  ] as const)('isolates the %s × %s cover crop', (w, h, slot, ratio) => {
    const block = { kind: 'identity', variant: 'cover' } as const;
    const size = tileSize({ w, h });
    expect(identityLayoutSpec(size, block).photo).toMatchObject({ edge: 'full', slot });
    expect(identityPhotoAspect(size, block)).toEqual(ratio);
  });

  it('separates the two portrait crops and assigns the editorial avatar to its own crop', () => {
    expect(identityLayoutSpec(tileSize({ w: 1, h: 1.5 })).photo.slot).toBe('portraitShort');
    expect(identityLayoutSpec(tileSize({ w: 1, h: 2 })).photo.slot).toBe('portraitTall');
    expect(identityLayoutSpec(tileSize({ w: 3, h: 2 }), { kind: 'identity', variant: 'editorial' })).toMatchObject({
      photo: { edge: 'avatar', slot: 'essaySquare' }, arrangement: 'essay',
    });
  });

  it('uses independent photo slots for the seven sizes in all three styles', () => {
    const slots = (['auto', 'cover', 'editorial'] as const).flatMap(variant => {
      const block = { kind: 'identity', variant } as const;
      return recommendedSizes(block, 4).map(size => identityLayoutSpec(tileSize(size), block).photo.slot);
    });
    expect(new Set(slots).size).toBe(21);
  });

  it('keeps square and feature photos independent and a removal scoped to one slot', () => {
    const square: TeacherIdentityCard = { kind: 'identity', avatarId: 2, stylePhotos: { square: 2 } };
    const dimensions = { 2: { w: 1000, h: 480 }, 3: { w: 624, h: 1200 } };
    expect(teacherIdentitySlotImageId(square, 2, 'square', dimensions)).toBe(2);
    for (const slot of ['compact', 'feature', 'coverWide', 'coverFeature', 'coverSquare'] as const) {
      expect(teacherIdentitySlotImageId(square, 2, slot, dimensions)).toBeUndefined();
    }
    const both = { ...square, stylePhotos: { ...square.stylePhotos, feature: 3 } };
    const removed = withoutTeacherIdentityPhoto(both, 'feature');
    expect(removed.stylePhotos).toEqual({ square: 2, feature: null });
    expect(removed.avatarId).toBe(2);
    expect(teacherIdentitySlotImageId(removed, 2, 'feature', dimensions)).toBeUndefined();
    expect(teacherIdentitySlotImageId(removed, 2, 'square', dimensions)).toBe(2);
  });

  it('blocks avatar fallback for a slot explicitly removed by the teacher', () => {
    const block: TeacherIdentityCard = { kind: 'identity', avatarId: 1, stylePhotos: { strip: 1 } };
    const removed = withoutTeacherIdentityPhoto(block, 'compact');
    expect(removed.avatarId).toBe(1);
    expect(teacherIdentitySlotImageId(removed, 1, 'compact')).toBeUndefined();
    expect(teacherIdentitySlotImageId(removed, 1, 'strip')).toBe(1);
    const shared = withoutTeacherIdentityPhoto({ kind: 'identity', avatarId: 1 }, 'compact');
    expect(shared.stylePhotos).toEqual({ compact: null });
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

it('keeps the same slot and crop dimensions when flipping either photo axis', () => {
  for (const dimensions of [{ w: 2, h: 1 }, { w: 2, h: 2 }, { w: 1, h: 2 }]) {
    const size = tileSize(dimensions);
    const identity = { kind: 'identity' as const, variant: 'auto' as const };
    const flipped = { ...identity, photoPosition: 'end' as const };
    expect(identityLayoutSpec(size, flipped).photo).toEqual(identityLayoutSpec(size, identity).photo);
    expect(identityPhotoAspect(size, flipped)).toEqual(identityPhotoAspect(size, identity));
  }
});

it('uses the compact identity photo slot when the profile has no footprint or preset', () => {
  const block = { kind: 'identity' as const };
  for (const columns of [2, 4] as const) {
    const size = tileSize(defaultBlockSize(block, columns));
    expect(identityLayoutSpec(size, block).photo.slot).toBe('compact');
  }
});
