import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import authService from '../services/authService';

/** The signed-in person's profile, exactly as the server sends it. */
export const loadProfile = createAsyncThunk('user/load', authService.getProfile);

const initialState = { profile: null, error: null };

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setProfile: (state, action) => { state.profile = action.payload; state.error = null; },
    clearUserData: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadProfile.pending, (state) => { state.error = null; })
      .addCase(loadProfile.fulfilled, (state, action) => { state.profile = action.payload; })
      .addCase(loadProfile.rejected, (state, action) => { state.error = action.error.message; });
  },
});

export const { setProfile, clearUserData } = userSlice.actions;
export default userSlice.reducer;
