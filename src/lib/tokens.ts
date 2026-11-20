// The viewer's login tokens from the authServer, kept in secure storage and in memory for speed.
import { getItem, removeItem, setItem } from './secureStorage';

const ACCESS_KEY = 'raiads.access_token';
const REFRESH_KEY = 'raiads.refresh_token';
let access: string | null | undefined;

export const tokens = {
  async accessToken(): Promise<string | null> {
    if (access === undefined) access = await getItem(ACCESS_KEY);
    return access;
  },
  refreshToken: () => getItem(REFRESH_KEY),
  async save(accessToken: string, refreshToken: string) {
    access = accessToken;
    await Promise.all([setItem(ACCESS_KEY, accessToken), setItem(REFRESH_KEY, refreshToken)]);
  },
  async clear() {
    access = null;
    await Promise.all([removeItem(ACCESS_KEY), removeItem(REFRESH_KEY)]);
  },
};
