# CLAUDE.md — rAiads mobile app (viewers)

> **Product owner's rule (to cut token usage): ALWAYS read this file first and work from it; open source files only for
> the exact lines to change. After EVERY change, update this file in the same turn.** The servers and website have
> their own: `C:\Users\DELL.CC\Desktop\rAiad\rAiads\CLAUDE.md`; a server change the app uses goes in both.

Expo's own
notes for agents are in `AGENTS.md` (Expo changes every SDK: check the versioned docs before using an Expo API).

## What it is

The rAiads app for **viewers** (people who watch short ads and earn points). The servers live in
`C:\Users\DELL.CC\Desktop\rAiad\rAiads` (see its CLAUDE.md): `authServer/` (viewer accounts, port 3100) and `server/`
(main API, port 3000). **Golden rule (same as the website): all logic, IDs, calculations and security are on the
servers.** The app only shows what they answer, sends what the viewer typed, and shows the server's messages.

**Screens (product owner, Nov 2026):** Sign in and Sign up, then five tabs: **Home, Watch, Earnings, Identity, Account**
(the same viewer portal as the website). Don't add other pages unless asked.

## Stack

- Expo SDK 58, React Native 0.88, React 19.3, TypeScript (strict), Expo Router (routes in `src/app/`).
- Tailwind through **NativeWind 4.2.7** (Tailwind CSS 3.4): `tailwind.config.js` (every colour is a CSS variable,
  `rgb(var(--name) / <alpha-value>)`, see Colours below; `darkMode: 'class'`), `babel.config.js`
  (`jsxImportSource: 'nativewind'` + `nativewind/babel`), `metro.config.js` (`withNativeWind`, input `./src/global.css`),
  `nativewind-env.d.ts` (types + `declare module "*.css"`). `src/global.css` is imported once in `src/app/_layout.tsx`.
- **React Query** (`@tanstack/react-query`) for all server data. **Redux Toolkit** (`src/store/`) only for the session
  (`auth` slice: `restoring` | `signedOut` | `signedIn`, and the viewer).
  Freshness (`src/lib/refresh.ts`): `setupAppFocus()` (root layout) makes returning to the app a React Query focus;
  `useRefreshOnFocus(refetch)` reloads a tab when it's opened again (Home, Watch); the ad list also refreshes every 30 s
  while the app is open (`useWatchAds` refetchInterval). Pull down still refreshes any screen.
- `expo-secure-store` (tokens, device id), `expo-crypto` (device id, Idempotency-Keys), `@expo/vector-icons` (Ionicons),
  `expo-video` (the ad player; `useVideoPlayer`, `VideoView`, `useEventListener` from `expo`).
- Attention check: `react-native-vision-camera` 5 (+ `react-native-nitro-modules`, `react-native-nitro-image`,
  `react-native-vision-camera-worklets`) and `react-native-vision-camera-face-detector` 2 (Google ML Kit, on the
  phone). **Native code: needs a development build, not Expo Go** (`npx eas-cli@latest build --profile development
  --platform android`, once; JS changes still reload live). VisionCamera 5 has no config plugin: the camera permission
  is in `app.json` (`ios.infoPlist.NSCameraUsageDescription`, `android.permissions` CAMERA).

## Layout

