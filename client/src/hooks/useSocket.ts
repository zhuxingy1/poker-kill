import { useEffect, useState } from 'react'
import { io, Socket } from 'socket.io-client'

function getServerUrl(): string {
  // When served by the game server (production), use same origin
  if (!import.meta.env.DEV) {
    return window.location.origin
  }
  // Development: use env var or default
  return import.meta.env.VITE_SERVER_URL || 'http://localhost:3001'
}

export function useSocket() {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const s = io(getServerUrl())
    s.on('connect', () => setConnected(true))
    s.on('disconnect', () => setConnected(false))
    setSocket(s)

    return () => {
      s.disconnect()
    }
  }, [])

  return { socket, connected }
}
