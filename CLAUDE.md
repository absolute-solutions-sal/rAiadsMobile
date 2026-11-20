# CLAUDE.md — rAiads mobile app (viewers)

Read this first; keep it complete (product owner's rule: every change is recorded here, to save tokens). Expo's own
notes for agents are in `AGENTS.md` (Expo changes every SDK: check the versioned docs before using an Expo API).

## What it is

The rAiads app for **viewers** (people who watch short ads and earn points). The servers live in
`C:\Users\DELL.CC\Desktop\rAiad\rAiads` (see its CLAUDE.md): `authServer/` (viewer accounts, port 3100) and `server/`
(main API, port 3000). **Golden rule (same as the website): all logic, IDs, calculations and security are on the
servers.** The app only shows what they answer, sends what the viewer typed, and shows the server's messages.

**Scope (product owner, Nov 2026): only three screens for now — Sign in, Sign up, View ads.** Don't add more pages
(home, earnings, account...) unless asked.

## Stack

- Expo SDK 58, React Native 0.88, React 19.3, TypeScript (strict), Expo Router (routes in `src/app/`).
- Tailwind through **NativeWind 4.2.7** (Tailwind CSS 3.4): `tailwind.config.js` (rAiads colours, same as the website's
  `theme.css`; `darkMode: 'class'`, the app is light-only, `app.json` `userInterfaceStyle: "light"`), `babel.config.js`
  (`jsxImportSource: 'nativewind'` + `nativewind/babel`), `metro.config.js` (`withNativeWind`, input `./src/global.css`),
  `nativewind-env.d.ts` (types + `declare module "*.css"`). `src/global.css` is imported once in `src/app/_layout.tsx`.
- **React Query** (`@tanstack/react-query`) for all server data. **Redux Toolkit** (`src/store/`) only for the session
  (`auth` slice: `restoring` | `signedOut` | `signedIn`, and the viewer).
- `expo-secure-store` (tokens, device id), `expo-crypto` (device id, Idempotency-Keys), `@expo/vector-icons` (Ionicons),
  `expo-video` (the ad player; `useVideoPlayer`, `VideoView`, `useEventListener` from `expo`).

## Layout

```
src/app/_layout.tsx        providers (Redux, React Query, safe area) + the sign-in gate (Stack.Protected)
src/app/(auth)/index.tsx   Sign in            src/app/(auth)/sign-up.tsx   Sign up
src/app/(app)/index.tsx    View ads (GET /api/watch/ads), pull to refresh, sign-out button; tap an ad to play it
src/components/AdPlayer.tsx  full-screen player (a Modal on the ads screen, not a new page): start -> play -> complete
src/components/ui.tsx      shared pieces: Screen, Title, Card, StatTile, Button, Field, Notice, Badge, Loading, Empty
src/features/auth.ts       restoreSession, useSignIn, useSignUp, useSignOut
src/features/viewer.ts     useWatchAds, useStartView, useCompleteView, newIdempotencyKey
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
until the result shows; then "Back to ads" closes it. `ApiError.data` keeps the whole error answer. **Uploaded ads are WebM: Android plays them,
iOS can't** (AVPlayer has no WebM); iPhones need MP4 uploads later.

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
  restore and token refresh.
- Not built: the identity check in the app. All viewers must pass Didit before watching (rAiads rule); the server
  blocks them (`blocked_reason: "identity"`), so a new app account can't watch until it's verified (on the website).
- Testing on a phone (Nov 2026): the PC on the phone's hotspot; `.env` points at the PC's Wi-Fi address (`ipconfig`,
  it changes per network); both rAiads servers and Expo must be running.
- Nothing is committed yet (the folder's git has only Expo's initial commit).
