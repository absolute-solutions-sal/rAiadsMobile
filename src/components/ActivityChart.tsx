// The last 30 days on the Home screen: videos watched and points earned per day, from `activity` in
// GET /api/watch/summary (the server works out every number, in the platform's time zone). The two totals switch the
// chart; tapping a column shows that day. Drawn with plain views: no chart library.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { formatPoints } from '@/lib/format';
import type { DailyActivity } from '@/types/api';

type Metric = 'views' | 'points';
const CHART_HEIGHT = 120;

export default function ActivityChart({ activity }: { activity: DailyActivity }) {
  const [metric, setMetric] = useState<Metric>('views');
  const [picked, setPicked] = useState<string | null>(null);
  const days = activity.series;
  const valueOf = (d: DailyActivity['series'][number]) => (metric === 'views' ? d.views : Number(d.points));
  const max = Math.max(1, ...days.map(valueOf));
  const empty = days.every((d) => d.views === 0);
  const shown = days.find((d) => d.day === picked) ?? days[days.length - 1];

  return (
    <Card title={`Last ${activity.days} days`} subtitle="What you watched and earned, day by day">
      <View className="flex-row gap-3">
        <Total label="Videos" value={activity.views.toLocaleString()} change={activity.change_percent.views} active={metric === 'views'} onPress={() => setMetric('views')} />
        <Total label="Points" value={formatPoints(activity.points)} change={activity.change_percent.points} active={metric === 'points'} onPress={() => setMetric('points')} />
      </View>

      {empty ? (
        <Text className="mt-5 text-center text-sm text-text-muted">Every video you watch to the end shows up here.</Text>
      ) : (
        <View className="mt-5">
          {shown ? (
            <Text className="mb-2 text-xs text-text-muted">
              <Text className="font-semibold text-text">{metric === 'views' ? `${shown.views} video${shown.views === 1 ? '' : 's'}` : formatPoints(shown.points)}</Text> · {shown.long}
            </Text>
          ) : null}
          <View className="flex-row items-end gap-0.5 border-b border-border-strong" style={{ height: CHART_HEIGHT }}>
            {days.map((d) => {
              const value = valueOf(d);
              const active = d.day === shown?.day;
              return (
                <Pressable
                  key={d.day}
                  onPress={() => setPicked(d.day)}
                  accessibilityLabel={`${d.long}: ${metric === 'views' ? `${d.views} videos` : formatPoints(d.points)}`}
                  className="h-full flex-1 justify-end"
                  hitSlop={4}
                >
                  {value > 0 ? (
                    <View className={`w-full rounded-t-sm ${active ? 'bg-brand-deep' : 'bg-primary'}`} style={{ height: Math.max(3, (value / max) * (CHART_HEIGHT - 8)) }} />
                  ) : active ? (
                    <View className="h-0.5 w-full bg-text-muted" />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
          {/* A date under every 7th column and the last one, never two side by side ("2930") */}
          <View className="mt-1.5 flex-row">
            {days.map((d, i) => (
              <Text key={d.day} className="flex-1 text-center text-[10px] text-text-muted" numberOfLines={1} style={{ overflow: 'visible' }}>
                {i === days.length - 1 || (i % 7 === 0 && i < days.length - 4) ? d.axis : ''}
              </Text>
            ))}
          </View>
        </View>
      )}
    </Card>
  );
}

function Total({ label, value, change, active, onPress }: { label: string; value: string; change: number | null; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      className={`flex-1 rounded-xl border p-3 ${active ? 'border-primary bg-primary-soft' : 'border-border active:bg-surface-muted'}`}
    >
      <Text className="text-xs font-medium uppercase tracking-wide text-text-muted">{label}</Text>
      <Text className="mt-1 text-xl font-bold tracking-tight text-text">{value}</Text>
      <Change percent={change} />
    </Pressable>
  );
}

// Up or down against the 30 days before
function Change({ percent }: { percent: number | null }) {
  const { colors } = useTheme();
  if (percent === null) return <Text className="mt-1 text-[11px] text-text-muted">Nothing earlier to compare</Text>;
  const up = percent > 0;
  const down = percent < 0;
  return (
    <View className="mt-1 flex-row items-center gap-1">
      <Ionicons name={up ? 'trending-up' : down ? 'trending-down' : 'remove'} size={13} color={up ? colors.success : down ? colors.danger : colors['text-muted']} />
      <Text className={`text-[11px] font-semibold ${up ? 'text-success' : down ? 'text-danger' : 'text-text-muted'}`}>
        {up ? '+' : ''}
        {percent}% <Text className="font-normal text-text-muted">vs before</Text>
      </Text>
    </View>
  );
}
