import { createActivity } from '../../vendor/app-foundation/repository-activity-0.10.0.mjs';
import { resolve } from 'node:path';

function area(path, scope) {
  const value = path.toLowerCase();
  for (const [key, pattern] of areas) if (pattern.test(value)) return key;
  for (const [key, pattern] of areas) if (pattern.test(scope)) return key;
  if (value.startsWith('core/apps/api/')) return 'api';
  if (value.startsWith('core/packages/client/')) return 'web';
  return 'other';
}
const areas = [
  ['assistant', /assistant|(?:^|[\/_.-])(?:chat|agent)(?:$|[\/_.-])/],
  ['vision', /^research\/reconer\//],
  ['recon', /recon(?:struct|[\/_.-]|$)|video-review/],
  ['sim', /(?:^|[\/_.-])(?:sim|simulator|hands)(?:$|[\/_.-])|puzzle-render|visualcube/],
  ['timer', /timer|stopwatch|bluetooth/],
  ['platform', /(?:^|[\/_.-])platform(?:$|[\/_.-])/],
  ['tutorial', /tutorial|course|lesson/],
  ['competitions', /competit|contest|calendar|wca|ranking|(?:^|\/)comp(?:s|\/|$)/],
  ['solver', /solver|scramble|cross-trainer/],
  ['alg', /(?:^|[\/_.-])alg(?:s|orithm|[\/_.-]|$)/],
  ['team', /workspace|employee|admin|team-|staff/],
  ['account', /account|login|auth(?:[\/_.-]|$)/],
  ['mini', /miniprogram|miniapp|douyin/],
  ['mobile', /mobile|android|(?:^|\/)ios(?:\/|$)|harmony/],
  ['desktop', /desktop|tauri/],
  ['dev', /dev-workbench|dev-preview|\/dev\/|^core\/scripts\/|^scripts\/|^ops\/|^(dev|ci|architecture)$/],
  ['home', /(?:^|[\/_.-])home(?:[\/_.-]|$)|deskpet/],
  ['shared', /app-ui|shared\/src/],
];

export const project = '2017YANR02/cuberoot.me';
export const activity = createActivity({
  root: resolve(import.meta.dirname, '../../..'), project, area,
});
export const { codeActivity } = activity;
