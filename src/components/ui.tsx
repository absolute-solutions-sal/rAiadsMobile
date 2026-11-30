// Shared building blocks. Every screen uses these instead of styling its own buttons, fields and cards. Colours come
// from the rAiads theme only (Tailwind tokens, or useTheme().colors for icons), so light and dark both work.
import { Ionicons } from '@expo/vector-icons';
import { useState, type ComponentProps, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';

export type IconName = ComponentProps<typeof Ionicons>['name'];

// The rAiads mark (play sign on the dark brand tile) and name, like the website's logo
export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const { colors } = useTheme();
  const big = size === 'lg';
  return (
    <View className="flex-row items-center gap-2">
      <View className={`items-center justify-center border border-brand-panel-border bg-brand-ink ${big ? 'size-12 rounded-2xl' : 'size-8 rounded-lg'}`}>
        <Ionicons name="play" size={big ? 22 : 15} color={colors['brand-blue']} />
      </View>
      <Text className={`font-extrabold tracking-tight text-text ${big ? 'text-4xl' : 'text-xl'}`}>
        r<Text className="text-brand-blue">Ai</Text>ads
      </Text>
    </View>
  );
}

// A screen: safe area, scrolling, pull to refresh when onRefresh is given. scrollRef lets a form scroll back to the
// top to show the server's message.
export function Screen({
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
  scrollRef,
}: {
  children: ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  scrollRef?: RefObject<ComponentRef<typeof ScrollView> | null>;
}) {
  const { colors } = useTheme();
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      {scroll ? (
        <ScrollView
          ref={scrollRef}
          contentContainerClassName="gap-4 px-4 pb-12 pt-3"
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} progressBackgroundColor={colors.surface} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View className="flex-1 gap-4 px-4 pt-3">{children}</View>
      )}
    </SafeAreaView>
  );
}

