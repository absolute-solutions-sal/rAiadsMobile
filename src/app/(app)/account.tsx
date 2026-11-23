// The viewer's account, the app's appearance (like the website's theme button) and signing out
import { Text, View } from 'react-native';
import { Button, Card, Screen, Segmented, Title } from '@/components/ui';
import { useSignOut } from '@/features/auth';
import { formatDateTime } from '@/lib/format';
import { useAppSelector } from '@/store';
import { useThemeChoice } from '@/theme/ThemeProvider';

function Row({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return (
    <View className={`flex-row justify-between gap-3 py-3 ${last ? '' : 'border-b border-border'}`}>
      <Text className="text-sm text-text-muted">{label}</Text>
      <Text className="flex-1 text-right text-sm font-medium text-text">{value}</Text>
    </View>
  );
}

export default function AccountScreen() {
  const viewer = useAppSelector((s) => s.auth.viewer);
  const signOut = useSignOut();
  const theme = useThemeChoice();
  return (
    <Screen>
      <Title>Account</Title>
      <View className="flex-row items-center gap-4 rounded-2xl border border-border bg-surface p-4">
        <View className="size-14 items-center justify-center rounded-full bg-primary">
          <Text className="text-2xl font-bold text-primary-fg">{(viewer?.username ?? '?').slice(0, 1).toUpperCase()}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-lg font-semibold text-text">{viewer?.username}</Text>
          <Text numberOfLines={1} className="text-sm text-text-muted">
            {viewer?.email}
          </Text>
        </View>
      </View>
      <Card title="Details">
        <Row label="Joined with an advertiser code" value={viewer?.advertiser_id ? 'Yes' : 'No'} />
        <Row label="Member since" value={viewer ? formatDateTime(viewer.created_at) : ''} last />
      </Card>
      <Card title="Appearance" subtitle="The same light and dark colours as the rAiads website.">
        <Segmented
          value={theme.choice}
          onChange={theme.choose}
          options={[
            { value: 'system', label: 'Phone', icon: 'phone-portrait-outline' },
            { value: 'light', label: 'Light', icon: 'sunny-outline' },
            { value: 'dark', label: 'Dark', icon: 'moon-outline' },
          ]}
        />
      </Card>
      <Button variant="secondary" icon="log-out-outline" onPress={() => void signOut()}>
        Sign out
      </Button>
    </Screen>
  );
}
