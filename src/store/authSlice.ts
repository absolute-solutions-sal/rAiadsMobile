// Who is signed in. Only the session state lives in Redux; server data (balance, ads...) lives in React Query.
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Viewer } from '@/types/api';

// offline: a saved login exists but the servers couldn't be reached at start (the login is kept; "Try again")
export type AuthStatus = 'restoring' | 'offline' | 'signedOut' | 'signedIn';

interface AuthState {
  status: AuthStatus;
  viewer: Viewer | null;
}

const initialState: AuthState = { status: 'restoring', viewer: null };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    signedIn(state, action: PayloadAction<Viewer>) {
      state.status = 'signedIn';
      state.viewer = action.payload;
    },
    restoring(state) {
      state.status = 'restoring';
    },
    offline(state) {
      state.status = 'offline';
    },
    signedOut(state) {
      state.status = 'signedOut';
      state.viewer = null;
    },
  },
});

export const { signedIn, signedOut, restoring, offline } = authSlice.actions;
export default authSlice.reducer;
