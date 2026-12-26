# CubeRoot Mobile

React + Vite + Capacitor 8 host for Android and iOS. The five installed clients consume the same React product from `@cuberoot/app-ui`; this package contains only Capacitor and Android/iOS adapters. HarmonyOS NEXT, Windows and macOS follow the [five-platform single-source contract](../../../docs/product/apps/cross-platform-app-contract.md) and must not fork the shared product UI.

Status: active native host. `src/`, `package.json`, `capacitor.config.ts`, `android/`, `ios/` and this README are its platform implementation sources of truth; `core/packages/app-ui` owns the React product layer. Progress is recorded only in `docs/product/apps/mobile-app-roadmap.md`, and the website is not this app's source tree.

The bundled Timer surface is local-first: timing, statistics, settings and history work from the packaged `dist/` without a network connection. Real competition scrambles use a bounded per-event online/cache hybrid (50 entries, seven-day TTL). For one of the 19 Timer events mapped to a real WCA pool, a cold offline miss is an explicit loading/error state and never silently substitutes a random scramble. For an event with no WCA mapping, both Web and installed clients normalize the source to Random and use that same event's local provider; they never fall back to 3×3. Tools, account details, and Competitions display the website inside the shared four-tab shell; the remote website is not the app's automatic start screen and is never copied into Mobile source.

During inspection and an active solve, the shared mobile UI requests the standard screen wake lock and releases it immediately afterward. The official Capacitor Haptics plugin provides ready/stop feedback when supported; unsupported devices keep the timer functional without a second platform-specific timing implementation.

Android and iOS smart-cube access use a thin `@capacitor-community/bluetooth-le` transport. The Android bridge has code-level support for GAN v2/v3/v4, MoYu32, and QiYi: runtime-neutral protocol parsing, crypto, device-clock reconciliation and cube-state tracking live in `@cuberoot/shared`, while `@cuberoot/app-ui` owns protocol selection and connection sequencing without adding a second timing implementation. Physical-device evidence still covers only an OPPO Reno7 Pro 5G `PFDM00` on Android 13 / ColorOS 13.1 with a GAN 16 UI. Real notifications, parsed turns and a complete scramble-match → first-turn start → solved-state stop flow have passed on that GAN v4 pair; the first recorded hardware solve was `5.20`. GAN v2/v3, MoYu32, and QiYi remain code- and automated-test-level until their device matrix is completed. On iOS, the native picker returns a CoreBluetooth UUID, so the adapter performs a bounded exact-device advertisement scan and passes manufacturer data to the same shared MAC extractor. That iOS source path has automated coverage, but support is not claimed until an iPhone + GAN device completes the hardware matrix.

## Maintenance rule

Android and iOS share the five-platform account inbox. Version 3 notifications preview the sender, subject and message text across all five clients, within channel and system preview limits. Competition announcements and reminders still honor their separate system notification preference. Public competition taps open Tools, and inbox taps open the authenticated account surface. Version 1 and 2 devices keep their existing capabilities. Deploy migration 0372 with the compatible API before distributing v3 clients. Configuration and verification are described in [the push runbook](../../../docs/operations/record-notification-setup.md).

Smart-cube live views and complete solve reports use `@cuberoot/timer-ui/LiveCubeState`, `@cuberoot/timer-ui/reconstruct-report`, and `@cuberoot/timer-ui/solve-recap`. The same components are consumed by Web; their geometry/animation comes from the existing `puzzle-render-core` package and pure reconstruction/orientation logic from `shared`. Keep the shared smart-cube settings, including the live gyroscope switch, and `useAutoReady` shared as well. Stored solves can contain moves, device metadata, and optional gyro tracks; replay links intentionally include this data when the user shares them. Do not replace this with an iOS-only renderer, report, or account form. Current proof levels and remaining drivers/device tests belong in the roadmap and timer parity tracker.

- The highest-level installed-client contract is `docs/product/apps/cross-platform-app-contract.md`: Android, iOS, HarmonyOS NEXT, Windows, and macOS are one product backed by shared domain/UI code and thin platform hosts. This package remains the Android/iOS Capacitor host; it must not become a source dependency of the existing Harmony/Desktop apps.
- The four-surface contract is `docs/product/apps/mobile-three-tab-contract.md`: all installed clients share Timer, Tools, Competitions, and Account. Timer follows the dedicated parity tracker; Tools, account details, and Competitions display the real website instead of copying its cards, routes, or account UI into a host.
- Tools, Competitions, and Account keep separate website browsing contexts inside the shared React shell. Their system-back behavior uses the runtime-neutral `@cuberoot/shared/mobile-embed` message contract plus the website's no-UI `MobileEmbedBridge`; never replace that with Android-only or iOS-only route tables.
- The complete timer product must track the website `/timer` UI and behavior through `docs/product/apps/mobile-timer-parity-tracker.md`, with `docs/product/apps/mobile-timer-zero-omission-audit.md` as its mandatory adversarial inventory. Visual similarity alone is not completion: every visible control needs the same real interaction and state, and Web/Mobile shared React UI belongs in `@cuberoot/timer-ui` instead of being copied into this app.
- Keep framework-free timer, scramble, validation, statistics and serialization logic in `@cuberoot/shared` so the website and app import the same implementation.
- Keep mobile-owned code to the compact Capacitor workflow and native bridges. Shared timer persistence lives in `@cuberoot/app-ui`.
- Fetch changing content through versioned APIs or static data instead of copying it into the app.
- Do not copy or independently reimplement the website inside this package; Tools, account details, and Competitions display its canonical online routes.
- Keep Web Bluetooth and Capacitor BLE as thin platform transports over the same shared protocol, state and clock modules.
- Every capability reachable on website `/timer` remains a parity obligation. A missing Mobile adapter/effect keeps the corresponding roadmap item incomplete; temporary capability guards must not be documented as acceptance, silently turn multiplayer into read-only one-player state, or make an omitted Stackmat entry count as complete.

