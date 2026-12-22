/** Native shells resolve every script and stylesheet through a local
 * protocol handler. Group only the modules already needed at startup.
 * Recursively adding dependencies also pulls in lazy re-exports such as
 * video calls and puzzle maps. Workers keep Vite's own output settings. */
export const installedAppOutput = {
  codeSplitting: {
    groups: [{
      name: 'app-shell',
      tags: ['$initial' as const],
      includeDependenciesRecursively: false,
    }],
  },
};
