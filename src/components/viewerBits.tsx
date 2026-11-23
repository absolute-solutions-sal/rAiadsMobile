// Small pieces shared by the viewer screens (payment badge, a views list row, identity status labels)
import { Text, View } from 'react-native';
import { formatDateTime, formatPoints } from '@/lib/format';
import type { IdentityStatus, ViewPaymentStatus } from '@/types/api';
import { Badge } from './ui';

const PAYMENT = {
  paid: { tone: 'success', label: 'Paid' },
  waiting: { tone: 'warning', label: 'Held for review' },
  rejected: { tone: 'danger', label: 'Not paid' },
} as const;

export function PaymentBadge({ status }: { status: ViewPaymentStatus }) {
  return <Badge tone={PAYMENT[status].tone}>{PAYMENT[status].label}</Badge>;
}

export function ViewRow({ title, company, at, points, status }: { title: string; company: string; at: string; points: string; status: ViewPaymentStatus }) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <View className="flex-1">
        <Text numberOfLines={1} className="font-medium text-text">
          {title}
        </Text>
        <Text className="text-xs text-text-muted">
          {company} · {formatDateTime(at)}
        </Text>
      </View>
      <View className="items-end gap-1">
        <Text className="font-semibold text-text">{formatPoints(points)}</Text>
        <PaymentBadge status={status} />
      </View>
    </View>
  );
}

export const IDENTITY: Record<IdentityStatus, { label: string; tone: 'neutral' | 'success' | 'warning' | 'danger' }> = {
  not_submitted: { label: 'Not verified', tone: 'neutral' },
  pending: { label: 'Being reviewed', tone: 'warning' },
  approved: { label: 'Verified', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
  reupload_requested: { label: 'Check again', tone: 'warning' },
};