## Five-platform target

The five target platforms deliberately use three host boundaries rather than five business implementations:

- `core/apps/mobile`: the existing Capacitor host for Android and iOS.
- `core/apps/harmony`: the ArkTS + ArkWeb host for HarmonyOS NEXT; an unsigned HAP builds locally, while device, BLE, signing and distribution evidence remain pending.
- `core/apps/desktop`: the single Tauri host for both Windows and macOS; macOS local app/DMG evidence does not substitute for Windows, signing, notarization or device BLE.

The shared four-surface React composition has been extracted into the real multi-consumer `@cuberoot/app-ui` package. Mobile, Desktop and Harmony import that public package; no host may import another app's source, CSS or `dist`. Timer UI continues to migrate into `@cuberoot/timer-ui`; domain rules, schemas, protocols, and state machines with real cross-runtime consumers live in `@cuberoot/shared`. System calls remain in each host adapter.

Harmony and Desktop hosts may implement only system adapters such as BLE transport, secure storage, auth/deep-link handoff, files, sharing, printing, wake lock, windowing, and lifecycle. A PWA remains a useful website entry, but it is not evidence that the committed Windows or macOS client target is complete.

## Commands

Run these from `core/`:

Push acceptance uses a separate entry: start `pnpm --filter @cuberoot/server push:acceptance` and `pnpm --filter @cuberoot/mobile push:acceptance:dev`, then open `http://127.0.0.1:4175/`. It uses ephemeral fixture identities and memory-only bindings, never production login or Keychain. `push:acceptance:build` writes a separate marked output; normal release builds reject those assets. See the [isolated acceptance runbook](../../../docs/operations/record-notification-setup.md#6-隔离-api-与推送验收入口) for pairing, private HTTPS/native preparation and the boundary between fixture checks and real delivery.

Android push build configuration: `pnpm --filter @cuberoot/mobile android:push:check debug` (or `release`) prints only status and missing variable names. To use a local file, copy `.env.android-push.example` to ignored `.env.android-push.local` and append `--push-env-file .env.android-push.local` to the check or `android:apk:debug` / `android:apk:direct` / `android:apk:play` command. Release builds run the same check before Gradle. CI injects repository-scoped client credentials only in the Android artifact build step; required-provider gates and the server-only credential boundary are detailed in [notification setup](../../../docs/operations/record-notification-setup.md#ci-注入位置与凭据清单). This does not validate provider accounts or device delivery.

iOS APNs credentials stay in the API. From `core/`, run `pnpm --filter @cuberoot/server apns:check --push-env-file .env --environment sandbox` for an offline check of the API configuration and private key. `--require-enabled` additionally requires both send gates. Expected environment, key validity, signed-app entitlements and Apple authorization are separate checks; see the [APNs credential checklist](../../../docs/operations/record-notification-setup.md#apns-本地离线检查与凭据清单). The checker never sends a notification or starts a worker.

```powershell
pnpm --filter @cuberoot/mobile dev
pnpm --filter @cuberoot/mobile test
pnpm --filter @cuberoot/mobile typecheck
pnpm --filter @cuberoot/mobile build
pnpm --filter @cuberoot/mobile assets:android
pnpm --filter @cuberoot/mobile assets:ios
pnpm --filter @cuberoot/mobile cap:sync
pnpm --filter @cuberoot/mobile cap:sync:android
pnpm --filter @cuberoot/mobile cap:sync:ios
pnpm --filter @cuberoot/mobile android:open
pnpm --filter @cuberoot/mobile android:run
pnpm --filter @cuberoot/mobile ios:doctor
pnpm --filter @cuberoot/mobile ios:build
pnpm --filter @cuberoot/mobile ios:open
pnpm --filter @cuberoot/mobile ios:run
```

`cap:sync` remains the Android-compatible entry point. The platform-specific sync commands build the same web app and copy it into the selected native project. Run the matching command after changing React or shared code and before making a native build.

### Open CubeRoot Dev on a simulator or phone

On macOS or Windows with the [development command](../../../docs/contributing/local-setup.md) configured, administrators can open the desktop pet’s **Device preview** panel. Start the server with `cuberoot`. On a configured Mac or Windows PC, **Switch to local** on the live site can start it in the background. The device panel shows launch progress. Windows lists locally configured Android emulators, authorized Android phones and DevEco Studio phone emulators. Missing Android and HarmonyOS phone emulators appear as setup targets. Setup reuses installed images or requests an image from the vendor and creates the device. Follow the vendor setup or license prompt when required. Huawei limits CLI image downloads to mainland China. For custom SDK locations use `ANDROID_HOME` and `DEVECO_STUDIO_HOME`. Once the server is ready, refresh the devices, choose one and click **Open device**.

**CubeRoot Dev workspace** opens independently of the local website. The dashboard shows 7, 30 or 90 days of activity on the current branch, daily commit details, commit types, working copy status and the most recent 20 GitHub Actions runs (requires an authenticated GitHub CLI with repository access). Copy a development brief for a handoff, or open a workflow run to inspect its logs. The home screen embeds the same administrator overview served at /admin, choosing the local site when ready and the live site otherwise. Its normal site session controls access. Team activity groups non-merge commits by author and shows reported hours from visible, submitted workspace reports. Only dated hour intervals are counted, with overlaps merged per member and work date. The device view shows local server readiness, the device list, and the last device launch from either the workspace or the desktop pet. Search by device name or filter physical devices, simulators and setup targets. Activity & diagnostics shows seven local calendar days of launch outcomes, platform distribution, recorded phase durations, recent failures, Git status and links to existing team resources. Days before recording began are marked as unobserved. Launch records are local to the checkout. The AI diagnostics view can copy a JSON snapshot or the configuration for a read-only local stdio MCP client. Agents can also run `node core/scripts/dev-workbench/context.mjs` from the repository root. On Windows, double-click [CubeRoot Dev.vbs](../../scripts/CubeRoot%20Dev.vbs) to open the same workspace in the default browser.

For the macOS Finder or Dock entry, double-click [安装 CubeRoot Dev.command](../../scripts/安装%20CubeRoot%20Dev.command). **CubeRoot Dev.app** remembers its checkout and updates itself on open when its sources or icon change. Run the installer again if you move the checkout. The desktop pet and the Finder app use the same device list and launch scripts for Apple, Android and HarmonyOS targets. On macOS, choose **Set up and open** for a missing stock Apple simulator. Xcode reuses a compatible installed runtime or downloads one, creates the device if needed, then opens the preview. The iPhone Duo preset uses the dedicated Duo runtime. The custom store screenshot watch is listed only if already configured. When several simulators have the same name, it prefers the one in Device Hub. Every target checks its local native inputs and the installed build. It builds and installs a development update on first use, after native changes, or when the installed preview has been replaced. Otherwise it opens the installed app directly. While a launched preview runs, CubeRoot Dev watches the same native inputs for that device. Saving Swift, Android native sources or HarmonyOS ArkTS triggers a local debug build, installation and app restart. Multiple active devices update in sequence. The workspace dashboard records those launches. Closing the app ends its watch. Each mobile launch runs pnpm install using the local cache first. Workspace manifests, lockfiles, patches and SDK versions are watched. Harmony also installs module dependencies with ohpm. Physical Apple builds can refresh development provisioning through the Xcode account. Initial device trust and account sign-in use the platform prompts. On iOS, Android and HarmonyOS, ordinary web UI edits still update through Vite. Apple Watch runs its bundled watchOS interface. Shared WebView injection scripts, native menu artwork and iOS recording cues are installed with the host. VisualCube uses its TypeScript sources in browser development, and the Mobile, Desktop and Harmony Vite servers mirror edits to the local solver workers, WASM and tables into their public assets. In a desktop `tauri dev` session, edits to the shared scripts embedded by Rust also restart the host.

- **iPhone / iPad:** Pair once in [Xcode Device Hub](https://developer.apple.com/documentation/xcode/managing-your-simulated-and-physical-devices-in-device-hub) and enable Developer Mode. iOS 27 or later supports pairing over the same Wi‑Fi network. CubeRoot Dev forwards the phone's loopback ports 1420 (Mobile Vite) and 3000 (local Next.js website) to the paired Mac. Run the local website on port 3000 to use video review and embedded account pages. Reopening the development app from the Home Screen resumes live reload while the previous connection is available. It opens its bundled interface offline. Select the phone in CubeRoot Dev again if the pairing tunnel address changes. Earlier tunnel-address previews have their own WebView storage.
- **Apple Watch:** Choose a paired development watch or a watchOS simulator in the device picker. A physical watch requires Xcode development signing.
- **HarmonyOS:** Choose a DevEco phone emulator or an authorized HDC phone. A phone needs a development signing profile for the `live` product (`me.cuberoot.app.dev`).
- **Android:** Enable [Wireless debugging](https://developer.android.com/tools/adb#connect-to-a-device-over-wi-fi) and pair in Android Studio over the same Wi‑Fi network, or connect over USB and allow debugging. The launcher lists Android phones once ADB connects.

On iOS and Android, the Mobile Vite preview loads the embedded **Me** pages from the local Next.js website on port 3000. Run `cuberoot` to serve My space, Account & security, Notifications, Competition announcements and Pro from the local checkout. The bundled app uses the public website.

Each checkout has its own iPhone build cache in Xcode's DerivedData directory. If the launcher finds a relocated cache or a missing downloaded Swift package artifact, it builds in a fresh directory and keeps the old cache in place.

### Android payment distributions

One source tree and one Web bundle serve both channels. Gradle `-PmobileDistribution=play` (the default) enables Google Play Billing; `-PmobileDistribution=direct` exposes the existing website Alipay/WeChat H5 checkout through the native Browser adapter. The native `Distribution` plugin reads `BuildConfig.DISTRIBUTION`; URL parameters, user agents and Vite environment variables cannot switch channels. Missing/unknown native configuration fails closed to Play. iOS keeps its Apple adapter.

From `core/`, `pnpm --filter @cuberoot/mobile android:apk:direct` and `android:apk:play` build/sync the shared bundle and run the corresponding release APK build. Both require the existing four `MOBILE_UPLOAD_*` signing variables. They never silently produce a distributable unsigned APK. Direct APKs are under `android/app/build/direct/outputs/apk/release/`; Play keeps `android/app/build/outputs/apk/release/`. Direct AAB builds are rejected. For local debug checks, sync first and run `./gradlew.bat assembleDebug -PmobileDistribution=direct` from the Android directory (use `./gradlew` outside Windows). Use JDK 21 as required by Capacitor.

The application ID remains `me.cuberoot.app`. Confirm the installed app-signing certificate, package ID and monotonically increasing `MOBILE_VERSION_CODE` before distributing updates. A Play **upload** key is not necessarily the Play **app-signing** key; matching package IDs alone do not allow cross-channel upgrades. Do not reuse a debug/CI certificate for public downloads.

Direct checkout creates the normal authenticated website order, then opens an allowlisted official cashier through the merchant-origin `/membership/checkout` page. This establishes the Referer required for WeChat H5 without transferring an account session to the external browser. Closing the browser/returning to the app triggers a fresh authenticated order query; only server settlement grants membership. Polling also supports a manual retry. One-time purchases support Alipay and WeChat. Auto-renewal uses the website subscription flow with explicit consent and separate payment and authorization checks. Existing store subscriptions remain managed in their original store. Direct does not register or synchronize Play Billing; the shared Android dependency remains packaged but inactive.

Deploy the compatible website (including the checkout relay) and API before distributing a direct APK. Verify merchant H5 domain configuration, real-device wallet launch/cancel/return, offline recovery and account switching separately from unit tests. No payment SDK credentials belong in the app or repository.

## Android emulator on macOS

An Android phone is not required for ordinary UI development. Use the official Android Studio AVD for installation, startup, layout, timing, persistence and basic lifecycle checks. From Android Studio, open **Tools > Device Manager**, start an available virtual device, then run this from `core/`:

```powershell
pnpm --filter @cuberoot/mobile android:run
```

For command-line diagnosis, discover the current SDK and AVD instead of assuming a machine-specific name or path:

```bash
"$ANDROID_HOME/emulator/emulator" -list-avds
adb devices
"$ANDROID_HOME/emulator/emulator" -avd <AVD_NAME> -gpu host
```

The first full boot can take more than two minutes. If `adb devices` temporarily reports `offline`, wait for the boot before reinstalling; if it remains stuck, restart ADB and cold-boot without loading a stale snapshot:

```bash
adb kill-server
adb start-server
"$ANDROID_HOME/emulator/emulator" -avd <AVD_NAME> -gpu host -no-snapshot-load
```

Read the emulator log before changing settings. On the current 16 GB development Mac, the API 36 AVD allocates about 2.5 GB itself and the GUI reported needing about 5 GB of host memory available; keeping 6–8 GB available is a practical target when Android Studio is also open. Close memory-heavy apps if the emulator falls back to slow software graphics. Do not use `-wipe-data` unless losing all data inside that AVD is explicitly acceptable.

An emulator does not close the physical-device gates. BLE smart-cube transport, real haptic feel, OEM permission behavior, background/power behavior, sharing and release installation still require an Android phone before their roadmap items can be checked off. The current OPPO + GAN 16 UI pair closes only the explicitly recorded BLE scan/connect/notify/move gates; disconnect, background and adverse-condition tests remain separate.

On macOS, run `ios:doctor` first, use `ios:build` for a repeatable unsigned Simulator build, and use `ios:open` for signing or device work in the checked-in Xcode project. If `ios:doctor` cannot find `simctl`, open Xcode > Settings > Locations > Command Line Tools and select the installed Xcode. A shell-scoped `DEVELOPER_DIR` or `sudo xcode-select --switch <Xcode.app>/Contents/Developer` is also valid; no personal Xcode path is stored in the repository. Keep Automatic Signing enabled and select the paid Apple Developer team locally; Xcode account state, signing credentials, provisioning profiles, DerivedData and `xcuserdata` must never be committed.

`assets:android` first regenerates the website/PWA icons, then derives every Android launcher density and the light/dark Android system splash. `assets:ios` derives the opaque App Store icon and light/dark launch images from the same brand source. The brand SVG and one locked `sharp` dependency are the only sources, so there is no second hand-maintained image set. CI reruns both generators and fails on tracked or untracked drift.

## iPhone UI automation

### iPad layout checks and App Store screenshots

For the current iPhone, iPad and Apple Watch listing, use the [store screenshot manifest](../../../docs/compliance/app-store-screenshots/README.md). The current iPad set is portrait only.

For web and app device tests, follow the [device selection and launch rules](../../../docs/contributing/development.md#设备测试入口). Start with the current **CubeRoot Dev → 设备** list. Use Device Hub to inspect the selected Apple simulator and adjust its display or orientation.

Run routine iPad layout checks on all four Device Hub models: iPad mini (A20 Pro), iPad (A16), iPad Pro 11-inch (M5), and iPad Pro 13-inch (M5). For App Store artwork, capture the 13-inch Pro in portrait and landscape. Dismiss onboarding before capturing the full Tools page.

### Xcode 27 / iPhone Duo simulator

Xcode 27 uses **Device Hub** for the simulator UI. Open **Xcode → Open Developer Tool → Device Hub**, select **iPhone Duo**, and use **Closed / Partially Open / Open** below the device to check its different screen sizes. See Apple's [Device Hub guide](https://developer.apple.com/documentation/xcode/managing-your-simulated-and-physical-devices-in-device-hub). Do not assume the older `Simulator.app` path exists.

For a manual native build, run `pnpm --filter @cuberoot/mobile ios:build` from `core/`, then use `xcrun simctl list devices available` to match the simulator selected in CubeRoot Dev. Use its actual UDID below. Skip the boot command if it is running. Safari website checks do not require a native build.

```bash
xcrun simctl boot "$IOS_SIMULATOR_UDID"
xcrun simctl bootstatus "$IOS_SIMULATOR_UDID" -b
IOS_SIMULATOR_APP="$(node --input-type=module -e 'import { tmpdir } from "node:os"; import { join } from "node:path"; console.log(join(tmpdir(), "cuberoot-mobile-ios-derived-data", "Build/Products/Debug-iphonesimulator/App.app"))')"
xcrun simctl install "$IOS_SIMULATOR_UDID" "$IOS_SIMULATOR_APP"
xcrun simctl launch "$IOS_SIMULATOR_UDID" me.cuberoot.app
```

The app path follows the existing `ios:build` script. Install updates without erasing the simulator; do not uninstall to refresh a build. For Duo screenshots, `simctl io <UDID> enumerate` identifies its displays; select the active display explicitly when capturing. Simulator startup and visible layouts do not validate physical BLE, haptics, APNs delivery or store signing.

For this Mac's real-iPhone screenshot and UI automation setup, see [iOS device automation](docs/mobile-ios-automation.md). It uses Appium/XCUITest against the installed app without resetting its data; it is separate from production dependencies and native release builds.

## Trackpad and remote keyboard on iOS and iPadOS

Open **Tools → Trackpad** or long-press the CubeRoot app icon and choose **Trackpad** or **Remote keyboard**. The same native entry works on iPhone, unfolded devices and iPad independently of account status. On the same local network, open **View → Trackpad** in the [direct-download Mac app](../desktop/README.md) and match the codes, or scan the short-lived QR code. The workbench also supports its existing multi-computer routing.

The system keyboard can switch to WeType using the globe key. The receiver previews marked pinyin near the focused editor without changing its contents or clipboard. WeType's U+2006 syllable spaces are removed only from this preview. Only committed text is copied and pasted. Audio stays with the input method. After a 180 ms pause it keeps the confirmed text visible on the mobile device, copies the new batch to the computer and requests a paste only into an editable focused control. Preserve word boundaries between batches. No Return key is sent. Test both the paste and clipboard-only cases. Verify that a UIKit-hosted keyboard can send after an app switch. Never assume the environment scene phase is accurate inside a standalone UIHostingController. Backgrounding releases held buttons. Returning uses the saved pairing and target without replaying unacknowledged text. Pairing an iPad must preserve a previously paired iPhone. Disconnect the active controller before switching devices.

## UU Remote

Open **Account → UU Remote** in the bundled App shell. Install UU Remote 4.42.0 or later, sign in there and add a Windows/macOS computer with remote access enabled. Bind a computer in UU's picker, then choose full-screen control or picture in picture (iOS 18+ with PiP support). The official protocol is documented at https://github.com/netease-uuyc/uuremote-integration-guide.

`@cuberoot/app-ui` owns the UI and request lifecycle; `src/uu-remote.ts` supplies Capacitor AppLauncher, launch/event URLs and the existing secure-storage adapter. Android callbacks use the actual application ID, including `.debug`; iOS keeps `me.cuberoot.app`. Binding and pending request IDs are stored together in Keychain/Keystore, never uploaded or passed into website frames. Requests expire after 30 minutes; stop waiting invalidates late callbacks without terminating UU's remote session. Full-screen mode has no success callback. Removing the local binding does not revoke the computer in UU or terminate its session. UU account changes can require rebinding.

After source changes, build the Mobile bundle and sync both native projects. Device acceptance must separately cover bind/cancel, cold return, full-screen, PiP success/unsupported, offline computer, changed UU account and local removal. Native builds alone do not prove a real remote connection; no store release or device authorization is implied.

## Persistence

The installed timer repository in `core/packages/app-ui/src/data/timer-repository.ts` serializes writes. Hosts supply transactional SQLite storage through `configureTimerStorage`. The database stores individual solves and a versioned directory. The first launch validates and copies legacy IndexedDB records without deleting the original. IndexedDB still holds rotating backups and serves browser previews.

In Timer settings under Data, csTimer JSON and DCTimer SQLite files are previewed locally before appending new groups. CubeRoot backups replace the database after confirmation. Import accepts up to 128 MiB. One undo restores the complete pre-import state, including settings. Manual cloud snapshots are limited to 16 MiB. Optional per-account sync exchanges new solves through `/v1/timer/sync` (migration 0425). Edits and deletions stay local.

## Account authentication

Android and iOS use the shared `InstalledAuthClient` from `@cuberoot/app-ui`; `src/mobile-auth.ts` supplies only the Capacitor Browser and secure-storage runtime. Do not add native login forms or a second account model. The account flow is shared by all installed clients.

- The bottom Account tab opens the bundled Account home. The App and the website share the first-party forms via `@cuberoot/app-ui/account-forms`, driven by the same provider configuration.
- Email codes, SMS codes, and email passwords call the existing account API from the App and store the returned session securely. Third-party sign-in preserves the system browser, provider marker, registered callback, and state checks.

The API reuses `auth_web_session_tickets` with separate `web` and `mobile` purposes. Cross-runtime request, callback, session, and error validation lives in `@cuberoot/shared/auth/web-session`. The canonical session is stored through `@aparajita/capacitor-secure-storage` with iCloud synchronization disabled and `whenUnlockedThisDeviceOnly`; this maps to iOS Keychain and Android Keystore-backed encryption. Startup validates `/auth/me`, refreshes expiring tokens through `/auth/refresh`, retains the last valid session during a temporary offline failure, and clears it only after an explicit unauthorized response or sign-out.

Keep these boundaries:

- Profile, account security, identity linking, membership and account deletion continue through authenticated website subpages, with browser fallback for actions that require it.
- The Account tab must not use `auth=mobile`. A provider-less handoff deliberately sets `LoginForm` to `firstPartyOnly`; a provider-tagged handoff is allowed to expose the canonical SSO list only in the system Browser. The query remains a native PKCE ticket handoff detail, not the Account-tab URL.
- WCA requires a system browser because its authorization page refuses iframe embedding. The browser and website-subpage handoffs reuse the existing web/mobile one-time-ticket endpoints. Real Android/iOS accounts must verify first-party sign-in, browser provider callbacks, and secure-session restore.
- Source now synchronizes a restored native session into the Account iframe with a 90-second web-session ticket, propagates iframe logout/deletion back to secure storage, and propagates the App settings logout into the iframe. These are still separate storage contexts: deployment plus real-account E2E is required, a pre-existing iframe-only session is not adopted automatically, and logout performed directly in an external Browser cannot notify a sleeping App. Long-lived JWTs must never enter URLs or `postMessage`.
- The canonical Account tab intentionally exposes every provider the website exposes. Because this includes Google/WeChat-style primary-account login, iOS App Store release is blocked until the canonical website `LoginForm` and backend provide a verified equivalent login satisfying current Apple Guideline 4.8 (prefer Sign in with Apple), without building an iOS-only form or hiding providers to claim parity.
- Login does not imply cloud sync. Timer records, comments, and settings still remain local until the roadmap's merge, conflict, deletion, and multi-device sync design is implemented and tested.
- Browser callbacks use `me.cuberoot.app://auth/callback` for standard release, `me.cuberoot.app.debug://auth/callback` for Android debug and `me.cuberoot.app.huawei://auth/callback` for Huawei Android release. Keep the shared allowlist, Android manifest, iOS URL types, and Capacitor application IDs aligned.

### Google sign-in across installed clients

In [Google Auth Platform](https://console.cloud.google.com/auth/clients?project=project-f1300a56-30f8-42e7-8ca), select **My First Project** (project number `610247022671`, ID `project-f1300a56-30f8-42e7-8ca`). The [audience](https://console.cloud.google.com/auth/audience?project=project-f1300a56-30f8-42e7-8ca) was External and In production on 2026-12-22. The existing **Web 客户端 1** ID is `610247022671-3pqkeqkbkdq7dog6c9ubvfvploc94p9h.apps.googleusercontent.com`.

**Use the Web client ID for Android's `serverClientId` and token audience.** [InstalledSignIn](../../packages/app-ui/src/auth/InstalledSignIn.tsx) passes the provider's Web ID and a nonce to [Credential Manager](android/app/src/main/java/me/cuberoot/app/NativeAuthPlugin.java). The [verification relay](../../packages/client/app/api/google-verify/route.ts) verifies the ID token and returns a short-lived assertion for the [account API](../api/src/utils/google.ts). Check that `GET /v1/auth/providers` returns the expected `googleClientId` and `googleRelayUrl`. The API needs `GOOGLE_CLIENT_ID`, `GOOGLE_RELAY_URL` and `GOOGLE_RELAY_SECRET`. The relay must use the same effective Web ID and shared secret. Keep the secret server-side.

#### Android OAuth registrations

Each Android client identifies a package and signing certificate. These five entries were created and read back on 2026-12-22. The last column links to the full public client ID in Google Cloud.

| Client | Installed package | Certificate SHA-1 | Client ID |
| --- | --- | --- | --- |
| CubeRoot Android Debug | `me.cuberoot.app.debug` | `C5:8D:5B:D2:B7:DD:78:A5:96:8B:BC:57:DB:9B:EB:81:0C:47:AA:AB` | [610247022671-lil7i6kmh1ifspa280r38coavb7tkeg0.apps.googleusercontent.com](https://console.cloud.google.com/auth/clients/610247022671-lil7i6kmh1ifspa280r38coavb7tkeg0.apps.googleusercontent.com?project=project-f1300a56-30f8-42e7-8ca) |
| CubeRoot Android Play | `me.cuberoot.app` | `1C:92:76:71:2D:E8:95:9D:2A:2F:5F:D2:C6:74:08:46:4C:D2:60:77` | [610247022671-pf4ocu28s5456s8jqk32qngtpmid4pfv.apps.googleusercontent.com](https://console.cloud.google.com/auth/clients/610247022671-pf4ocu28s5456s8jqk32qngtpmid4pfv.apps.googleusercontent.com?project=project-f1300a56-30f8-42e7-8ca) |
| CubeRoot Android Play PQC | `me.cuberoot.app` | `05:03:8D:B6:26:BE:5A:5E:FB:2A:60:D8:5B:E2:44:B4:91:04:33:9E` | [610247022671-hjegut1mc2e6iqgr2t38n7c7l06gfb1m.apps.googleusercontent.com](https://console.cloud.google.com/auth/clients/610247022671-hjegut1mc2e6iqgr2t38n7c7l06gfb1m.apps.googleusercontent.com?project=project-f1300a56-30f8-42e7-8ca) |
| CubeRoot Android Direct | `me.cuberoot.app` | `0B:BD:24:B0:9C:B4:A3:6F:78:9D:00:6A:42:80:0C:14:7B:92:44:3F` | [610247022671-50pjvakdldp06t763k3od5h646lpi06o.apps.googleusercontent.com](https://console.cloud.google.com/auth/clients/610247022671-50pjvakdldp06t763k3od5h646lpi06o.apps.googleusercontent.com?project=project-f1300a56-30f8-42e7-8ca) |
| CubeRoot Android Huawei | `me.cuberoot.app.huawei` | `0B:BD:24:B0:9C:B4:A3:6F:78:9D:00:6A:42:80:0C:14:7B:92:44:3F` | [610247022671-2brlo15mdq9tq4fnbg9fb8rao7kqt7tf.apps.googleusercontent.com](https://console.cloud.google.com/auth/clients/610247022671-2brlo15mdq9tq4fnbg9fb8rao7kqt7tf.apps.googleusercontent.com?project=project-f1300a56-30f8-42e7-8ca) |

- **Play** uses hybrid signing. [Play Console signing keys](https://play.google.com/console/u/1/developers/6323828446405834634/app/4976362312165645983/keymanagement) lists the current traditional and post-quantum certificates separately. Both were registered. Whether Google sign-in uses the PQC entry remains unverified. The previous certificate showed 0% installs and was left unregistered. Recheck the actual signer when investigating older installs.
- **Direct and Huawei Android** use the upload certificate in the inspected APKs (Direct 1.0.11 and Huawei 1.0.14). The [Huawei release suffix](android/app/build.gradle) requires its own registration. Other stores can reuse Direct only when both package and certificate match.
- **Debug** matched the local 1.0.9-debug APK. A different machine or regenerated debug keystore can change the fingerprint.
- **iOS and iPadOS** use Google Sign-In through the [native auth bridge](src/native/native-auth.ts) when the iOS OAuth client and its reversed scheme are configured. The Web client remains the server audience. See the [platform configuration checklist](../../../docs/product/apps/installed-login.md) for the Xcode settings and browser fallback.
- **HarmonyOS NEXT, macOS and Windows** use the shared external flow for Google. A matching bundle name alone does not justify an Android registration. Verify each host's browser return and session restore.

#### Checks before distribution

1. Inspect the final APK with Android SDK Build Tools. Run `aapt dump badging app.apk` for the package and `apksigner verify --print-certs app.apk` for the signer SHA-1. For Play, check a Play-installed build. An upload certificate or a hash of the APK file cannot establish the Play signer.
2. Match the pair against the table and live project before adding a client. If another project owns it, record the exact error and investigate ownership. Preserve existing clients and consent settings.
3. Verify account selection, cancellation, sign-in, restart and sign-out on real devices for each channel. With Google Play services unavailable, verify the browser callback and an alternative login method. The shared UI falls back on `UNAVAILABLE` and stops on cancellation. Check the [callback allowlist](../../packages/shared/src/auth/web_session.ts) if the browser cannot return.
4. If the account picker succeeds but the session fails, check the deployed provider response, relay audience, nonce and assertion validation. Keep tokens and secrets out of logs. The console and APK checks above did not validate production environment values or real-device sign-in.

## iOS release with asc

Match the candidate and existing App Store Connect screenshots against the [device and language sets](../../../docs/compliance/app-store-screenshots/README.md) before submission.

Use [rorkai/App-Store-Connect-CLI](https://github.com/rorkai/App-Store-Connect-CLI) (`asc`) for CubeRoot iOS release work. Install it with `brew install asc` and check the installed command's `--help` before using release flags. Start with a read-only status check and reuse the existing CubeRoot app record, version draft, and uploaded build where applicable.
Authenticate with `asc auth login --name CubeRoot --key-id "$ASC_KEY_ID" --issuer-id "$ASC_ISSUER_ID" --private-key "$ASC_PRIVATE_KEY_PATH" --network`.
Use an App Store Connect API key, not the Sign in with Apple or APNs key. Store it outside the repository with mode `600`; asc uses the system Keychain by default. For an individual API key, use `--key-type individual` and omit `--issuer-id`.
Verify the profile with `asc --profile CubeRoot --read-only status --app me.cuberoot.app --platform IOS`. If a saved profile on another Mac is visible over SSH but cannot resolve its Keychain credentials, have the account holder verify it in that Mac's logged-in session or configure an authorized key on the release Mac.

**Mac mini and MacBook Pro.** Set up and verify the local `CubeRoot` profile on each Mac independently. Keep each Mac's App Store Connect API credential in its own system Keychain. When provisioning new team keys, prefer a separately named key per Mac with the App Manager role so either key can be revoked independently. An authorized individual account can use its own individual key with the necessary app access. Verify the read-only status from the actual terminal session that will run the release, including over SSH if used. Check the Apple Developer team in Xcode separately before archiving. Use one Mac per release operation, and recheck App Store Connect before switching machines so both Macs continue from the same build and draft.

The Mac mini's existing profile was verified from its logged-in desktop on 2026-11-20. Plain SSH could not resolve it. With the owner's authorization, a one-shot job in the logged-in user's `launchctl` GUI domain ran the read-only preflight using the existing Keychain entry. Remove the job and temporary files after it exits.

From `core/`:

```sh
pnpm --filter @cuberoot/mobile ios:release plan
pnpm --filter @cuberoot/mobile ios:release status --profile CubeRoot
pnpm --filter @cuberoot/mobile ios:release archive --build-number 2
# After reviewing the candidate, upload the exact directory printed by archive:
pnpm --filter @cuberoot/mobile ios:release upload --dir "$RELEASE_DIR" --profile CubeRoot
```

`2` is an example: check Apple for an unused build number first. The marketing version comes from this package and must match the iOS/watch project. Existing Apple version `1.0` is historical; the current package version must be reconciled with the intended App Store version before a real release.

`plan` is offline and is the default. `status` is read-only. `archive` reuses `cap:sync:ios`, the toolchain doctor, and the `App` scheme including its Watch target. It builds without certificate signing and prepares the archive with ad hoc signatures and the release entitlements, so archiving requires no local development private key. The export verifies the Apple signatures, production APNs entitlement, and Watch application identity. The command passes the build number to all targets, disables export-time renumbering, and saves the archive, IPA, source commit, dirty-file list, and IPA SHA-256 under `~/Library/Developer/CubeRootReleases/`. If export fails after preparation, run `pnpm --filter @cuberoot/mobile ios:release export --dir "$RELEASE_DIR" --profile CubeRoot` with the existing archive directory. A finished IPA or receipt is preserved.

iOS App Store export uses Apple cloud signing and the Apple Developer account already authorized in Xcode on the export Mac. On the Mac mini, export temporarily excludes the dedicated Mac App Store signing keychain. On MacBook Pro, the checkout setting `git config --local cuberoot.appleCloudExportIsolateKeychains true` temporarily limits the search list to the system keychain so Xcode can use cloud signing while preserving the distribution identities in the login keychain. The export restores the search list and records the verified `Cloud Managed Apple Distribution` certificate type. Any still-visible local distribution identity stops export before Xcode starts. If needed, `git config --local cuberoot.appleCloudExportHost mini` selects SSH export on the Mini instead. [Apple cloud-managed certificates](https://developer.apple.com/help/account/certificates/cloud-managed-certificates/)

The iOS upload and review commands ordinarily reuse the `CubeRoot` asc profile. On a release checkout configured with the local `cuberoot.appStoreKeyFile` and `cuberoot.appStoreIssuerId` Git settings, those commands authenticate with the existing API key file on that Mac. Use `node scripts/apple-asc.mjs --profile CubeRoot --read-only status --app me.cuberoot.app --platform IOS` to check that configuration from `core/`. Keep the key file outside the repository with mode `0600`.

`upload` verifies the recorded IPA hash, uploads it and waits for Apple processing; the successful response is saved as `upload.json`. If interrupted after upload starts, inspect Apple status before retrying: the upload may already have succeeded. This command does not assign test groups, answer export-compliance questions or submit App Review. API authentication, Xcode signing, successful upload, TestFlight device acceptance and public release remain separate checks; see the [roadmap](../../../docs/product/apps/mobile-app-roadmap.md).

For a build already in App Store Connect, use `asc builds list` and `asc versions list` to resolve the exact processed iOS build and existing draft. Reconcile the draft's version string with the build, then use `asc versions attach-build --version-id "$ASC_VERSION_ID" --build-id "$ASC_BUILD_ID"` followed by `asc validate --app me.cuberoot.app --version-id "$ASC_VERSION_ID"`. Check territories and review materials. From `core/`, run `node scripts/apple-review.mjs --platform IOS --version <version> --build-number <build> --profile CubeRoot` to preview. Add `--confirm` for the authorized submission. Read back the review submission in ASC. Follow the [store release policy](../../../docs/compliance/README.md#正式-app-审核通过后自动发布) for Apple and Android. The App Store Connect account holder handles any outstanding agreements and unsupported compliance forms in Apple's console.

## Android release build

For store submissions, select the [Google Play, domestic Android or Huawei Android screenshot set](../../../docs/compliance/app-store-screenshots/README.md) for the destination listing.

Official website publication uses `pnpm android:release` from `core/` (or `/admin/releases`), with `--platform both` for Android and Windows. This command only dispatches and watches the protected GitHub workflow; it needs GitHub CLI authentication, not a local Android SDK, keystore or macOS Keychain. CI builds unsigned artifacts without secrets, then a separate protected job signs and verifies the existing production certificate. See [distribution operations](../../../docs/product/apps/app-downloads.md) for Play options, environment secrets and recovery. The manual Gradle instructions below are for development/recovery, not the official publication path.

`package.json` is the single `versionName` source. Gradle derives `versionCode` as `major * 1,000,000 + minor * 1,000 + patch`; set `MOBILE_VERSION_CODE` only when Play requires a higher monotonic code without changing the public version.

Keep the real upload keystore and passwords outside the repository. From `core/apps/mobile/android/`, set all four variables together and require signing:

```powershell
$env:MOBILE_UPLOAD_KEYSTORE_FILE = 'C:\secure\cuberoot-upload.jks'
$env:MOBILE_UPLOAD_STORE_PASSWORD = '<from password manager>'
$env:MOBILE_UPLOAD_KEY_ALIAS = 'cuberoot-upload'
$env:MOBILE_UPLOAD_KEY_PASSWORD = '<from password manager>'
$env:MOBILE_REQUIRE_RELEASE_SIGNING = 'true'
./gradlew.bat clean assembleRelease bundleRelease --no-daemon
```

The Play upload artifact is `app/build/outputs/bundle/release/app-release.aab`. CI uses a disposable key to prove that release signing works; it is not the production upload key. Enroll the real key in Play App Signing, back it up through the password-management process, and verify internal-track upgrade/rollback before production.

## Permanent identifiers

- App name: `CubeRoot`
- Play and direct Android application ID: `me.cuberoot.app`
- Huawei Android release application ID: `me.cuberoot.app.huawei`
- Debug Android application ID: `me.cuberoot.app.debug`
- Web output: `dist/`

The debug suffix lets development builds coexist with the signed release app. Do not change the release application ID after the first Play Store release.

## Windows Android prerequisites

Install Android Studio 2025.2.1 or newer, JDK 21 and an Android SDK platform. Capacitor 8 compiles Android sources at Java 21; if the command-line default is not JDK 21, point `JAVA_HOME` at JDK 21 for Gradle rather than changing the project source level. The Capacitor 8 project uses Android API 26 as its minimum runtime and currently targets API 36. External website/privacy links use the official Capacitor Browser plugin. Camera and microphone access is requested when the user invokes media features such as Stackmat audio input or tool-page recording. The Tools iframe delegates these capabilities to the canonical website; the Account iframe does not. Smart-cube connection requests Android 12+ Nearby devices (`BLUETOOTH_SCAN` / `BLUETOOTH_CONNECT`) only after the user taps Connect; scanning is declared `neverForLocation`. Android 11 and older retain the platform-required Bluetooth/location compatibility permissions capped at API 30.

## Apple Watch companion timer

The existing Xcode project includes a native SwiftUI `CubeRootWatch` target. It reuses this iOS host and the shared App generator/repository through a durable WatchConnectivity adapter; the React product is not copied or reimplemented for watchOS. From `core/`, use `pnpm --filter @cuberoot/mobile watch:build` for its unsigned simulator build. `ios:build` embeds the watch product in the iOS app. Both targets require the same local signing team for device installation.

Scope, offline operation, import receipts, interrupted attempts, and acceptance boundaries are documented in [apple-watch-timer.md](../../../docs/product/apps/apple-watch-timer.md). Current proof levels are recorded only in [mobile-app-roadmap.md](../../../docs/product/apps/mobile-app-roadmap.md).
