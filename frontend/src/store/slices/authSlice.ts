import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "@/utils/api";

interface UserProfile {
  id:                string;
  email:             string;
  fullName:          string;
  username:          string;
  role:              string;
  profilePictureUrl: string | null;
  preferredLanguage: string;
  isEmailVerified:   boolean;
}

interface AuthState {
  user:        UserProfile | null;
  accessToken: string | null;
  loading:     boolean;
  error:       string | null;
}

const initialState: AuthState = {
  user:        null,
  accessToken: null,
  loading:     false,
  error:       null,
};

export const login = createAsyncThunk("auth/login", async (
  creds: { email: string; password: string },
  { rejectWithValue }
) => {
  try {
    const { data } = await api.post("/auth/login", creds);
    return data;
  } catch (e: any) {
    return rejectWithValue(e.response?.data?.error ?? "Login failed");
  }
});

export const register = createAsyncThunk("auth/register", async (
  dto: { fullName: string; email: string; username: string; password: string; language?: string },
  { rejectWithValue }
) => {
  try {
    const { data } = await api.post("/auth/register", dto);
    return data;
  } catch (e: any) {
    return rejectWithValue(e.response?.data?.error ?? "Registration failed");
  }
});

export const logout = createAsyncThunk("auth/logout", async () => {
  await api.post("/auth/logout").catch(() => {});
});

export const fetchProfile = createAsyncThunk("auth/profile", async () => {
  const { data } = await api.get("/auth/me");
  return data;
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setToken: (state, action) => {
      state.accessToken = action.payload;
    },
    clearAuth: (state) => {
      state.user        = null;
      state.accessToken = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error   = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading     = false;
        state.user        = action.payload.data.user;
        state.accessToken = action.payload.data.accessToken;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error   = action.payload as string;
      })
      .addCase(register.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(register.fulfilled, (state, action) => {
        state.loading     = false;
        state.user        = action.payload.data.user;
        state.accessToken = action.payload.data.accessToken;
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.error   = action.payload as string;
      })
      .addCase(logout.fulfilled, (state) => {
        state.user        = null;
        state.accessToken = null;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const { setToken, clearAuth } = authSlice.actions;
export default authSlice.reducer;
