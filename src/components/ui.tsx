// Shared building blocks. Every screen uses these instead of styling its own buttons, fields and cards.
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type IconName = ComponentProps<typeof Ionicons>['name'];

// A screen: safe area, scrolling, pull to refresh when onRefresh is given
export function Screen({ children, scroll = true, refreshing = false, onRefresh }: { children: ReactNode; scroll?: boolean; refreshing?: boolean; onRefresh?: () => void }) {
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      {scroll ? (
        <ScrollView
          contentContainerClassName="gap-4 p-4 pb-10"
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#1d65da" /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View className="flex-1 gap-4 p-4">{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Title({ children, subtitle }: { children: ReactNode; subtitle?: ReactNode }) {
  return (
    <View className="gap-1">
      <Text className="text-2xl font-bold text-text">{children}</Text>
      {subtitle ? <Text className="text-sm text-text-muted">{subtitle}</Text> : null}
    </View>
  );
}

export function Card({ title, children, right }: { title?: string; children: ReactNode; right?: ReactNode }) {
  return (
    <View className="rounded-2xl border border-border bg-surface p-4">
      {title ? (
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-base font-semibold text-text">{title}</Text>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function StatTile({ label, value, detail, icon }: { label: string; value: string; detail?: string; icon: IconName }) {
  return (
    <View className="min-w-[47%] flex-1 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-xs text-text-muted">{label}</Text>
        <Ionicons name={icon} size={16} color="#1d65da" />
      </View>
      <Text className="mt-1 text-xl font-bold text-text">{value}</Text>
      {detail ? <Text className="mt-0.5 text-xs text-text-muted">{detail}</Text> : null}
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost';
const BUTTON: Record<ButtonVariant, { box: string; text: string }> = {
  primary: { box: 'bg-primary active:bg-primary-hover', text: 'text-white' },
  secondary: { box: 'border border-border-strong bg-surface active:bg-surface-muted', text: 'text-text' },
  ghost: { box: 'active:bg-surface-muted', text: 'text-primary' },
};

export function Button({ children, onPress, loading, disabled, variant = 'primary', icon }: { children: ReactNode; onPress?: () => void; loading?: boolean; disabled?: boolean; variant?: ButtonVariant; icon?: IconName }) {
  const style = BUTTON[variant];
  const off = disabled || loading;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={off} className={`min-h-12 flex-row items-center justify-center gap-2 rounded-xl px-4 ${style.box} ${off ? 'opacity-60' : ''}`}>
      {loading ? <ActivityIndicator color={variant === 'primary' ? '#ffffff' : '#1d65da'} /> : icon ? <Ionicons name={icon} size={18} color={variant === 'primary' ? '#ffffff' : '#1d65da'} /> : null}
      <Text className={`text-base font-semibold ${style.text}`}>{children}</Text>
    </Pressable>
  );
}

export function Field({ label, error, hint, ...input }: TextInputProps & { label: string; error?: string; hint?: string }) {
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-text">{label}</Text>
      <TextInput
        placeholderTextColor="#8a94a6"
        className={`min-h-12 rounded-xl border bg-surface px-3 text-base text-text ${error ? 'border-danger' : 'border-border-strong'}`}
        aria-invalid={Boolean(error)}
        {...input}
      />
      {error ? <Text className="text-xs text-danger">{error}</Text> : hint ? <Text className="text-xs text-text-muted">{hint}</Text> : null}
    </View>
  );
}

const ALERT = {
  danger: { box: 'bg-danger-soft', text: 'text-danger', icon: 'alert-circle' as IconName, color: '#c81f31' },
  success: { box: 'bg-success-soft', text: 'text-success', icon: 'checkmark-circle' as IconName, color: '#15803d' },
  warning: { box: 'bg-warning-soft', text: 'text-warning', icon: 'warning' as IconName, color: '#b45309' },
  info: { box: 'bg-primary-soft', text: 'text-primary', icon: 'information-circle' as IconName, color: '#1d65da' },
};

export function Notice({ tone = 'danger', message }: { tone?: keyof typeof ALERT; message: string }) {
  const t = ALERT[tone];
  return (
    <View className={`flex-row items-start gap-2 rounded-xl px-3 py-2.5 ${t.box}`}>
      <Ionicons name={t.icon} size={18} color={t.color} />
      <Text className={`flex-1 text-sm ${t.text}`}>{message}</Text>
    </View>
  );
}

const BADGE = { neutral: 'bg-surface-muted text-text-muted', success: 'bg-success-soft text-success', warning: 'bg-warning-soft text-warning', danger: 'bg-danger-soft text-danger' };
export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof BADGE; children: ReactNode }) {
  return <Text className={`overflow-hidden rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[tone]}`}>{children}</Text>;
}

export function Loading({ label }: { label?: string }) {
  return (
    <View className="items-center gap-2 py-10">
      <ActivityIndicator color="#1d65da" />
      {label ? <Text className="text-sm text-text-muted">{label}</Text> : null}
    </View>
  );
}

export function Empty({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  return (
    <View className="items-center gap-2 py-6">
      <Ionicons name={icon} size={28} color="#8a94a6" />
      <Text className="text-base font-medium text-text">{title}</Text>
      {children}
    </View>
  );
}
