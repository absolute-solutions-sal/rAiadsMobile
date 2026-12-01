// What each kind of notification looks like (icon and colour), shared by the Notifications screen, the pop-up banner and
// the bell on Home
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { IconChip, type IconName } from '@/components/ui';
import { useInbox } from '@/features/inbox';
import { useTheme } from '@/theme/ThemeProvider';

type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'accent';

export function lookOf(kind: string): { icon: IconName; tone: Tone } {
  if (kind === 'announcement') return { icon: 'megaphone', tone: 'accent' };
  if (kind === 'cashout_approved' || kind === 'rewards_paid' || kind === 'identity_approved') return { icon: 'checkmark-circle', tone: 'success' };
  if (kind === 'cashout_rejected' || kind === 'rewards_rejected' || kind === 'identity_rejected') return { icon: 'close-circle', tone: 'danger' };
  if (kind.startsWith('identity')) return { icon: 'shield-checkmark', tone: 'warning' };
  return { icon: 'notifications', tone: 'primary' };
}

export function NoticeIcon({ kind }: { kind: string }) {
  const look = lookOf(kind);
  return <IconChip icon={look.icon} tone={look.tone} size="sm" />;
}

// The bell on Home: opens Notifications; a red count of unread ones
export function InboxBell() {
  const { colors } = useTheme();
  const inbox = useInbox();
  const unread = inbox.data?.unread ?? 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      hitSlop={8}
      onPress={() => router.push('/notifications')}
      className="size-10 items-center justify-center rounded-full bg-surface-muted active:opacity-70"
    >
      <Ionicons name={unread ? 'notifications' : 'notifications-outline'} size={20} color={unread ? colors.accent : colors.text} />
      {unread ? (
        <View className="absolute -right-0.5 -top-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1">
          <Text className="text-[10px] font-bold text-accent-fg">{unread > 99 ? '99+' : unread}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
