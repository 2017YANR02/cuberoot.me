import { expect, it } from 'vitest';
import { teacherIdentityStylePhoto, teacherPortrait } from '@/lib/teacher-directory-api';
import { tileSize } from '@/lib/teacher-bento-layout';
import type { TeacherProfileLayout } from '@cuberoot/shared/platform';
import { effectiveTeacherMediaPosition, formatPhotoRatio, photoAspects, photoOrientation, pickBestPhotos, teacherMediaRatio } from '@/lib/teacher-bento-media';

const photos = [{ id: 2 }, { id: 1 }, { id: 3 }];
const meta = { 1: { w: 1000, h: 1000 }, 2: { w: 1600, h: 1000 }, 3: { w: 750, h: 1000 } };

it('classifies ratios and independently picks the closest photo for a single slot', () => {
  expect(photos.map(photo => photoOrientation(meta[photo.id as keyof typeof meta]))).toEqual(['landscape', 'square', 'portrait']);
  expect(pickBestPhotos(photos, [[1, 1]], meta)).toEqual([{ id: 1 }]);
  expect(pickBestPhotos(photos, [[3, 4]], meta)).toEqual([{ id: 3 }]);
  expect(pickBestPhotos(photos, [[16, 10]], meta)).toEqual([{ id: 2 }]);
});

it('assigns the lead slot first and picks distinct photos for the remaining slots', () => {
  expect(pickBestPhotos([...photos, photos[0]], [[3, 4], [1, 1], [16, 10], [1, 1]], meta)).toEqual([{ id: 3 }, { id: 1 }, { id: 2 }]);
});

it('uses the author’s order until metadata is complete and for equally good matches', () => {
  expect(pickBestPhotos(photos, [[3, 4], [1, 1]], { 3: meta[3] })).toEqual(photos.slice(0, 2));
  expect(pickBestPhotos(photos, [[1, 1]], { 1: meta[1], 2: meta[1], 3: meta[3] })).toEqual([photos[0]]);
});

it('gives teaching photos in a pair the same display ratio', () => {
  expect(photoAspects(tileSize({ w: 4, h: 1.5 }), 'teaching', false, 2)).toEqual([[4,3],[4,3]]);
});

it('formats both integer and half-grid ratios as reduced integers', () => {
  expect(formatPhotoRatio([2, 1.5])).toBe('4:3');
  expect(formatPhotoRatio([4, 2.5])).toBe('8:5');
  expect(formatPhotoRatio([16, 10])).toBe('8:5');
  expect(formatPhotoRatio([.5, .5])).toBe('1:1');
});

it('uses a legacy shared crop only where stored dimensions match', () => {
  const profileLayout: TeacherProfileLayout = {
    template: 'bento',
    blocks: [{ kind: 'identity', avatarId: 1, stylePhotos: { portrait: 2, cover: 3, compact: null } }],
    photoMeta: { 1: { w: 900, h: 900 }, 2: { w: 1000, h: 780 }, 3: { w: 1200, h: 600 } },
  };
  const profile = { images: [], profileLayout };
  expect(teacherIdentityStylePhoto(profile, 'strip')?.id).toBe(1);
  expect(teacherIdentityStylePhoto(profile, 'compact')).toBeUndefined();
  expect(teacherIdentityStylePhoto(profile, 'byline')).toBeUndefined();
  expect(teacherIdentityStylePhoto(profile, 'portraitShort')?.id).toBe(2);
  expect(teacherIdentityStylePhoto(profile, 'portraitTall')).toBeUndefined();
  expect(teacherIdentityStylePhoto(profile, 'coverWide')?.id).toBe(3);
  expect(teacherIdentityStylePhoto(profile, 'coverSquare')).toBeUndefined();
  expect(teacherIdentityStylePhoto({ ...profile, profileLayout: { ...profileLayout, photoMeta: undefined } }, 'coverWide')).toBeUndefined();
});

it('keeps the representative directory photo independent from the canvas crop', () => {
  const profileLayout: TeacherProfileLayout = { template: 'bento', blocks: [
    { kind: 'identity', stylePhotos: { square: 5 } },
  ] };
  const profile = { images: [], profileLayout };
  expect(teacherPortrait(profile)?.id).toBe(5);
  expect(teacherIdentityStylePhoto(profile, 'square')?.id).toBe(5);
  expect(teacherIdentityStylePhoto(profile, 'feature')).toBeUndefined();
  expect(teacherIdentityStylePhoto(profile, 'compact')).toBeUndefined();
  expect(teacherIdentityStylePhoto(profile, 'coverWide')).toBeUndefined();
});

it.each([[2, 2], [2, 1], [2, 1.5], [1, 2], [1, 1.5]])('offers four gallery slots at %s × %s', (w, h) => {
  const size = tileSize({ w, h });
  expect(photoAspects(size, 'card')).toHaveLength(4);
  expect(photoAspects(size, 'card', true)).toHaveLength(1);
});

it('maps authored side slots onto the vertical axis only below 320px', () => {
  const positions = ['top', 'bottom', 'left', 'right'] as const;
  expect(positions.map(position => effectiveTeacherMediaPosition(position, 320))).toEqual(positions);
  expect(positions.map(position => effectiveTeacherMediaPosition(position, 319))).toEqual(['top', 'bottom', 'top', 'bottom']);
});

it('uses bounds and snaps only near the three reference proportions', () => {
  expect([.2, .31, .355, .48, .525, .693, .61, .8].map(value => teacherMediaRatio(value, true)))
    .toEqual([.25, .33, .33, .5, .5, .67, .61, .75]);
  expect(teacherMediaRatio(.48)).toBe(.48);
});
