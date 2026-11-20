import { Stack } from 'expo-router';

// Signed-in viewers: only the ads screen for now (product owner's rule: sign in, sign up and view ads)
export default function AppLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
