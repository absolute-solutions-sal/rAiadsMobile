// Sign in with email or username. The authServer checks it (and its risk rules: VPN, device...).
// "Create an account" shows only when the authServer says this phone may sign up (no verified account on it yet).
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { Button, Field, Logo, Notice, PasswordField, Screen } from '@/components/ui';
import { useSignIn, useSignUpCheck } from '@/features/auth';
import { errorMessage, fieldErrors } from '@/lib/api';
import { CONFIG_PROBLEM } from '@/lib/config';

export default function SignInScreen() {
  const signIn = useSignIn();
  const signUpCheck = useSignUpCheck();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const errors = fieldErrors(signIn.error);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-bg">
      <Screen>
        <View className="mb-4 mt-10 items-center gap-3">
          <Logo size="lg" />
          <Text className="text-center text-sm text-text-muted">Watch short ads, earn points, cash them out.</Text>
        </View>
        <View className="gap-4 rounded-2xl border border-border bg-surface p-5">
          <View className="gap-1">
            <Text className="text-xl font-bold text-text">Welcome back</Text>
            <Text className="text-sm text-text-muted">Sign in to keep earning.</Text>
          </View>
          {CONFIG_PROBLEM ? <Notice message={CONFIG_PROBLEM} /> : null}
          {signIn.isError && Object.keys(errors).length === 0 ? <Notice message={errorMessage(signIn.error)} /> : null}
          <Field label="Email or username" icon="person-outline" autoCapitalize="none" autoComplete="username" value={identifier} onChangeText={setIdentifier} error={errors.identifier} />
          <PasswordField label="Password" autoComplete="password" value={password} onChangeText={setPassword} error={errors.password} />
          <Text onPress={() => router.push('/forgot-password')} className="-mt-1 self-end text-sm font-semibold text-primary">
            Forgot password?
          </Text>
          <Button loading={signIn.isPending} disabled={Boolean(CONFIG_PROBLEM)} onPress={() => signIn.mutate({ identifier: identifier.trim(), password })}>
            Sign in
          </Button>
        </View>
        {signUpCheck.data?.can_sign_up ? (
          <View className="gap-2 pt-2">
            <Text className="text-center text-sm text-text-muted">New here?</Text>
            <Button variant="secondary" icon="person-add-outline" onPress={() => router.push('/sign-up')}>
              Create an account
            </Button>
          </View>
        ) : signUpCheck.data?.message ? (
          <Notice tone="info" message={signUpCheck.data.message} />
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}
