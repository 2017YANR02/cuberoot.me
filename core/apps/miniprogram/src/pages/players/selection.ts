import { WCA_ID_REGEX } from '@cuberoot/shared/wca-person';
import { tr } from '../../lib/i18n';
import { miniProgramApi } from '../../lib/platform';

// Tab pages are bundled independently and switchTab cannot carry query parameters.
interface LookupApp { pendingPlayer?: { id: string } }

export function openPlayer(id: string) {
  if (!WCA_ID_REGEX.test(id)) return;
  const app = getApp<LookupApp>();
  const selection = { id };
  app.pendingPlayer = selection;
  const fail = () => {
    if (app.pendingPlayer !== selection) return;
    delete app.pendingPlayer;
    miniProgramApi().showToast({ icon: 'none', title: tr({ zh: '未能打开选手页，请重试', en: 'Could not open player' }) });
  };
  try {
    miniProgramApi().switchTab({ url: '/pages/players/index', fail });
  } catch {
    fail();
  }
}

export function takePlayer() {
  const app = getApp<LookupApp>();
  const id = app.pendingPlayer?.id;
  delete app.pendingPlayer;
  return id;
}
