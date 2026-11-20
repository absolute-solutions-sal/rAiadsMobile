// What the servers learn about the device. The authServer uses it for its risk rules (accounts per device, VPN...),
// the main server to spot one phone used by several viewers. The app only reports; the servers decide.
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import { getItem, setItem } from './secureStorage';

const DEVICE_KEY = 'raiads.device_id';
let cached: string | null = null;

// A random id made once per install and kept in secure storage
export async function deviceId(): Promise<string> {
  if (cached) return cached;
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
