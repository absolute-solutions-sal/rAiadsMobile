// The viewer's account, the app's appearance (like the website's theme button), the privacy policy, signing out and
// deleting the account (Google Play rule, 2026-11-30)
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Button, Card, Notice, PasswordField, Screen, Segmented, Title } from '@/components/ui';
import { useRequestDeletion, useSignOut } from '@/features/auth';
import { errorMessage, fieldErrors } from '@/lib/api';
import { PRIVACY_POLICY_URL } from '@/lib/config';
import { signedOut } from '@/store/authSlice';
import { formatDateTime } from '@/lib/format';
import { useAppDispatch, useAppSelector } from '@/store';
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
        <Row
          label="Mobile number"
          value={viewer?.phone_number ? `${viewer.phone_number}${viewer.phone_verified ? ' ✓' : ' (not verified)'}` : 'Not added yet'}
        />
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
      <Button variant="secondary" icon="swap-vertical" onPress={() => router.push('/transactions')}>
        My transactions
      </Button>
      <Button variant="secondary" icon="notifications-outline" onPress={() => router.push('/notifications')}>
        Notifications
      </Button>
      {PRIVACY_POLICY_URL ? (
        <Button variant="ghost" icon="document-text-outline" onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL)}>
          Privacy policy
        </Button>
      ) : null}
      <Button variant="secondary" icon="log-out-outline" onPress={() => void signOut()}>
        Sign out
      </Button>
      <DeleteAccount />
    </Screen>
  );
}

// Asks twice (the password, then a yes / no) before the request goes out
function DeleteAccount() {
  const remove = useRequestDeletion();
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const errors = fieldErrors(remove.error);

  const send = () =>
    remove.mutate(password, {
      onSuccess: ({ message }) =>
        Alert.alert('Account deletion requested', message, [{ text: 'OK', onPress: () => dispatch(signedOut()) }], { cancelable: false }),
    });
  const confirm = () =>
    Alert.alert('Delete your account?', "Your login, ID photos and personal details will be deleted. Points you haven't cashed out are lost.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: send },
    ]);

  if (!open) {
    return (
      <Button variant="ghost" icon="trash-outline" onPress={() => setOpen(true)}>
        Delete my account
      </Button>
    );
  }
  return (
    <Card title="Delete my account" subtitle="Your account is locked right away and deleted soon after by rAiads, with your ID photos and personal details.">
      <View className="gap-3">
        {remove.isError && Object.keys(errors).length === 0 ? <Notice message={errorMessage(remove.error)} /> : null}
        <PasswordField label="Your password" autoComplete="password" value={password} onChangeText={setPassword} error={errors.password} />
        <Button variant="danger" icon="trash-outline" loading={remove.isPending} disabled={!password} onPress={confirm}>
          Delete my account
        </Button>
        <Button variant="ghost" onPress={() => setOpen(false)}>
          Cancel
        </Button>
      </View>
    </Card>
  );
}
