import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import AddPhoneGate from '@/components/AddPhoneGate';
import { useAppSelector } from '@/store';
import { useTheme } from '@/theme/ThemeProvider';

type IconName = ComponentProps<typeof Ionicons>['name'];
// Filled icon on the selected tab, outline on the others
const icon = (name: IconName, outline: IconName) => {
  function TabIcon({ color, size, focused }: { color: unknown; size: number; focused: boolean }) {
    return <Ionicons name={focused ? name : outline} color={String(color)} size={size} />;
  }
  return TabIcon;
};

// Signed-in viewers: the five tabs of the viewer portal (product owner, Nov 2026), in the rAiads colours.
// No verified mobile number yet (accounts made before the rule) -> the "Add your mobile number" step first.
export default function AppLayout() {
  const { colors } = useTheme();
  const viewer = useAppSelector((s) => s.auth.viewer);
  if (viewer && !viewer.phone_verified) return <AddPhoneGate />;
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
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="watch" options={{ title: 'Watch', tabBarIcon: icon('play-circle', 'play-circle-outline') }} />
      <Tabs.Screen name="earnings" options={{ title: 'Earnings', tabBarIcon: icon('wallet', 'wallet-outline') }} />
      <Tabs.Screen name="identity" options={{ title: 'Identity', tabBarIcon: icon('shield-checkmark', 'shield-checkmark-outline') }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: icon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