// The top of a tab: title, a line under it, and an optional button on the right
export function Title({ children, subtitle, right }: { children: ReactNode; subtitle?: ReactNode; right?: ReactNode }) {
  return (
    <View className="flex-row items-start justify-between gap-3 pb-1">
      <View className="flex-1 gap-1">
        <Text className="text-[28px] font-bold leading-9 tracking-tight text-text">{children}</Text>
        {subtitle ? <Text className="text-sm leading-5 text-text-muted">{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Card({ title, subtitle, children, right, className = '' }: { title?: string; subtitle?: string; children: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <View className={`rounded-2xl border border-border bg-surface p-4 ${className}`}>
      {title ? (
        <View className="mb-3 flex-row items-start justify-between gap-3">
          <View className="flex-1">
            <Text className="text-base font-semibold text-text">{title}</Text>
            {subtitle ? <Text className="mt-0.5 text-xs text-text-muted">{subtitle}</Text> : null}
          </View>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

// A round icon on a soft colour, used by tiles and list rows
export function IconChip({ icon, tone = 'primary', size = 'md' }: { icon: IconName; tone?: 'primary' | 'success' | 'warning' | 'danger' | 'accent'; size?: 'sm' | 'md' | 'lg' }) {
  const { colors } = useTheme();
  const box = { sm: 'size-8', md: 'size-10', lg: 'size-12' }[size];
  const soft = { primary: 'bg-primary-soft', success: 'bg-success-soft', warning: 'bg-warning-soft', danger: 'bg-danger-soft', accent: 'bg-accent-soft' }[tone];
  return (
    <View className={`${box} items-center justify-center rounded-xl ${soft}`}>
      <Ionicons name={icon} size={{ sm: 16, md: 19, lg: 22 }[size]} color={colors[tone]} />
    </View>
  );
}

export function StatTile({ label, value, detail, icon }: { label: string; value: string; detail?: string; icon: IconName }) {
  return (
    <View className="min-w-[46%] flex-1 gap-3 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-start justify-between gap-2">
        <Text numberOfLines={2} className="flex-1 pt-1 text-xs font-medium uppercase tracking-wide text-text-muted">
          {label}
        </Text>
        <IconChip icon={icon} size="sm" />
      </View>
      <View>
        <Text className="text-2xl font-bold tracking-tight text-text">{value}</Text>
        {detail ? <Text className="mt-0.5 text-xs text-text-muted">{detail}</Text> : null}
      </View>
    </View>
  );
}

// primary: blue, the usual action. accent: the website's signature red, for THE main action of a screen.
// danger: deleting (never the same look as the red accent)
type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
const BUTTON: Record<ButtonVariant, { box: string; text: string; ink: ColorKey }> = {
  primary: { box: 'bg-primary active:bg-primary-hover', text: 'text-primary-fg', ink: 'primary-fg' },
  accent: { box: 'bg-accent active:bg-accent-hover', text: 'text-accent-fg', ink: 'accent-fg' },
  secondary: { box: 'border border-border-strong bg-surface active:bg-surface-muted', text: 'text-text', ink: 'text' },
  ghost: { box: 'active:bg-surface-muted', text: 'text-primary', ink: 'primary' },
  danger: { box: 'border border-danger bg-danger-soft active:opacity-80', text: 'text-danger', ink: 'danger' },
};
type ColorKey = 'primary-fg' | 'accent-fg' | 'text' | 'primary' | 'danger';

export function Button({ children, onPress, loading, disabled, variant = 'primary', icon }: { children: ReactNode; onPress?: () => void; loading?: boolean; disabled?: boolean; variant?: ButtonVariant; icon?: IconName }) {
  const { colors } = useTheme();
  const style = BUTTON[variant];
  const off = disabled || loading;
  const ink = colors[style.ink];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(off), busy: Boolean(loading) }}
      onPress={onPress}
      disabled={off}
      className={`min-h-[52px] flex-row items-center justify-center gap-2 rounded-xl px-5 ${style.box} ${off ? 'opacity-50' : ''}`}
    >
      {loading ? <ActivityIndicator color={ink} /> : icon ? <Ionicons name={icon} size={19} color={ink} /> : null}
      <Text className={`text-base font-semibold ${style.text}`}>{children}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  error,
  hint,
  icon,
  right,
  onFocus,
  onBlur,
  ...input
}: TextInputProps & { label: string; error?: string; hint?: string; icon?: IconName; right?: ReactNode }) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const border = error ? 'border-danger' : focused ? 'border-primary' : 'border-border-strong';
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-text">{label}</Text>
      <View className={`min-h-[52px] flex-row items-center gap-2 rounded-xl border bg-surface px-3 ${border}`}>
        {icon ? <Ionicons name={icon} size={18} color={focused ? colors.primary : colors['text-muted']} /> : null}
        <TextInput
          placeholderTextColor={colors['text-muted']}
          selectionColor={colors.primary}
          className="flex-1 py-3 text-base text-text"
          aria-invalid={Boolean(error)}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...input}
        />
        {right}
      </View>
      {error ? <Text className="text-xs text-danger">{error}</Text> : hint ? <Text className="text-xs text-text-muted">{hint}</Text> : null}
    </View>
  );
}

// A password with a show / hide eye
export function PasswordField(props: Omit<TextInputProps, 'secureTextEntry'> & { label: string; error?: string; hint?: string }) {
  const { colors } = useTheme();
  const [shown, setShown] = useState(false);
  return (
    <Field
      icon="lock-closed-outline"
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      secureTextEntry={!shown}
      right={
        <Pressable accessibilityRole="button" accessibilityLabel={shown ? 'Hide password' : 'Show password'} hitSlop={10} onPress={() => setShown((v) => !v)} className="p-1">
          <Ionicons name={shown ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors['text-muted']} />
        </Pressable>
      }
    />
  );
}

const ALERT = {
  danger: { box: 'border-danger/30 bg-danger-soft', text: 'text-danger', icon: 'alert-circle' as IconName, color: 'danger' as const },
  success: { box: 'border-success/30 bg-success-soft', text: 'text-success', icon: 'checkmark-circle' as IconName, color: 'success' as const },
  warning: { box: 'border-warning/30 bg-warning-soft', text: 'text-warning', icon: 'warning' as IconName, color: 'warning' as const },
  info: { box: 'border-primary/30 bg-primary-soft', text: 'text-primary', icon: 'information-circle' as IconName, color: 'primary' as const },
};

export function Notice({ tone = 'danger', message }: { tone?: keyof typeof ALERT; message: string }) {
  const { colors } = useTheme();
  const t = ALERT[tone];
  return (
    <View className={`flex-row items-start gap-2.5 rounded-xl border px-3.5 py-3 ${t.box}`}>
      <Ionicons name={t.icon} size={18} color={colors[t.color]} />
      <Text className={`flex-1 text-sm leading-5 ${t.text}`}>{message}</Text>
    </View>
  );
}

const BADGE = {
  neutral: 'bg-surface-muted text-text-muted',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-primary-soft text-primary',
};
export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof BADGE; children: ReactNode }) {
  return <Text className={`overflow-hidden rounded-full px-2.5 py-1 text-xs font-semibold ${BADGE[tone]}`}>{children}</Text>;
}

export function Loading({ label }: { label?: string }) {
  const { colors } = useTheme();
  return (
    <View className="items-center gap-3 py-12">
      <ActivityIndicator color={colors.primary} />
      {label ? <Text className="text-sm text-text-muted">{label}</Text> : null}
    </View>
  );
}

export function Empty({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View className="items-center gap-2 py-6">
      <View className="mb-1 size-14 items-center justify-center rounded-2xl bg-surface-muted">
        <Ionicons name={icon} size={26} color={colors['text-muted']} />
      </View>
      <Text className="text-base font-semibold text-text">{title}</Text>
      {children}
    </View>
  );
}

// A row of choices, one selected (e.g. the appearance in Account)
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string; icon?: IconName }[]; onChange: (v: T) => void }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row gap-1 rounded-xl bg-surface-muted p-1">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            className={`min-h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-lg ${on ? 'bg-surface' : ''}`}
          >
            {o.icon ? <Ionicons name={o.icon} size={15} color={on ? colors.primary : colors['text-muted']} /> : null}
            <Text className={`text-sm font-medium ${on ? 'text-text' : 'text-text-muted'}`}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// The end of a paged list: "Load more" while the server has more (useInfiniteQuery's hasNextPage / fetchNextPage)
export function LoadMore({ hasMore, loading, onPress }: { hasMore: boolean | undefined; loading: boolean; onPress: () => void }) {
  if (!hasMore) return null;
  return (
    <Button variant="ghost" icon="chevron-down" loading={loading} onPress={onPress}>
      Load more
    </Button>
  );
}
