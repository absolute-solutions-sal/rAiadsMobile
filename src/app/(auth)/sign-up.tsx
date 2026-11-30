// Create a viewer account on the authServer, optionally with an advertiser's code. The server validates everything
// (one email, one username, ONE MOBILE NUMBER per account) and refuses a phone that already has a verified account
// (only new people sign up; the screen then shows why instead of the form). When it refuses a field the screen scrolls
// back up and says so, because the field may be below the fold.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, type ScrollView, Text, View } from 'react-native';
import PhoneCodeField from '@/components/PhoneCodeField';
import { Button, Field, Loading, Logo, Notice, PasswordField, Screen } from '@/components/ui';
import { useSignUp, useSignUpCheck } from '@/features/auth';
import { ApiError, errorMessage, fieldErrors } from '@/lib/api';
import { useTheme } from '@/theme/ThemeProvider';

function Section({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <View className="gap-4 rounded-2xl border border-border bg-surface p-5">
      <View className="flex-row items-center gap-3">
        <View className="size-7 items-center justify-center rounded-full bg-primary-soft">
          <Text className="text-xs font-bold text-primary">{step}</Text>
        </View>
        <Text className="text-base font-semibold text-text">{title}</Text>
      </View>
      {children}
    </View>
  );
}

const goToSignIn = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function SignUpScreen() {
  const check = useSignUpCheck();
  const signUp = useSignUp();
  const { colors } = useTheme();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneCode, setPhoneCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const errors = fieldErrors(signUp.error);
  const errorCount = Object.keys(errors).length;
  const codeOpen = showCode || Boolean(errors.join_code); // a wrong code opens its field
  // The server refused this phone at sign-up (it may not have known before the check)
  const refusedPhone = signUp.error instanceof ApiError && signUp.error.code === 'SIGN_UP_NOT_ALLOWED';
  const blockedMessage = refusedPhone ? errorMessage(signUp.error) : check.data && !check.data.can_sign_up ? check.data.message : null;

  // A refusal: back to the top, where the summary is
  useEffect(() => {
    if (signUp.isError) scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [signUp.isError, signUp.error]);

  const submit = () =>
    signUp.mutate({
      email: email.trim(),
      username: username.trim(),
      phone_number: phone.trim(),
      phone_code: phoneCode,
      password,
      confirm_password: confirm,
      join_code: code.trim() || undefined,
    });

  const header = (
    <>
      <View className="flex-row items-center justify-between pt-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Back to sign in" hitSlop={10} onPress={goToSignIn} className="size-10 items-center justify-center rounded-full bg-surface-muted active:opacity-70">
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <Logo />
        <View className="size-10" />
      </View>
      <View className="gap-1.5 pt-2">
        <Text className="text-[28px] font-bold leading-9 tracking-tight text-text">Create your account</Text>
        <Text className="text-sm leading-5 text-text-muted">Watch short ads, earn points, cash them out. It takes a minute.</Text>
      </View>
    </>
  );

  if (check.isPending) {
    return (
      <Screen>
        {header}
        <Loading label="One moment…" />
      </Screen>
    );
  }

  if (blockedMessage) {
    return (
      <Screen>
        {header}
        <View className="items-center gap-3 rounded-2xl border border-border bg-surface p-6">
          <View className="size-14 items-center justify-center rounded-2xl bg-primary-soft">
            <Ionicons name="shield-checkmark" size={28} color={colors.primary} />
          </View>
          <Text className="text-center text-base font-semibold text-text">You already have an account</Text>
          <Text className="text-center text-sm leading-5 text-text-muted">{blockedMessage}</Text>
        </View>
        <Button icon="log-in-outline" onPress={goToSignIn}>
          Go to sign in
        </Button>
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 bg-bg">
      <Screen scrollRef={scrollRef}>
        {header}

        <View className="flex-row items-start gap-3 rounded-2xl bg-primary-soft p-4">
          <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
          <Text className="flex-1 text-sm leading-5 text-primary">
            One person, one account: each ID and each mobile number can only be used once. You’ll verify your ID before watching.
          </Text>
        </View>

        {signUp.isError ? (
          <Notice message={errorCount > 0 ? (errorCount === 1 ? `Check this: ${Object.values(errors)[0]}` : 'Please fix the fields marked in red below.') : errorMessage(signUp.error)} />
        ) : null}

        <Section step={1} title="About you">
          <Field
            label="Username"
            icon="person-outline"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username-new"
            placeholder="your_name"
            value={username}
            onChangeText={setUsername}
            error={errors.username}
            hint="Letters, numbers and _ (3 to 50)."
          />
          <Field
            label="Email"
            icon="mail-outline"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            error={errors.email}
          />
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
          <PhoneCodeField phone={phone} code={phoneCode} onCodeChange={setPhoneCode} error={errors.phone_code} />
        </Section>

        <Section step={2} title="Password">
          <PasswordField label="Password" autoComplete="password-new" value={password} onChangeText={setPassword} error={errors.password} hint="At least 8 characters." />
          <PasswordField label="Confirm password" autoComplete="password-new" value={confirm} onChangeText={setConfirm} error={errors.confirm_password} />
        </Section>

        {codeOpen ? (
          <Section step={3} title="Advertiser code (optional)">
            <Field
              label="Code"
              icon="pricetag-outline"
              autoCapitalize="characters"
              autoCorrect={false}
              value={code}
              onChangeText={setCode}
              error={errors.join_code}
              hint="Only if an advertiser gave you one."
            />
          </Section>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => setShowCode(true)} className="flex-row items-center justify-center gap-2 py-1 active:opacity-70">
            <Ionicons name="pricetag-outline" size={16} color={colors.primary} />
            <Text className="text-sm font-semibold text-primary">I have an advertiser code</Text>
          </Pressable>
        )}

        <Button variant="accent" icon="person-add" loading={signUp.isPending} onPress={submit}>
          Create account
        </Button>

        <View className="items-center gap-2 pt-1">
          <Text className="text-sm text-text-muted">Already have an account?</Text>
          <View className="w-full">
            <Button variant="secondary" icon="log-in-outline" onPress={goToSignIn}>
              Sign in
            </Button>
          </View>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