```
src/app/_layout.tsx        providers (Redux, React Query, safe area) + the sign-in gate (Stack.Protected)
src/app/(auth)/index.tsx   Sign in (PasswordField with show/hide). "Create an account" is a real Button (router.push),
                           shown ONLY when GET /api/auth/sign-up-check says can_sign_up (useSignUpCheck); otherwise its
                           message (a phone with a verified account can't sign up again: only new people)
src/app/(auth)/sign-up.tsx Sign up (redesigned 2026-11-30): back button + logo, "one person, one account" banner, step
                           cards (1 About you: username, email, mobile; 2 Password with show/hide; 3 advertiser code,
                           opened by "I have an advertiser code"), Create account, Sign in. Any refusal scrolls to the top
                           and shows a summary (field errors used to sit below the fold, so it looked like nothing
                           happened). Not allowed on this phone (check or 403 SIGN_UP_NOT_ALLOWED) -> "You already have
                           an account" card + Go to sign in
src/app/(app)/_layout.tsx  the five tabs (expo-router Tabs, Ionicons); while viewer.phone_verified is false it shows
                           components/AddPhoneGate.tsx instead (number + SMS code -> POST /api/account/phone, then
                           signedIn(viewer) opens the tabs; Sign out button). Server also blocks watching (reason phone)
src/app/(app)/index.tsx    Home (GET /api/watch/summary): blocked notice, verify-identity card, tiles, next ad, last views
                           (since 2026-11-30 the summary also has `activity`: views + points per day, last 30 days, and the
                           change vs the 30 days before), shown by components/ActivityChart.tsx between Next for you and Your last views:
                           two totals (videos / points, tap to switch) and 30 columns drawn with plain Views, tap a
                           column for that day. No chart library. `activity` is optional in the type (older servers)
src/app/(app)/(tabs)/index.tsx  WATCH = FIRST TAB (2026-12-03): TikTok-style feed, see "Ad feed" below. Old Home is
                           (tabs)/home.tsx; (tabs)/watch.tsx removed; (app)/watch.tsx only redirects old /watch links to /
src/app/(app)/earnings.tsx Earnings: balance, cash-out (GET/POST /api/cashouts[/mine]), last month's views
                           (cash-outs are sent by Whish Money to the verified mobile number; the /mine note says so)
src/app/(app)/identity.tsx Identity: status; method upload -> IdentityUploadForm, method didit -> Didit check
src/components/IdentityUploadForm.tsx  photo upload (Didit off, Nov 2026): type (national ID / passport from
                           /me document_types), name, birth date, nationality, number, front (+ back for an ID) by
                           camera or gallery (expo-image-picker, quality 0.7) -> multipart POST /api/verifications/me
                           (authApi.upload). A person approves it. 409 errors.document_number = ID used by another account.
                           Since 2026-12-03 also a REQUIRED selfie (PhotoField `selfie`: front camera only, no gallery,
                           portrait preview; field `selfie`, errors.selfie)
src/app/(app)/account.tsx  Account details and Sign out
src/components/viewerBits.tsx  PaymentBadge, ViewRow, IDENTITY status labels
src/components/VideoThumb.tsx   the video's own picture (ad.thumbnail_src from the server, expo-image); play icon if none
src/features/watchSession.ts  useWatchSession(ad, onEarned): camera permission, start, play only while watching, complete
                           (+ one retry on seconds_left). The old AdPlayer logic; AdPlayer.tsx / .web.tsx were removed
src/components/FeedAd.tsx   one full-screen feed page (VideoView contain, progress, dark cover, camera corner, earned /
                           failed cards); FeedAd.web.tsx = poster stand-in; FeedAdParts.tsx = FeedPoster + FeedHeader
src/components/ui.tsx      shared pieces: Screen (scrollRef), Title, Card, StatTile, Button, Field (right slot), PasswordField,
                           Notice, Badge, Loading, Empty
src/features/auth.ts       restoreSession, useSignIn, useSignUp, useSignOut
src/features/viewer.ts     useSummary, useWatchAds, useHistory, useCashouts, useRequestCashout, useStartView,
                           useCompleteView, newIdempotencyKey
src/features/identity.ts   useIdentity (one call: /me carries provider_note, document_types, max_file_mb), useIdentityCheck
                           (Didit in an in-app browser), useUploadIdentity (photos, FormData)
src/features/attention.ts  useAttention / isWatching: is the viewer looking at the screen (dark + pause within 1 s)
src/lib/api.ts             the HTTP client: authApi (authServer), mainApi (main server, Bearer), errors, refresh
src/lib/tokens.ts          access / refresh tokens (secure storage + memory)
src/lib/device.ts          X-Device-Id = SHA-256 of ANDROID_ID / iOS identifierForVendor (expo-application, 2026-11-30:
                           survives reinstalls; random per-install id only as fallback) and X-Device-Platform
src/components/PhoneCodeField.tsx  "Send code" (POST /api/auth/phone/send-code) + 6-digit SMS code field, on sign-up
                           (phone_code is required by the authServer; test mode: code in the authServer console)
src/lib/config.ts          EXPO_PUBLIC_AUTH_API_URL, EXPO_PUBLIC_MAIN_API_URL (.env; see .env.example). Since 2026-12-03
                           .env = production https://raiads-auth.raione.net + https://raiads-api.raione.net (LAN lines
                           kept commented for local tests). EXPO_PUBLIC_* are baked in at build/bundle time
src/lib/format.ts          formatPoints, formatUsd, formatDateTime, formatSeconds (display only)
src/types/api.ts           the servers' answers (mirrors rAiads server/authServer routes)
```

