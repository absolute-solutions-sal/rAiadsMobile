// The top of a screen opened from another one (Notifications, Transactions): a back button and the title
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

export default function BackHeader({ title, subtitle, fallback = '/' }: { title: string; subtitle?: ReactNode; fallback?: '/' | '/earnings' | '/account' }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center gap-3 pb-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={10}
        onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
        className="size-10 items-center justify-center rounded-full bg-surface-muted active:opacity-70"
      >
        <Ionicons name="arrow-back" size={20} color={colors.text} />
      </Pressable>
      <View className="flex-1">
        <Text className="text-2xl font-bold tracking-tight text-text">{title}</Text>
        {subtitle ? <Text className="text-sm text-text-muted">{subtitle}</Text> : null}
      </View>
    </View>
  );
}
