// The pop-up at the top of the app (2026-12-01): when a NEW notification arrives (an announcement, a cash-out decided,
// the identity checked...), it shows for a few seconds over any tab. Tapping it opens the right screen. What was already
// shown is remembered on the phone (secure storage), so a restart doesn't show it again.
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NoticeIcon } from '@/components/InboxBits';
import { useInbox } from '@/features/inbox';
import { getItem, setItem } from '@/lib/secureStorage';
import { useTheme } from '@/theme/ThemeProvider';
import type { InboxItem } from '@/types/api';

const SHOWN_KEY = 'raiads.inbox_banner_at';
const SECONDS = 7;

export default function InboxBanner() {
  const inbox = useInbox();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [last, setLast] = useState<string | null>(null); // created_at of the newest one already shown; null = not loaded
  const [shown, setShown] = useState<InboxItem | null>(null);

  useEffect(() => {
    void getItem(SHOWN_KEY).then((value) => setLast(value ?? ''));
  }, []);

  // New data: the newest unread notification not shown yet pops up (adjusting state on new data, not in an effect)
  const [handledAt, setHandledAt] = useState(0);
  if (last !== null && inbox.dataUpdatedAt !== handledAt) {
    setHandledAt(inbox.dataUpdatedAt);
    const newest = inbox.data?.items.find((i) => i.unread && i.created_at > last);
    if (newest) {
      setShown(newest);
      setLast(newest.created_at);
    }
  }

  // Remember what was shown; hide after a few seconds
  useEffect(() => {
    if (last) void setItem(SHOWN_KEY, last);
  }, [last]);
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(null), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [shown]);

  if (!shown) return null;
  const open = () => {
    setShown(null);
    router.push((shown.link ?? '/notifications') as Href);
  };
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 8, left: 12, right: 12, zIndex: 50 }}>
      {/* Two buttons side by side (a button can't hold another one): the message opens it, the X closes it */}
      <View className="flex-row items-start gap-2 rounded-2xl border border-border bg-surface p-3 shadow-lg" style={{ elevation: 8 }}>
        <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={`${shown.title}. Open`} className="flex-1 flex-row items-start gap-3 active:opacity-80">
          <NoticeIcon kind={shown.kind} />
          <View className="flex-1">
            <Text className="text-sm font-semibold text-text" numberOfLines={2}>
              {shown.title}
            </Text>
            {shown.body ? (
              <Text className="mt-0.5 text-xs text-text-muted" numberOfLines={2}>
                {shown.body}
              </Text>
            ) : null}
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={10} onPress={() => setShown(null)} className="p-0.5">
          <Ionicons name="close" size={18} color={colors['text-muted']} />
        </Pressable>
      </View>
    </View>
  );
}