## How signing in works

- The app calls the **authServer** directly: `POST /api/auth/register` `{ email, username, phone_number,
  password, confirm_password, join_code? }` (**one mobile number = one account**, product owner's rule Nov 2026: with
  the country code, e.g. +961 3 123 456; the server cleans it to E.164 and answers 409 `errors.phone_number` when it's
  taken; no SMS code yet). `Viewer.phone_number` is shown on Account (null for accounts made before the rule), `POST /api/auth/login` `{ identifier, password }` -> `{ viewer, access_token,
  refresh_token, ... }`, `POST /api/auth/refresh` `{ refresh_token }`, `POST /api/auth/logout`, `GET /api/auth/me`.
- Tokens go to **secure storage** (Keychain / Keystore), never plain storage. On web (dev only) they stay in memory.
- Main-server calls send `Authorization: Bearer <access_token>`. On a 401 the client refreshes once (shared by every
  waiting request) and retries; if that fails it clears the tokens and the gate shows Sign in.
- Every request sends `X-Device-Id` and `X-Device-Platform` (the authServer's risk rules and the main server's
  shared-device check use them). Field errors come back as `{ errors: { field: text } }` and show under each field.

## "Linking did not produce an initial navigation state" (2026-12-03)
Seen on the phone right after the route files changed (feed added, Home renamed). The Android bundle builds fine
(`npx expo export --platform android`); it came from a stale Metro (started with CI=1, so no file watching, and the old
IP before .env changed). Fix: stop every Metro, `npx expo start --clear`, then close the app fully and reopen it.

## Ad feed (2026-12-03, product owner: "first page like TikTok")

The first tab (`(tabs)/index.tsx`, title Watch, black tab bar) is a vertical FlatList of full-screen pages from
`GET /api/watch/ads` (pagingEnabled, snapToInterval = page height, getItemLayout, windowSize 3, onEndReached loads the
next page; the list keeps first-seen order and only appends, so it never jumps). Only the page on screen AND while the
tab / app is focused (`useFocusEffect` + `AppState`) is a `<FeedAd>`; the others are posters, so one video and one camera
run at a time. **Same rules as before** (server clock, camera attention check, no seeking). **New: the viewer may swipe
away at any time** -> the FeedAd unmounts, no reward, and the ad starts from the beginning next time (a new
`/start` replaces the open session on the server; half or a quarter watched = nothing). Earned pages stay with
"You earned +N". "Try again" on a failed page remounts it (`tries` key). Blocked / empty / error states are centred
pages. Home's "Watch" buttons go to `/`.

## Watching an ad (Nov 2026; now inside FeedAd via features/watchSession.ts)

