// The viewer's appearance choice: follow the phone, or always light / dark (like the website's theme button)
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ThemeChoice = 'system' | 'light' | 'dark';

const uiSlice = createSlice({
  name: 'ui',
  initialState: { theme: 'system' as ThemeChoice },
  reducers: {
    themeChosen(state, action: PayloadAction<ThemeChoice>) {
      state.theme = action.payload;
    },
  },
});

export const { themeChosen } = uiSlice.actions;
export default uiSlice.reducer;
