// Where the app finds the two rAiads servers. Set them in .env (EXPO_PUBLIC_ variables are built into the app, so
// never put a secret here). On a phone, "localhost" is the phone itself: use your computer's LAN address or a tunnel.
//   authServer:  viewer accounts (sign up, log in, refresh, log out)
//   main server: everything else (watch, earnings, cash-outs, identity), with the authServer's token as a Bearer header
export const AUTH_API_URL = (process.env.EXPO_PUBLIC_AUTH_API_URL ?? 'http://localhost:3100').replace(/\/$/, '');
export const MAIN_API_URL = (process.env.EXPO_PUBLIC_MAIN_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');
