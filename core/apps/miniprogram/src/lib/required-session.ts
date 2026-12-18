import { miniProgramApi } from './platform';

export interface RequiredSessionDestination {
  tab: boolean;
  url: string;
}

let pendingDestination: RequiredSessionDestination | null = null;

export function openRequiredSessionLogin(destination: RequiredSessionDestination): void {
  pendingDestination = destination;
  const cancel = () => {
    if (pendingDestination === destination) pendingDestination = null;
  };
  try {
    miniProgramApi().switchTab({ url: '/pages/account/index', fail: cancel });
  } catch {
    cancel();
  }
}

export function resumeRequiredSessionDestination(): boolean {
  if (!pendingDestination) return false;

  const destination = pendingDestination;
  pendingDestination = null;

  try {
    if (destination.tab) {
      miniProgramApi().switchTab({
        url: destination.url,
      });
    } else {
      miniProgramApi().navigateTo({
        url: destination.url,
      });
    }
    return true;
  } catch {
    return false;
  }
}
