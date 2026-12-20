import axios from 'axios'

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, ''),
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Automatically attach the JWT Bearer token to every request if present
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('winbid_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Clear expired/invalid sessions automatically without masking login/register errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const isAuthAttempt =
      url.includes('/auth/login') || url.includes('/auth/register')

    if (status === 401 && !isAuthAttempt && localStorage.getItem('winbid_token')) {
      localStorage.removeItem('winbid_token')
      window.dispatchEvent(new Event('winbid:unauthorized'))
    }

    return Promise.reject(error)
  }
)

export default api
