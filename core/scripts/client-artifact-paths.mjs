// Build and test inputs shared by client tooling and the applications that own the artifacts.
import { fileURLToPath } from 'node:url';

export const apiMigrations = fileURLToPath(new URL('../apps/api/migrations/', import.meta.url));
export const verifiedFtoMigration = apiMigrations + '0424_verified_fto_stages.sql';
export const rootbeastNavigationImages = fileURLToPath(new URL(
  '../apps/mobile/ios/App/App/Assets.xcassets/RootbeastNavigation3D.imageset/', import.meta.url,
));
