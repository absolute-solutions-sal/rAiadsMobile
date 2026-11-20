// Who is signed in. Only the session state lives in Redux; server data (balance, ads...) lives in React Query.
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Viewer } from '@/types/api';

export type AuthStatus = 'restoring' | 'signedOut' | 'signedIn';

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
    signedOut(state) {
      state.status = 'signedOut';
      state.viewer = null;
    },
  },
});

export const { signedIn, signedOut } = authSlice.actions;
export default authSlice.reducer;
