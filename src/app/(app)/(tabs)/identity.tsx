// Identity: the server says how (`method`). "upload" (Didit switched off, Nov 2026): photos of the national ID or
// passport, approved by a person (IdentityUploadForm). "didit": ID + live selfie on Didit's page. The server decides
// the result; this screen only shows it. One ID = one account (the server refuses an ID or face that is
// already used by another account).
import { Text, View } from 'react-native';
import { Badge, Button, Card, IconChip, Loading, Notice, Screen, Title } from '@/components/ui';
import IdentityUploadForm from '@/components/IdentityUploadForm';
import { IDENTITY } from '@/components/viewerBits';
import { useIdentity, useIdentityCheck } from '@/features/identity';
import { errorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/format';

function Step({ n, text }: { n: number; text: string }) {
  return (
    <View className="flex-row items-start gap-3">
      <View className="size-6 items-center justify-center rounded-full bg-primary-soft">
        <Text className="text-xs font-bold text-primary">{n}</Text>
      </View>
      <Text className="flex-1 text-sm text-text">{text}</Text>
    </View>
  );
}

export default function IdentityScreen() {
  const { data, isPending, error, refetch, isRefetching } = useIdentity();
  const check = useIdentityCheck();
  const status = data?.verification?.status ?? 'not_submitted';

  return (
    <Screen refreshing={isRefetching} onRefresh={() => void refetch()}>
      <Title subtitle="Every viewer is verified once before watching ads.">Identity</Title>
      {isPending ? (
        <Loading label="Loading…" />
      ) : error ? (
        <Notice message={errorMessage(error)} />
      ) : (
        <>
          <Card title="Your status" right={<Badge tone={IDENTITY[status].tone}>{IDENTITY[status].label}</Badge>}>
            {status === 'approved' ? (
              <View className="flex-row items-center gap-3">
                <IconChip icon="shield-checkmark" tone="success" size="lg" />
                <Text className="flex-1 text-sm text-text">You’re verified{data.verification?.reviewed_at ? ` since ${formatDateTime(data.verification.reviewed_at)}` : ''}. Nothing else to do.</Text>
              </View>
            ) : status === 'pending' ? (
              <Text className="text-sm text-text">Your ID is being reviewed by a person. You’ll be able to watch as soon as it’s approved. Pull down to refresh.</Text>
            ) : status === 'rejected' ? (
              <Text className="text-sm text-text">Your identity was rejected, so this account can’t watch ads.</Text>
            ) : status === 'reupload_requested' ? (
              <Text className="text-sm text-text">Your last check didn’t pass. Please send your ID again.</Text>
            ) : (
              <Text className="text-sm text-text">You haven’t verified your identity yet.</Text>
            )}
            {data.verification?.admin_message && status !== 'approved' ? (
              <View className="mt-3">
                <Notice tone={status === 'rejected' ? 'danger' : 'warning'} message={data.verification.admin_message} />
              </View>
            ) : null}
          </Card>

          {data.can_submit ? (
            data.method === 'didit' ? (
              <Card title={data.check ? 'Continue your check' : 'Verify now'}>
                <View className="gap-3">
                  <Step n={1} text="Have your national ID card or passport with you." />
                  <Step n={2} text="Photograph your ID: both sides of an ID card, or the photo page of a passport." />
                  <Step n={3} text="Take a short live selfie so we know it's really you." />
                  <Text className="text-xs text-text-muted">
                    {data.provider_note ?? 'Your ID is checked by Didit, our verification partner.'} One ID can only be used by one rAiads account.
                  </Text>
                  {check.isError ? <Notice message={errorMessage(check.error)} /> : null}
                  {check.data === 'closed' ? <Notice tone="info" message="Closed before the end. Your result shows here once the check is done; pull down to refresh." /> : null}
                  <Button variant="accent" icon="id-card" loading={check.isPending} onPress={() => check.mutate()}>
                    {data.check ? 'Continue the check' : 'Start the check'}
                  </Button>
                </View>
              </Card>
            ) : (
              <IdentityUploadForm identity={data} />
            )
          ) : null}
        </>
      )}
    </Screen>
  );
}
