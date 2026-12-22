import { HOME_BACKGROUND_ASSETS } from '@cuberoot/shared/appearance';

export function publicBackgroundAsset(name: string): string {
  return `${HOME_BACKGROUND_ASSETS}/${name}.webp`;
}
