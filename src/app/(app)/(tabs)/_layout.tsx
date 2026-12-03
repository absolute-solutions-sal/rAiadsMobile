import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useTheme } from '@/theme/ThemeProvider';

type IconName = ComponentProps<typeof Ionicons>['name'];
// Filled icon on the selected tab, outline on the others
const icon = (name: IconName, outline: IconName) => {
  function TabIcon({ color, size, focused }: { color: unknown; size: number; focused: boolean }) {
    return <Ionicons name={focused ? name : outline} color={String(color)} size={size} />;
  }
  return TabIcon;
};

// The five tabs of the viewer portal (product owner, Nov 2026; Watch = the TikTok-style feed and FIRST since 2026-12-03), in the rAiads colours. Screens opened from a tab
// (Notifications, Transactions) live one level up, in (app)/_layout.tsx's stack, so they open on top with a back button.
export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors['text-muted'],
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      {/* First screen (2026-12-03): the ads, TikTok-style; its tab bar is dark like the feed */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Watch',
          tabBarIcon: icon('play-circle', 'play-circle-outline'),
          tabBarStyle: { backgroundColor: '#000000', borderTopColor: '#1f2b40' },
          tabBarActiveTintColor: '#ffffff',
          tabBarInactiveTintColor: '#8f9cb1',
        }}
      />
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="earnings" options={{ title: 'Earnings', tabBarIcon: icon('wallet', 'wallet-outline') }} />
      <Tabs.Screen name="identity" options={{ title: 'Identity', tabBarIcon: icon('shield-checkmark', 'shield-checkmark-outline') }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: icon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
