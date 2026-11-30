// Fresh data on a phone. React Query's "refetch on focus" only knows browser windows, so:
// - setupAppFocus(): coming back to the app counts as focus (stale queries reload);
// - useRefreshOnFocus(refetch): opening a tab again reloads it (tabs stay mounted, so they never "mount" again).
import { focusManager } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { AppState, Platform } from 'react-native';

export function setupAppFocus() {
  if (Platform.OS === 'web') return; // the browser already tells React Query
  focusManager.setEventListener((handleFocus) => {
    const sub = AppState.addEventListener('change', (state) => handleFocus(state === 'active'));
    return () => sub.remove();
  });
}

export function useRefreshOnFocus(refetch: () => unknown) {
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false; // the first open already loads
        return;
      }
      void refetch();
    }, [refetch]),
  );
}
