// Login tokens and the device id live in the phone's secure storage (Keychain / Keystore), never in plain storage.
// On web (only used while developing) nothing is saved: the session lasts until the page reloads.
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const memory = new Map<string, string>();
const native = Platform.OS !== 'web';

export async function getItem(key: string): Promise<string | null> {
  if (!native) return memory.get(key) ?? null;
  return SecureStore.getItemAsync(key);
}

export async function setItem(key: string, value: string): Promise<void> {
  if (!native) {
    memory.set(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function removeItem(key: string): Promise<void> {
  if (!native) {
    memory.delete(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}
