import { WATCH_LOCAL_EVENTS } from '@cuberoot/app-ui/watch-cube';
import { EVENTS } from '@cuberoot/shared/timer/types';

export const watchEvents = EVENTS.filter(event => WATCH_LOCAL_EVENTS.includes(event.id))
  .map(({ id, nameEn, nameZh, group }) => ({
    id, en: nameEn, zh: id === 'll' ? '顶层' : nameZh, training: group === 'cfop' || group === 'll',
  }));
