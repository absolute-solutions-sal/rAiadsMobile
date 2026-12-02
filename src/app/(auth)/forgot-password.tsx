// Forgot password (2026-12-01): a code by SMS on the account's verified mobile number, then a new password. The
// authServer checks everything and never says whether an account exists (POST /api/auth/password/forgot and /reset).
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import BackHeader from '@/components/BackHeader';
import { Button, Field, Notice, PasswordField, Screen } from '@/components/ui';
import { authApi, errorMessage, fieldErrors } from '@/lib/api';

export default function ForgotPasswordScreen() {
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const ask = useMutation({ mutationFn: () => authApi.post<{ message: string }>('/api/auth/password/forgot', { identifier: identifier.trim() }) });
  const reset = useMutation({
    mutationFn: () =>
      authApi.post<{ message: string }>('/api/auth/password/reset', { identifier: identifier.trim(), phone_code: code, password, confirm_password: confirm }),
  });
  const askErrors = fieldErrors(ask.error);
  const errors = fieldErrors(reset.error);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-bg">
      <Screen>
        <BackHeader title="Forgot your password?" subtitle="We send a code by SMS to the mobile number on your account." />
        <View className="gap-4 rounded-2xl border border-border bg-surface p-5">
          {reset.isSuccess ? (
            <>
              <Notice tone="success" message={reset.data.message} />
              <Button onPress={() => router.replace('/')}>Go to sign in</Button>
            </>
          ) : !ask.isSuccess ? (
            <>
              {ask.isError && Object.keys(askErrors).length === 0 ? <Notice message={errorMessage(ask.error)} /> : null}
              <Field
                label="Email, username or mobile number"
                icon="person-outline"
                autoCapitalize="none"
                autoComplete="username"
                value={identifier}
                onChangeText={setIdentifier}
                error={askErrors.identifier}
              />
              <Button icon="chatbubble-ellipses-outline" loading={ask.isPending} disabled={!identifier.trim()} onPress={() => ask.mutate()}>
                Send me a code
              </Button>
            </>
          ) : (
            <>
              <Notice tone="info" message={ask.data.message} />
              {reset.isError && Object.keys(errors).length === 0 ? <Notice message={errorMessage(reset.error)} /> : null}
              <Field
                label="SMS code"
                icon="keypad-outline"
                keyboardType="number-pad"
                autoComplete="sms-otp"
                textContentType="oneTimeCode"
                maxLength={6}
                placeholder="6 digits"
                value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
                error={errors.phone_code}
              />
              <PasswordField label="New password" autoComplete="new-password" value={password} onChangeText={setPassword} error={errors.password} hint="At least 8 characters." />
              <PasswordField label="Confirm new password" autoComplete="new-password" value={confirm} onChangeText={setConfirm} error={errors.confirm_password} />
              <Button loading={reset.isPending} onPress={() => reset.mutate()}>
                Set my new password
              </Button>
              <Text onPress={() => ask.reset()} className="text-center text-sm font-semibold text-primary">
                Didn&apos;t get it? Ask for a new code
              </Text>
            </>
          )}
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
