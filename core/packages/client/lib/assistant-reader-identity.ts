import {getAuthUser,getRolePreview,type WcaUser} from './auth-store';
import {getWebSessionMarker} from './web-session';

// Storage notifications can replace a user object during session restoration.
// Bind private views to the session and effective role, never a token or name.
export function readerIdentity(user:WcaUser|null=getAuthUser()){
  if(!user?.uid)return null;
  const preview=getRolePreview();
  return JSON.stringify([user.uid,user.wcaId,user.isAdmin,getWebSessionMarker(),preview?.id,preview?.role]);
}
