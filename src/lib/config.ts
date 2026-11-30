// Where the app finds the two rAiads servers. Set them in .env (EXPO_PUBLIC_ variables are built into the app, so
// never put a secret here). On a phone, "localhost" is the phone itself: use your computer's LAN address or a tunnel.
//   authServer:  viewer accounts (sign up, log in, refresh, log out)
//   main server: everything else (watch, earnings, cash-outs, identity), with the authServer's token as a Bearer header
export const AUTH_API_URL = (process.env.EXPO_PUBLIC_AUTH_API_URL ?? 'http://localhost:3100').replace(/\/$/, '');
// The privacy policy page (Google Play needs one). Shown on Account once it's set; empty = the row is hidden.
export const PRIVACY_POLICY_URL = (process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL ?? '').trim();
export const MAIN_API_URL = (process.env.EXPO_PUBLIC_MAIN_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

// A published (release) build only talks HTTPS: Android blocks plain http in release builds, and tokens, phone numbers
// and ID photos must never travel unencrypted. With an http address the sign-in screen shows this instead of
// "Can't reach rAiads", so a wrong .env is caught before the app reaches anyone. Development builds may use http
// (a LAN address while testing).
export const CONFIG_PROBLEM: string | null =
  !__DEV__ && [AUTH_API_URL, MAIN_API_URL].some((url) => !url.startsWith('https://'))
    ? 'This build points at a server without HTTPS. Set EXPO_PUBLIC_AUTH_API_URL and EXPO_PUBLIC_MAIN_API_URL to https:// addresses and build again.'
    : null;
