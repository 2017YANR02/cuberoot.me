import { TEACHER_IDENTITY_PRESETS, type IdentityPreset } from '@cuberoot/shared/platform';

export * from '@cuberoot/shared/platform';
// Used for the order of the editor’s preset buttons.
export const identityPresets = Object.keys(TEACHER_IDENTITY_PRESETS) as IdentityPreset[];
