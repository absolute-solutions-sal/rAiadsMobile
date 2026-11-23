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
src/app/(auth)/index.tsx   Sign in            src/app/(auth)/sign-up.tsx   Sign up
src/app/(app)/_layout.tsx  the five tabs (expo-router Tabs, Ionicons)
src/app/(app)/index.tsx    Home (GET /api/watch/summary): blocked notice, verify-identity card, tiles, next ad, last views
src/app/(app)/watch.tsx    Watch ads (GET /api/watch/ads), pull to refresh; tap an ad to play it
src/app/(app)/earnings.tsx Earnings: balance, cash-out (GET/POST /api/cashouts[/mine]), last month's views
src/app/(app)/identity.tsx Identity: status, Didit check (ID or passport + live selfie)
src/app/(app)/account.tsx  Account details and Sign out
src/components/viewerBits.tsx  PaymentBadge, ViewRow, IDENTITY status labels
src/components/VideoThumb.tsx   the video's own picture (ad.thumbnail_src from the server, expo-image); play icon if none
src/components/AdPlayer.tsx  full-screen player (a Modal on the ads screen, not a new page): start -> play -> complete
src/components/ui.tsx      shared pieces: Screen, Title, Card, StatTile, Button, Field, Notice, Badge, Loading, Empty
src/features/auth.ts       restoreSession, useSignIn, useSignUp, useSignOut
src/features/viewer.ts     useSummary, useWatchAds, useHistory, useCashouts, useRequestCashout, useStartView,
                           useCompleteView, newIdempotencyKey
src/features/identity.ts   useIdentity, useIdentityOptions, useIdentityCheck (Didit in an in-app browser)
src/features/attention.ts  useAttention / isWatching: is the viewer looking at the screen (dark + pause within 1 s)
src/lib/api.ts             the HTTP client: authApi (authServer), mainApi (main server, Bearer), errors, refresh
src/lib/tokens.ts          access / refresh tokens (secure storage + memory)
src/lib/device.ts          X-Device-Id (random, kept in secure storage) and X-Device-Platform headers
src/lib/config.ts          EXPO_PUBLIC_AUTH_API_URL, EXPO_PUBLIC_MAIN_API_URL (.env; see .env.example)
src/lib/format.ts          formatPoints, formatUsd, formatDateTime, formatSeconds (display only)
src/types/api.ts           the servers' answers (mirrors rAiads server/authServer routes)
```

## How signing in works

- The app calls the **authServer** directly: `POST /api/auth/register` `{ email, username, password,
  confirm_password, join_code? }`, `POST /api/auth/login` `{ identifier, password }` -> `{ viewer, access_token,
  refresh_token, ... }`, `POST /api/auth/refresh` `{ refresh_token }`, `POST /api/auth/logout`, `GET /api/auth/me`.
- Tokens go to **secure storage** (Keychain / Keystore), never plain storage. On web (dev only) they stay in memory.
- Main-server calls send `Authorization: Bearer <access_token>`. On a 401 the client refreshes once (shared by every
  waiting request) and retries; if that fails it clears the tokens and the gate shows Sign in.
- Every request sends `X-Device-Id` and `X-Device-Platform` (the authServer's risk rules and the main server's
  shared-device check use them). Field errors come back as `{ errors: { field: text } }` and show under each field.

## Watching an ad (Nov 2026)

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
in Settings" button). The video loads paused and plays only while watching. "Watching" (`isWatching`): the biggest
face, at least one eye open (ML Kit probability >= 0.3), head turned at most 30° (yaw) and tilted at most 25° (pitch).
**Not watching for 600 ms -> the screen goes dark (black cover with "Look at the screen to continue") and the video
pauses; watching again for 200 ms -> it resumes.** Both within 1 s (100 ms tick + detection). No face results at all
(camera stopped) or the app in the background also counts as away. A small camera preview in the corner has a green
(watching) or orange border. The server isn't told yet: next is an attention report checked by the server (random
checkpoints, too much time away = no reward), so a changed app can't skip it.

## Identity check (Nov 2026, product owner's rules)

- **National ID or passport + a live selfie, checked by Didit** (automatic; free in sandbox, paid per check when live).
  The app calls the **authServer** with its Bearer token: `GET /api/verifications/me` (`{ verification, can_submit,
  method, check }`), `POST /api/verifications/me/check { return_to: "app" }` -> `{ url, session_id }`, opens it with
  `WebBrowser.openAuthSessionAsync(url, "raiads://verification")`, then `POST /api/verifications/me/check/return
  { session_id }` so the server reads the result from Didit at once (it also checks every 5 minutes). The authServer's
  `DIDIT_APP_CALLBACK_URL` defaults to `raiads://verification` (scheme `raiads` in app.json).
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
- Web preview: `components/AdPlayer.web.tsx` stands in for the player (the camera packages only exist on phones).

## Double points (Nov 2026)

On a double-points day the server answers an ad's `reward_amount` already doubled, with `base_reward` and `multiplier`
(2). The Watch list and Home show a red "2x TODAY" mark and the player says "2x points today". Nothing to compute in the app.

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