`AdPlayer`: `POST /api/watch/ads/:id/start` (the server starts its clock and fixes the reward; 403 when blocked:
identity, VPN, daily limit) -> plays `MAIN_API_URL + ad.video_src` with `nativeControls={false}` (no skipping, no
loop) -> on `playToEnd` `POST /api/watch/sessions/:id/complete` with one `Idempotency-Key` per view. A 409 with
`seconds_left` (the video ended just before the server's clock) waits that long and retries once. Shows
"+N pts" (`paid_now` false = held for a check) or the server's message. Ads are disabled on the list while the server
sends a `blocked_message`. **No way out while it runs** (product owner's rule): no close button, and Android's Back is ignored
until the result shows; then "Back to ads" closes it. **Look (Nov 2026):** always the dark brand (`DarkTheme` in ThemeProvider forces the dark tokens): header with the VIDEO's own picture (product owner's rule: not the rAiads logo), title, company and length, and a points chip (red when 2x); the video framed 16:9 (no watermark), a progress bar + "Ns left" + Watching/Paused dot (`timeUpdate` events, display only), a branded "Getting your ad ready" card, a result card (+N pts, balance from the server, red Back to ads), an error card; the camera preview sits bottom-right above the dark cover. `ApiError.data` keeps the whole error answer. **Uploaded ads are WebM: Android plays them,
iOS can't** (AVPlayer has no WebM); iPhones need MP4 uploads later.

## Attention check (Nov 2026, product owner's rule)

While an ad plays, the front camera checks the viewer is watching; **nothing is recorded or sent** (ML Kit on the
phone). The player asks for the camera first; refused or no front camera = the ad can't be watched ("Allow the camera
in Settings" button). The video loads paused and plays only while watching. **Rule (2026-11-25, product owner: pause
within ~1 s of turning away, no flicker): `src/features/attentionRule.ts`** (pure, self-check: `node --experimental-strip-types
src/features/attentionRule.check.mts`). A frame is bad when there is no face, the head is turned > 25° or tilted > 30°, or
both eyes are closed (< 0.2). Away (dark + pause) when >= 80% of the frames of the last 1 s are bad (needs >= 3
frames), or no face result for 1.5 s; back after 0.3 s of good frames only. Leaving the app pauses at once. Frames use
the DEFAULT size: `outputResolution="full"` was tried and made detection ~1-2 fps, so it paused every 1-2 s while
watching; don't bring it back. The camera is `src/components/FaceCamera.tsx` (VisionCamera +
`createFaceDetectorOutput` built ONCE, callbacks via refs). NEVER use the library's `<Camera>` wrapper: it rebuilds the
detector on every re-render (useMemo on a fresh options object), and the player re-renders 4x/s, which stalled
detection and blacked out the ad every ~2 s. A small camera preview in the corner has a green (watching) or orange border; in
development builds (`__DEV__`) a readout beside it shows detection fps, head turn, tilt and eye-open values
(`useAttention().debug`). The server isn't told yet: next is an attention report checked by the server (random
checkpoints, too much time away = no reward), so a changed app can't skip it.

## Identity check (Nov 2026, product owner's rules)

- **National ID or passport + a live selfie, checked by Didit** (automatic; free in sandbox, paid per check when live).
  The app calls the **authServer** with its Bearer token: `GET /api/verifications/me` (`{ verification, can_submit,
  method, check }`), `POST /api/verifications/me/check { return_to: "app" }` -> `{ url, session_id }`, opens it with
  `WebBrowser.openAuthSessionAsync(url, "raiads://verification")`, then `POST /api/verifications/me/check/return
  { session_id }` so the server reads the result from Didit at once (it also checks every 5 minutes). The authServer's
  `DIDIT_APP_CALLBACK_URL` defaults to `raiads://verification` (scheme `raiads` in app.json).
- **Manual approval** (Nov 2026): passing Didit leaves the viewer "Being reviewed" (pending) until their advertiser or a
  super admin approves; the Identity screen already says so (pull to refresh).
- **One ID = one account** (enforced by the authServer, `services/identityUniqueness.ts`): an ID (same document number,
  same country) or a face already used by another approved or waiting account is **rejected** with a message, and both
  accounts get the risk flag `duplicate_identity`.
- With `method: "upload"` (Didit off) the app only says to verify on the website.

## Colours and theme (Nov 2026, product owner's rule: same as the rAiads website)

- `src/theme/colors.ts` holds the website's tokens (rAiads/app/src/styles/theme.css), **light and dark**: bg, surface(-muted),
  border(-strong), text(-muted), primary(-hover/-fg/-soft), accent (the signature red, for THE main action of a screen),
  success / warning / danger (+ -soft), and brand colours (brand-ink, brand-panel = the website's dark side menu with
  brand-panel-fg / -muted, brand-blue for the logo's "Ai"). **Never use raw colours**: Tailwind classes (`bg-surface`,
  `text-text-muted`...) or `useTheme().colors[...]` for icons and native props. The ad player is always dark
  (`PALETTES.dark`).
- `src/theme/ThemeProvider.tsx` sets the CSS variables with NativeWind `vars()` on a root View and gives `useTheme()`
  ({ scheme, colors }). The choice (Account > Appearance: Phone / Light / Dark) lives in Redux (`store/uiSlice.ts`) and
  secure storage (`raiads.theme`). `app.json` `userInterfaceStyle: "automatic"` so "Phone" follows the phone (a native
  setting: needs a new development build; Light and Dark work without one).
- Shared UI (`components/ui.tsx`): Logo, Screen, Title, Card, IconChip, StatTile, Button (primary / accent / secondary /
  ghost), Field (icon, focus border), Notice, Badge, Loading, Empty, Segmented.
