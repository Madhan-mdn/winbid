import { io } from 'socket.io-client'

const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')
const SOCKET_URL = /^https?:\/\//i.test(API_URL)
  ? API_URL.replace(/\/api$/i, '')
  : undefined

let socket = null
let activeToken = null

export function connectSocket(token = null) {
  // Reuse connection if token hasn't changed
  if (socket && activeToken === token) {
    return socket
  }

  if (socket) {
    socket.disconnect()
    socket = null
  }

  activeToken = token
  socket = io(SOCKET_URL, {
    auth: token ? { token } : {},
    transports: ['websocket', 'polling'],
    withCredentials: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  })

  return socket
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
    activeToken = null
  }
}
