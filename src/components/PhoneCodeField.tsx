// The SMS code that proves a mobile number (sign-up). "Send code" asks the authServer to text a 6-digit code to
// `phone`; the viewer types it. The server checks everything (format, one number per account, how often codes go out).
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Field } from '@/components/ui';
import { authApi, errorMessage, fieldErrors } from '@/lib/api';

interface SendCodeAnswer {
  message: string;
  expires_in: number;
  resend_in: number;
  test_mode: boolean;
}

// signedIn: the viewer is signed in (adding a number to their account) -> /api/account/phone/send-code
export default function PhoneCodeField({
  phone,
  code,
  onCodeChange,
  error,
  signedIn = false,
}: {
  phone: string;
  code: string;
  onCodeChange: (v: string) => void;
  error?: string;
  signedIn?: boolean;
}) {
  const send = useMutation({
    mutationFn: () =>
      signedIn
        ? authApi.postAuthed<SendCodeAnswer>('/api/account/phone/send-code', { phone_number: phone.trim() })
        : authApi.post<SendCodeAnswer>('/api/auth/phone/send-code', { phone_number: phone.trim() }),
  });
  const [waitUntil, setWaitUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const wait = Math.max(0, Math.ceil((waitUntil - now) / 1000));

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [wait]);

  const sendErrors = fieldErrors(send.error);
  const sendError = send.isError ? (sendErrors.phone_number ?? sendErrors.phone_code ?? errorMessage(send.error)) : undefined;
  const hint = send.isSuccess
    ? send.data.test_mode
      ? 'Test mode: the code is printed in the authServer console.'
      : 'We sent you an SMS. The code works for 10 minutes.'
    : 'Tap "Send code" to get it by SMS.';

  return (
    <View className="gap-3">
      <Button
        variant="secondary"
        icon="chatbubble-ellipses-outline"
        loading={send.isPending}
        disabled={!phone.trim() || wait > 0}
        onPress={() =>
          send.mutate(undefined, {
            onSuccess: (data) => {
              setNow(Date.now());
              setWaitUntil(Date.now() + data.resend_in * 1000);
            },
          })
        }
      >
        {wait > 0 ? `Send again in ${wait}s` : send.isSuccess ? 'Send the code again' : 'Send code'}
      </Button>
      <Field
        label="SMS code"
        icon="keypad-outline"
        keyboardType="number-pad"
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
        maxLength={6}
        placeholder="6 digits"
        value={code}
        onChangeText={(v) => onCodeChange(v.replace(/\D/g, '').slice(0, 6))}
        error={error ?? sendError}
        hint={hint}
      />
      {send.isSuccess && !error && !sendError ? <Text className="text-xs text-success">Code sent to {phone.trim()}</Text> : null}
    </View>
  );
}