- Web preview: `components/FeedAd.web.tsx` stands in for the player (the camera packages only exist on phones).

## Double points (Nov 2026)

On a double-points day the server answers an ad's `reward_amount` already doubled, with `base_reward` and `multiplier`
(2). The Watch list and Home show a red "2x TODAY" mark and the player says "2x points today". Nothing to compute in the app.

## Paging (Nov 2026, product owner's rule: page every big list)

Long lists use `useInfiniteQuery` (`src/features/viewer.ts`, 20 a page): Watch ads, Earnings views and cash-outs. The hook
gives the first page's fields plus every loaded item; `<LoadMore>` (components/ui.tsx) at the end fetches the next page.

## Amounts

Points, whole numbers, **1 point = $0.10** (rAiads rule). Show them with `formatPoints`; dollars only with `formatUsd`.

## Commands

```bash
npm install
npx expo start            # dev server (press a / i, or scan with a development build)
npx expo start --web      # quick look in a browser (API calls are blocked by CORS there: servers allow only 5173)
npx tsc --noEmit          # typecheck
npx expo lint             # lint
npx expo install <pkg>    # always, instead of npm install: picks SDK-compatible versions
```

On a real phone, `localhost` is the phone: set `.env` to the computer's LAN address or a tunnel. Native modules
(secure store...) need a development build if Expo Go doesn't bundle them.

## Status / next

- Done (Nov 2026): project setup, Sign in, Sign up, View ads list, playing an ad and earning its points, session
  restore and token refresh, attention check (dark + pause when not watching), the five tabs (Home, Watch, Earnings
  with cash-out, Identity with Didit, Account).
- Testing on a phone (Nov 2026): the PC on the phone's hotspot; `.env` points at the PC's Wi-Fi address (`ipconfig`,
  it changes per network); both rAiads servers and Expo must be running.
- Git: GitHub `charbelAraiji123/rAiadMobile`, default branch `master`.

## Publishing review (2026-11-30): UI pass + security checks before the stores

**UI** (screenshots of every screen at 390 px, dark and light, via Expo web): StatTile labels wrap beside the icon
(were running under it, "HELD FOR REVIEW"); ActivityChart dates never sit side by side; Account has
**Delete my account** (password, then a yes/no dialog) and a **Privacy policy** row when
`EXPO_PUBLIC_PRIVACY_POLICY_URL` is set (hidden until then). Button variant `danger` added.

**Security / release:**
- **Package name is `com.raiads.app`** (app.json android.package + ios.bundleIdentifier, android/app/build.gradle
  applicationId; the Kotlin namespace stays). Was com.charbelaraiji.rAiad_Mobile: the phone needs the old app
  uninstalled once. PERMANENT once on Google Play.
- HTTPS only in release: `CONFIG_PROBLEM` (lib/config.ts) blocks sign-in with a clear message when a release build has
  an http:// server address (Android blocks cleartext in release anyway). Production .env must be https.
- A bad connection never signs the viewer out: `refreshTokens()` returns ok | rejected | offline; only `rejected`
  (the authServer said no) clears the tokens. Starting offline with a saved login shows "Can't reach rAiads / Try
  again" (auth status `offline`) instead of the sign-in form.
- Permissions: RECORD_AUDIO, WRITE_EXTERNAL_STORAGE removed (app.json `blockedPermissions` + tools:node="remove" in
  android/app/src/main), SYSTEM_ALERT_WINDOW removed from release builds (android/app/src/release manifest; debug keeps
  it for the dev menu). `allowBackup` false (app.json + manifest): nothing of the app goes into Google backups.
