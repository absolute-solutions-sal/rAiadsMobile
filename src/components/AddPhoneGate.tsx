// Shown instead of the tabs while the signed-in viewer has no VERIFIED mobile number (product owner, 2026-11-30: every
// viewer adds one, including accounts made before the rule). Number + SMS code -> POST /api/account/phone (authServer).
// The server is what really enforces it: watching ads answers blocked_reason "phone" until the number is verified.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import PhoneCodeField from '@/components/PhoneCodeField';
import { Button, Field, Logo, Notice, Screen } from '@/components/ui';
import { useAddPhone, useSignOut } from '@/features/auth';
import { errorMessage, fieldErrors } from '@/lib/api';
import { useAppSelector } from '@/store';
import { useTheme } from '@/theme/ThemeProvider';

export default function AddPhoneGate() {
  const viewer = useAppSelector((s) => s.auth.viewer);
  const { colors } = useTheme();
  const addPhone = useAddPhone();
  const signOut = useSignOut();
  const [phone, setPhone] = useState(viewer?.phone_number ?? '');
  const [code, setCode] = useState('');
  const errors = fieldErrors(addPhone.error);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 bg-bg">
      <Screen>
        <View className="mb-2 mt-6 items-center">
          <Logo />
        </View>
        <View className="items-center gap-3 rounded-2xl border border-border bg-surface p-6">
          <View className="size-14 items-center justify-center rounded-2xl bg-primary-soft">
            <Ionicons name="phone-portrait-outline" size={28} color={colors.primary} />
          </View>
          <Text className="text-center text-xl font-bold text-text">Add your mobile number</Text>
          <Text className="text-center text-sm leading-5 text-text-muted">
            {viewer?.username ? `Hi ${viewer.username}! ` : ''}Every rAiads account now needs a verified mobile number before watching ads. One number per
            account, checked with a code we text you.
          </Text>
        </View>

        {addPhone.isError && Object.keys(errors).length === 0 ? <Notice message={errorMessage(addPhone.error)} /> : null}

        <View className="gap-4 rounded-2xl border border-border bg-surface p-5">
          <Field
            label="Mobile number"
            icon="call-outline"
            keyboardType="phone-pad"
            autoComplete="tel"
            placeholder="+961 3 123 456"
            value={phone}
            onChangeText={setPhone}
            error={errors.phone_number}
            hint="Start with + and your country code (Lebanon: +961)."
          />
          <PhoneCodeField phone={phone} code={code} onCodeChange={setCode} error={errors.phone_code} signedIn />
          <Button variant="accent" icon="checkmark-circle" loading={addPhone.isPending} onPress={() => addPhone.mutate({ phone_number: phone.trim(), phone_code: code })}>
            Verify and continue
          </Button>
        </View>

        <Button variant="ghost" icon="log-out-outline" onPress={() => void signOut()}>
          Sign out
        </Button>
      </Screen>
    </KeyboardAvoidingView>
  );
}
