import { expect, it } from 'vitest';
import { teacherIdentityStylePhoto } from '@/lib/teacher-directory-api';
import { tileSize } from '@/lib/teacher-bento-layout';
import type { TeacherProfileLayout } from '@cuberoot/shared/platform';
import { formatPhotoRatio, photoAspects, photoOrientation, pickBestPhotos } from '@/lib/teacher-bento-media';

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

it('keeps the compatible legacy portrait in unset slots and respects explicit removal', () => {
  const profileLayout: TeacherProfileLayout = { template:'bento', blocks:[{kind:'identity',avatarId:1}] };
  const legacy = { images:[], profileLayout };
  expect(teacherIdentityStylePhoto(legacy, 'byline', [1,1], meta)?.id).toBe(1);
  expect(teacherIdentityStylePhoto(legacy, 'feature', [3,4], meta)).toBeUndefined();
  const migrated = { images:[], profileLayout:{ ...profileLayout, blocks:[{ kind:'identity',avatarId:1,stylePhotos:{square:2,compact:null,cover:2} }] } as TeacherProfileLayout };
  expect(teacherIdentityStylePhoto(migrated, 'byline', [1,1], meta)?.id).toBe(1);
  expect(teacherIdentityStylePhoto(migrated, 'compact', [1,1], meta)).toBeUndefined();
  expect(teacherIdentityStylePhoto(migrated, 'feature', [3,4], meta)).toBeUndefined();
  expect(teacherIdentityStylePhoto(migrated, 'cover', [16,10], meta)?.id).toBe(2);
  expect(teacherIdentityStylePhoto(migrated, 'cover', [3,2], meta)).toBeUndefined();
});
