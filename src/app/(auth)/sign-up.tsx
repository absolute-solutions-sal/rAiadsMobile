// Create a viewer account on the authServer, optionally with an advertiser's code. The server validates everything.
import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { Button, Field, Logo, Notice, Screen } from '@/components/ui';
import { useSignUp } from '@/features/auth';
import { errorMessage, fieldErrors } from '@/lib/api';

export default function SignUpScreen() {
  const signUp = useSignUp();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');
  const errors = fieldErrors(signUp.error);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-bg">
      <Screen>
        <View className="mb-2 mt-6 items-center">
          <Logo />
        </View>
        <View className="gap-4 rounded-2xl border border-border bg-surface p-5">
          <View className="gap-1">
            <Text className="text-xl font-bold text-text">Create your account</Text>
            <Text className="text-sm text-text-muted">You’ll verify your ID once before watching. One ID, one account.</Text>
          </View>
          {signUp.isError && Object.keys(errors).length === 0 ? <Notice message={errorMessage(signUp.error)} /> : null}
          <Field label="Email" icon="mail-outline" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={email} onChangeText={setEmail} error={errors.email} />
          <Field label="Username" icon="person-outline" autoCapitalize="none" autoComplete="username-new" value={username} onChangeText={setUsername} error={errors.username} />
          <Field label="Password" icon="lock-closed-outline" secureTextEntry autoComplete="password-new" value={password} onChangeText={setPassword} error={errors.password} />
          <Field label="Confirm password" icon="lock-closed-outline" secureTextEntry autoComplete="password-new" value={confirm} onChangeText={setConfirm} error={errors.confirm_password} />
          <Field
            label="Advertiser code (optional)"
            icon="pricetag-outline"
            autoCapitalize="characters"
            value={code}
            onChangeText={setCode}
            error={errors.join_code}
            hint="If an advertiser gave you a code, enter it here."
          />
          <Button
            variant="accent"
            loading={signUp.isPending}
            onPress={() => signUp.mutate({ email: email.trim(), username: username.trim(), password, confirm_password: confirm, join_code: code.trim() || undefined })}
          >
            Create account
          </Button>
        </View>
        <View className="flex-row justify-center gap-1 pt-2">
          <Text className="text-sm text-text-muted">Already have an account?</Text>
          <Link href="/" className="text-sm font-semibold text-primary">
            Sign in
          </Link>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
