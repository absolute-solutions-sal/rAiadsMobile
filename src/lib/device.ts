// What the servers learn about the device. The authServer uses it for its risk rules (accounts per device, VPN, "a
// phone with a verified account can't sign up again"), the main server to spot one phone used by several viewers.
// The app only reports; the servers decide.
//
// X-Device-Id (2026-11-30): built from the phone's own id so it SURVIVES AN UNINSTALL + REINSTALL (a random id made
// per install was reset by reinstalling, which let one phone look like many):
//   Android: Settings.Secure.ANDROID_ID (expo-application), the same for this app until a factory reset.
//   iOS:     identifierForVendor, the same while any app of ours stays installed.
// It is hashed (SHA-256 with a rAiads prefix) before it leaves the phone, so the raw id is never sent. When neither is
// available (web, or an error) the old random per-install id is used.
import * as Application from 'expo-application';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import { getItem, setItem } from './secureStorage';

const DEVICE_KEY = 'raiads.device_id';
let cached: string | null = null;

async function hardwareScopedId(): Promise<string | null> {
  try {
    if (Platform.OS === 'android') return Application.getAndroidId() || null;
    if (Platform.OS === 'ios') return (await Application.getIosIdForVendorAsync()) || null;
  } catch {
    // fall back to the random id
  }
  return null;
}

export async function deviceId(): Promise<string> {
  if (cached) return cached;
  const raw = await hardwareScopedId();
  if (raw) {
    const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `raiads-device:${Platform.OS}:${raw}`);
    return (cached = `${Platform.OS === 'ios' ? 'i' : 'a'}-${hashed.slice(0, 48)}`);
  }
  // A random id made once per install and kept in secure storage
  const stored = await getItem(DEVICE_KEY);
  if (stored) return (cached = stored);
  const fresh = Crypto.randomUUID();
  await setItem(DEVICE_KEY, fresh);
  return (cached = fresh);
}

export async function deviceHeaders(): Promise<Record<string, string>> {
  return {
    'X-Device-Id': await deviceId(),
    'X-Device-Platform': Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web',
  };
}
