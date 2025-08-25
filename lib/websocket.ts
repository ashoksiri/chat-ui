import { useEffect, useRef, useState, useCallback } from 'react'
import { Message, User } from './api'

export interface WebSocketMessage {
  type: string
  [key: string]: any
}

export interface WebSocketHook {
  socket: WebSocket | null
  isConnected: boolean
  sendMessage: (message: any) => void
  lastMessage: WebSocketMessage | null
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error'
}

export function useWebSocket(roomId: string | null, token: string | null): WebSocketHook {
  const [socket, setSocket] = useState<WebSocket | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null)
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected')
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const reconnectAttemptsRef = useRef(0)
  const maxReconnectAttempts = 5

  const connect = useCallback(() => {
    if (!roomId || !token) return

    setConnectionStatus('connecting')
    
    const wsUrl = `${process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8000'}/ws/chat/${roomId}/?token=${token}`
    const ws = new WebSocket(wsUrl)

    ws.onopen = () => {
      console.log('WebSocket connected to room:', roomId)
      setIsConnected(true)
      setConnectionStatus('connected')
      setSocket(ws)
      reconnectAttemptsRef.current = 0
    }

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data)
        setLastMessage(message)
      } catch (error) {
        console.error('Error parsing WebSocket message:', error)
      }
    }

    ws.onclose = (event) => {
      console.log('WebSocket disconnected:', event.code, event.reason)
      setIsConnected(false)
      setSocket(null)
      
      if (event.code !== 1000 && reconnectAttemptsRef.current < maxReconnectAttempts) {
        setConnectionStatus('connecting')
        reconnectAttemptsRef.current++
        const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000)
        
        reconnectTimeoutRef.current = setTimeout(() => {
          connect()
        }, delay)
      } else {
        setConnectionStatus('disconnected')
      }
    }

    ws.onerror = (error) => {
      console.error('WebSocket error:', error)
      setConnectionStatus('error')
    }

    return ws
  }, [roomId, token])

  useEffect(() => {
    if (roomId && token) {
      const ws = connect()
      
      return () => {
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current)
        }
        if (ws) {
          ws.close(1000, 'Component unmounting')
        }
      }
    }
  }, [connect, roomId, token])

  const sendMessage = useCallback((message: any) => {
    if (socket && isConnected) {
      try {
        socket.send(JSON.stringify(message))
      } catch (error) {
        console.error('Error sending WebSocket message:', error)
      }
    }
  }, [socket, isConnected])

  return {
    socket,
    isConnected,
    sendMessage,
    lastMessage,
    connectionStatus,
  }
}

// Typing management hook
export function useTyping(sendMessage: (message: any) => void, delay = 2000) {
  const [isTyping, setIsTyping] = useState(false)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const startTyping = useCallback(() => {
    if (!isTyping) {
      setIsTyping(true)
      sendMessage({ type: 'typing_start' })
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false)
      sendMessage({ type: 'typing_stop' })
    }, delay)
  }, [isTyping, sendMessage, delay])

  const stopTyping = useCallback(() => {
    if (isTyping) {
      setIsTyping(false)
      sendMessage({ type: 'typing_stop' })
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
      typingTimeoutRef.current = null
    }
  }, [isTyping, sendMessage])

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
    }
  }, [])

  return { isTyping, startTyping, stopTyping }
}