// Notifications (2026-12-01): announcements from rAiads and decisions about this viewer (cash-out, identity, held
// rewards), newest first, from GET /api/inbox. Opening the screen marks everything read. Tap one to open its screen.
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import BackHeader from '@/components/BackHeader';
import { NoticeIcon } from '@/components/InboxBits';
import { Card, Empty, LoadMore, Loading, Notice, Screen } from '@/components/ui';
import { useInbox, useMarkInboxSeen } from '@/features/inbox';
import { errorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/format';

export default function NotificationsScreen() {
  const inbox = useInbox();
  const seen = useMarkInboxSeen();
  const unread = inbox.data?.unread ?? 0;
  const { mutate } = seen;

  // Opening the list = read. Only when something is unread, so it doesn't loop.
  useEffect(() => {
    if (unread > 0) mutate();
  }, [unread, mutate]);

  return (
    <Screen refreshing={inbox.isRefetching} onRefresh={() => void inbox.refetch()}>
      <BackHeader title="Notifications" subtitle="News from rAiads and updates about your account." />
      {inbox.isPending ? (
        <Loading />
      ) : inbox.error ? (
        <Notice message={errorMessage(inbox.error)} />
      ) : inbox.data.items.length === 0 ? (
        <Card>
          <Empty icon="notifications-outline" title="No notifications yet">
            <Text className="text-center text-sm text-text-muted">Announcements and news about your cash-outs and identity show up here.</Text>
          </Empty>
        </Card>
      ) : (
        <Card>
          <View className="gap-1">
            {inbox.data.items.map((item, i) => (
              <Pressable
                key={item.id}
                onPress={() => item.link && router.push(item.link as Href)}
                disabled={!item.link}
                className={`flex-row gap-3 py-3 active:opacity-70 ${i > 0 ? 'border-t border-border' : ''}`}
              >
                <NoticeIcon kind={item.kind} />
                <View className="flex-1 gap-0.5">
                  <View className="flex-row items-center gap-2">
                    <Text className="flex-1 text-sm font-semibold text-text">{item.title}</Text>
                    {item.unread ? <View className="size-2 rounded-full bg-accent" /> : null}
                  </View>
                  {item.body ? <Text className="text-sm text-text-muted">{item.body}</Text> : null}
                  <Text className="text-xs text-text-muted">
                    {item.kind === 'announcement' ? 'rAiads · ' : ''}
                    {formatDateTime(item.created_at)}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
          <LoadMore hasMore={inbox.hasNextPage} loading={inbox.isFetchingNextPage} onPress={() => void inbox.fetchNextPage()} />
        </Card>
      )}
    </Screen>
  );
}
