import { createContext } from 'react';

// Keep the user's play/pause choice while a foreground view owns playback.
export const PlaybackSuspended = createContext(false);
