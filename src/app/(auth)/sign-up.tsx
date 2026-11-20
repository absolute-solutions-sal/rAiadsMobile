// Create a viewer account on the authServer, optionally with an advertiser's code. The server validates everything.
import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { Button, Field, Notice, Screen, Title } from '@/components/ui';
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
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
      <Screen>
        <Title subtitle="You'll verify your identity once before watching.">Create your account</Title>
        {signUp.isError && Object.keys(errors).length === 0 ? <Notice message={errorMessage(signUp.error)} /> : null}
        <Field label="Email" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={email} onChangeText={setEmail} error={errors.email} />
        <Field label="Username" autoCapitalize="none" autoComplete="username-new" value={username} onChangeText={setUsername} error={errors.username} />
        <Field label="Password" secureTextEntry autoComplete="password-new" value={password} onChangeText={setPassword} error={errors.password} />
        <Field label="Confirm password" secureTextEntry autoComplete="password-new" value={confirm} onChangeText={setConfirm} error={errors.confirm_password} />
        <Field label="Advertiser code (optional)" autoCapitalize="characters" value={code} onChangeText={setCode} error={errors.join_code} hint="If an advertiser gave you a code, enter it here." />
        <Button
          loading={signUp.isPending}
          onPress={() => signUp.mutate({ email: email.trim(), username: username.trim(), password, confirm_password: confirm, join_code: code.trim() || undefined })}
        >
          Create account
        </Button>
        <View className="flex-row justify-center gap-1">
          <Text className="text-sm text-text-muted">Already have an account?</Text>
          <Link href="/" className="text-sm font-semibold text-primary">
            Sign in
          </Link>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