- Release signing: the upload key from %USERPROFILE%\.gradle\gradle.properties
  (RAIADS_UPLOAD_STORE_FILE / _STORE_PASSWORD / _KEY_ALIAS / _KEY_PASSWORD); without them release falls back to the
  debug key with a warning (Play refuses it). EAS cloud builds sign with EAS's key.
  **2026-12-03:** the hand edit of build.gradle was wiped by `prebuild --clean`, so it now lives in the config plugin
  `plugins/withReleaseSigning.js` (listed in app.json plugins; idempotent, throws if the template changes). The upload
  keystore was created the same day: `%USERPROFILE%\.raiads-keys\raiads-upload.jks` (PKCS12, RSA 2048, alias
  `raiads-upload`, 10000 days, CN=rAiads O=Absolute Solutions SAL C=LB), passwords only in gradle.properties.
  Upload cert SHA-1 `17:6D:2F:85:AA:C1:B7:B0:21:51:2A:A0:69:55:6D:EC:7C:89:5B:94`. **Back up the .jks + those 4 lines
  off this PC**; Play App Signing holds the real app key, so a lost upload key can be reset through Play support.
  `app.json android.versionCode` (1 now) must go up for EVERY Play upload (local builds read it; EAS uses its remote one).
  Release AAB: `cd android; .\gradlew bundleRelease` -> `android/app/build/outputs/bundle/release/app-release.aab`.
  **First release AAB built 2026-12-03** (versionCode 1, 1.0.0, 109 MB for all 4 ABIs; Play serves each phone only
  its own split). Signed with the upload key (checked: `keytool -printcert -jarfile <aab>` -> O=Absolute Solutions SAL,
  SHA-1 17:6D:2F...). The first release build took ~1 h (native C++ for every ABI); later ones reuse the cache.
- NOTE: `/android` is git-ignored, so EAS cloud builds regenerate it from app.json: every native setting must live in
  app.json too (done for the above). Local builds use the android/ folder as edited.
