import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import api from '../services/api'

const TOKEN_KEY = 'winbid_token'

function getErrorMessage(error, fallback) {
  return error.response?.data?.message || fallback
}

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await api.post('/auth/register', payload)
      const { user, token } = response.data.data
      localStorage.setItem(TOKEN_KEY, token)
      return { user, token }
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Registration failed.'))
    }
  }
)

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await api.post('/auth/login', payload)
      const { user, token } = response.data.data
      localStorage.setItem(TOKEN_KEY, token)
      return { user, token }
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Login failed.'))
    }
  }
)

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/auth/me')
      return response.data.data.user
    } catch (error) {
      localStorage.removeItem(TOKEN_KEY)
      return rejectWithValue(getErrorMessage(error, 'Session expired.'))
    }
  }
)

export const updateProfile = createAsyncThunk(
  'auth/updateProfile',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await api.patch('/auth/me', payload)
      return response.data.data.user
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Unable to update profile.'))
    }
  }
)

const initialToken = localStorage.getItem(TOKEN_KEY)

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    token: initialToken,
    loading: false,
    initializing: Boolean(initialToken),
    error: null,
  },
  reducers: {
    logout(state) {
      localStorage.removeItem(TOKEN_KEY)
      state.user = null
      state.token = null
      state.error = null
      state.initializing = false
    },
    clearAuthError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Register
      .addCase(registerUser.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false
        state.user = action.payload.user
        state.token = action.payload.token
        state.initializing = false
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false
        state.user = action.payload.user
        state.token = action.payload.token
        state.initializing = false
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Fetch Current User (on refresh)
      .addCase(fetchCurrentUser.pending, (state) => {
        state.initializing = true
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.initializing = false
        state.user = action.payload
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.initializing = false
        state.user = null
        state.token = null
      })
      // Update Profile
      .addCase(updateProfile.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.loading = false
        state.user = action.payload
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const { logout, clearAuthError } = authSlice.actions
export default authSlice.reducer