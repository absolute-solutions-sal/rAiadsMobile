// Sign in with email or username. The authServer checks it (and its risk rules: VPN, device...).
import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { Button, Field, Logo, Notice, Screen } from '@/components/ui';
import { useSignIn } from '@/features/auth';
import { errorMessage, fieldErrors } from '@/lib/api';

export default function SignInScreen() {
  const signIn = useSignIn();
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
          {signIn.isError && Object.keys(errors).length === 0 ? <Notice message={errorMessage(signIn.error)} /> : null}
          <Field label="Email or username" icon="person-outline" autoCapitalize="none" autoComplete="username" value={identifier} onChangeText={setIdentifier} error={errors.identifier} />
          <Field label="Password" icon="lock-closed-outline" secureTextEntry autoComplete="password" value={password} onChangeText={setPassword} error={errors.password} />
          <Button loading={signIn.isPending} onPress={() => signIn.mutate({ identifier: identifier.trim(), password })}>
            Sign in
          </Button>
        </View>
        <View className="flex-row justify-center gap-1 pt-2">
          <Text className="text-sm text-text-muted">New here?</Text>
          <Link href="/sign-up" className="text-sm font-semibold text-primary">
            Create an account
          </Link>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
