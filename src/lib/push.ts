// Push notifications (2026-12-01): the phone shows rAiads news even when the app is closed (announcements, a cash-out
// decided, the identity checked...). The main server sends them through Expo's push service; the app only:
//   1. asks permission once (Android 13+ / iOS), makes the Android channel,
//   2. gets this phone's Expo push token and gives it to the server (POST /api/push-tokens) after sign-in,
//   3. opens the right screen when a notification is tapped (data.link), and takes the token back on sign-out.
// expo-notifications is a NATIVE module: a build made before it was added doesn't have it, and importing it there would
// crash the app (like ExponentImagePicker did). So it's loaded only when the native side is present; otherwise push is
// skipped quietly until the app is rebuilt. Android also needs the Firebase file (google-services.json) in the build.
import Constants from 'expo-constants';
import { requireOptionalNativeModule } from 'expo';
import { router, type Href } from 'expo-router';
import { Platform } from 'react-native';
import { mainApi } from './api';

type NotificationsModule = typeof import('expo-notifications');
let loaded: Promise<NotificationsModule | null> | null = null;

function notifications(): Promise<NotificationsModule | null> {
  if (Platform.OS === 'web' || !requireOptionalNativeModule('ExpoPushTokenManager')) return Promise.resolve(null);
  loaded ??= import('expo-notifications')
    .then((N) => {
      // In the app, the in-app banner shows news: the system one would say it twice
      N.setNotificationHandler({
        handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
      });
      return N;
    })
    .catch(() => null);
  return loaded;
}

let currentToken: string | null = null;

// After sign-in. Never throws: no permission, no Firebase file or an old build just means no push.
export async function registerForPush(): Promise<void> {
  try {
    const N = await notifications();
    if (!N) return;
    if (Platform.OS === 'android') {
      await N.setNotificationChannelAsync('default', { name: 'rAiads', importance: N.AndroidImportance.DEFAULT });
    }
    let { status } = await N.getPermissionsAsync();
    if (status !== 'granted') status = (await N.requestPermissionsAsync()).status;
    if (status !== 'granted') return;
    const projectId = (Constants.expoConfig?.extra?.eas as { projectId?: string } | undefined)?.projectId;
    const { data: token } = await N.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    currentToken = token;
    await mainApi.post('/api/push-tokens', { token, platform: Platform.OS });
  } catch {
    // e.g. Android without google-services.json in the build: push stays off, the app works as before
  }
}

// Before signing out: this phone stops getting this viewer's news (a shared phone)
export async function unregisterPush(): Promise<void> {
  if (!currentToken) return;
  const token = currentToken;
  currentToken = null;
  await mainApi.delete('/api/push-tokens', { token }).catch(() => undefined);
}

// A tap on a notification opens its screen (also when the tap started the app). Returns the cleanup.
export async function listenForPushTaps(onReceived: () => void): Promise<() => void> {
  const N = await notifications();
  if (!N) return () => undefined;
  const open = (data: unknown) => {
    const link = (data as { link?: string | null } | undefined)?.link;
    router.push((link || '/notifications') as Href);
  };
  const last = await N.getLastNotificationResponseAsync();
  if (last) open(last.notification.request.content.data);
  const tap = N.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data));
  const received = N.addNotificationReceivedListener(() => onReceived()); // in the app: refresh the inbox now
  return () => {
    tap.remove();
    received.remove();
  };
}
