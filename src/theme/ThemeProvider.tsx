// Applies the light or dark rAiads colours to everything inside it (NativeWind CSS variables), and gives icons and
// native props the same colours (useTheme). The choice (phone setting / light / dark) is kept on the phone.
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useColorScheme, View } from 'react-native';
import { vars } from 'nativewind';
import { getItem, setItem } from '@/lib/secureStorage';
import { store, useAppDispatch, useAppSelector } from '@/store';
import { themeChosen, type ThemeChoice } from '@/store/uiSlice';
import { PALETTES, cssVariables, type ColorName, type Scheme } from './colors';

const THEME_KEY = 'raiads.theme';
const STYLES: Record<Scheme, ReturnType<typeof vars>> = { light: vars(cssVariables('light')), dark: vars(cssVariables('dark')) };

interface Theme {
  scheme: Scheme;
  colors: Record<ColorName, string>;
}
const ThemeContext = createContext<Theme>({ scheme: 'light', colors: PALETTES.light });

export const useTheme = () => useContext(ThemeContext);

// Loads the saved choice once at start
export async function restoreTheme() {
  const saved = await getItem(THEME_KEY).catch(() => null);
  if (saved === 'light' || saved === 'dark' || saved === 'system') store.dispatch(themeChosen(saved));
}

export function useThemeChoice() {
  const dispatch = useAppDispatch();
  const choice = useAppSelector((s) => s.ui.theme);
  return {
    choice,
    choose: (next: ThemeChoice) => {
      dispatch(themeChosen(next));
      void setItem(THEME_KEY, next).catch(() => undefined);
    },
  };
}

// Always dark inside, whatever the app's theme: the ad player (a video screen)
export function DarkTheme({ children }: { children: ReactNode }) {
  return (
    <ThemeContext.Provider value={{ scheme: 'dark', colors: PALETTES.dark }}>
      <View style={[STYLES.dark, { flex: 1, backgroundColor: PALETTES.dark['brand-ink'] }]}>{children}</View>
    </ThemeContext.Provider>
  );
}

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const choice = useAppSelector((s) => s.ui.theme);
  const phone = useColorScheme();
  const scheme: Scheme = choice === 'system' ? (phone === 'dark' ? 'dark' : 'light') : choice;
  const theme = useMemo(() => ({ scheme, colors: PALETTES[scheme] }), [scheme]);

  useEffect(() => {
    void restoreTheme();
  }, []);

  return (
    <ThemeContext.Provider value={theme}>
      <View style={[STYLES[scheme], { flex: 1, backgroundColor: theme.colors.bg }]}>{children}</View>
    </ThemeContext.Provider>
  );
}