- Account deletion (Google Play rule): POST authServer /api/account/delete-request { password } (website: main server
  /api/account/delete-request). Locks the account at once like a suspension (reason "The viewer asked to delete their
  account.", every session revoked, `deletion_requested_at`), the super admin deletes it from Viewers (tab "Deletion
  requested", dashboard notice); Reactivate cancels. Play Console "delete account" web link: the website /account page.
- Checked and fine: tokens in SecureStore (Keychain/Keystore, excluded from backups), refresh rotation with reuse
  detection (authServer), 15-minute access tokens, no console logging in release (__DEV__ only), hashed device id,
  sign-out revokes the refresh token on the server, React Query cache cleared on sign-out, deep link raiads:// only
  returns from Didit (result read server-side), password checks on /api/account are rate limited like login.
- **Privacy policy (2026-12-03):** static page on the website, `rAiads/app/public/privacy.html`, served at
  **https://raiads.raione.net/privacy** (vercel.json rewrite before the SPA catch-all); controller Absolute Solutions
  SAL, contact support@raione.net. `.env` EXPO_PUBLIC_PRIVACY_POLICY_URL is set to it (Account shows the row). If the
  app starts collecting something new, update that page too (and Play's Data safety form).
- **App icon (2026-12-03):** from the product owner's logo files in `rAiads/assets/rAIads/` (`rAIads_icon.svg` = the
  green "Ai" mark + megaphone on black; full wordmark `rAIads_Logo*.svg/png` with "SMART | ADVERTISING"). Generated by
  `scripts/make-icons.js`: `icon.png` (iOS + legacy Android), `android-icon-foreground/background/monochrome.png`
  (adaptive, mark at 60% inside the safe circle, black), `splash-icon.png` (splash on #000000, imageWidth 200),
  `notification-icon.png` (white only; expo-notifications `icon`, colour `#19E38F`), `favicon.png`, and
  `assets/store/play-store-icon-512.png` for the Play listing. ios.icon no longer points at Expo's `assets/expo.icon`.
  NOTE: the in-app `Logo` (components/ui.tsx) and colour tokens still use the website's blue brand; not changed.
- Still to do at publishing time: HTTPS servers (done 2026-12-03); the privacy policy page (done 2026-12-03);
  Play Integrity (authServer is ready: PLAY_INTEGRITY_PACKAGE=com.raiads.app + GOOGLE_SERVICE_ACCOUNT_B64; the app must
  then send X-Device-Integrity, needs a native module and the Play listing); optional: block screenshots on the
  Identity screen (expo-screen-capture, native rebuild).

## Freshness (2026-12-01)
Home (`useSummary`) and the cash-outs list refetch every 30 s while the app is open (React Query pauses it in the
background); the Watch list already did. Both servers now answer `/api/*` with `Cache-Control: no-store`, so the phone
never shows a cached answer. A new video only shows if it has paid views left and the viewer hasn't watched the same
file before (server rules).

## Notifications and transactions (2026-12-01)
- **Routes restructured:** the tabs moved to `src/app/(app)/(tabs)/` (index, watch, earnings, identity, account +
  their `_layout.tsx` = the Tabs). `src/app/(app)/_layout.tsx` is now a **Stack**: the phone-number gate, then `(tabs)`,
  `notifications` and `transactions` (open on top with `BackHeader`, back button / swipe back), and `InboxBanner` over
  everything. URLs didn't change. (Hidden tab screens with `href: null` could not be opened with router.push.)
- **Notifications:** `features/inbox.ts` `useInbox` (GET /api/inbox, every 30 s), `useMarkInboxSeen` (POST
  /api/inbox/seen when the screen opens); `components/InboxBits.tsx` (`lookOf` icon / colour per kind, `NoticeIcon`,
  `InboxBell` on Home with the unread count); `components/InboxBanner.tsx`: the pop-up at the top for the newest unread
  one not shown yet (remembered in secure storage `raiads.inbox_banner_at`), tap = open its link, 7 s. Kinds:
  announcement, cashout_approved / _rejected, identity_approved / _rejected / _reupload / _resubmit, rewards_paid /
  _rejected. No push notifications (app closed) yet: needs expo-notifications, Firebase and a rebuild.
- **Transactions** (`(app)/transactions.tsx`, GET /api/transactions): balance, earned, cashed out, then every movement
  (reward from <advertiser> + video, held rewards paid, cash-out with $ and status, rejected cash-out points back).
  Opened from Earnings ("Transactions" top right) and Account ("My transactions", also "Notifications").
- Code style: single quotes, long lines (prettier `--single-quote --print-width 160` if you format a file; there's no
  prettier config, plain prettier turns everything to double quotes).

## Push notifications (2026-12-01)
- `expo-notifications` (~58.1) installed, plugin in app.json (`["expo-notifications", { "color": "#208AEF" }]`).
  **NATIVE: needs a new build.** `src/lib/push.ts` loads it only when `requireOptionalNativeModule('ExpoPushTokenManager')`
  (from 'expo') exists, so older builds keep working without push (no crash like ExponentImagePicker).
- `registerForPush()` (in `(app)/_layout.tsx` after sign-in): Android channel "default", permission, Expo push token
  (EAS projectId from app.json), POST /api/push-tokens. `unregisterPush()` in `useSignOut` (before logout).
  `listenForPushTaps()`: a tap (also a cold start) opens `data.link` or /notifications; a push received while open
  refreshes the inbox. In the app the system banner is off (`shouldShowBanner: false`): `InboxBanner` shows it.
- **Android delivery needs Firebase (one-time, the product owner):** create a Firebase project, add an Android app with
  package `com.raiads.app`, download `google-services.json` to the project root and add `"googleServicesFile":
  "./google-services.json"` under `expo.android` in app.json; then upload the FCM V1 service-account key to Expo
  (`eas credentials` -> Android -> Google Service Account Key for FCM V1, or expo.dev -> project -> Credentials).
  Without it `getExpoPushTokenAsync` fails on Android and push stays off quietly. iOS: APNs key via `eas credentials`.
  Push doesn't work in Expo Go on Android: use the dev / release build.
- `mainApi.delete` added to src/lib/api.ts.
- **DONE 2026-12-03:** Firebase project `raiads`; `google-services.json` (package com.raiads.app) in the project root and
  `expo.android.googleServicesFile` in app.json; FCM V1 key (firebase-adminsdk-fbsvc@raiads) uploaded with
  `npx eas-cli credentials -p android` (the expo.dev web wizard insists on a keystore first; the CLI doesn't). No keystore
  on Expo (builds are local). `npx expo prebuild --platform android --clean` regenerated android/ with the
  google-services plugin; package.json scripts android/ios became `expo run:*`. Next: rebuild + test push.

## Forgot password (2026-12-02)
`src/app/(auth)/forgot-password.tsx`, opened by "Forgot password?" under the password on sign in: email / username /
mobile number -> `POST /api/auth/password/forgot` (authServer; always the same answer), then the SMS code + new
password -> `POST /api/auth/password/reset` (signs out every device). In test mode the code is in the authServer
console. Also: videos from the advertiser whose code the viewer joined with now come first in Watch / Next (server).
