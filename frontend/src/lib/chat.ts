import { Client } from '@stomp/stompjs'
import { useCallback, useEffect, useRef, useState } from 'react'
import { API_BASE, api, tokenStore, type ChatMessage } from './api'

function wsUrl(): string {
  if (API_BASE) return API_BASE.replace(/^http/, 'ws') + '/ws'
  return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`
}

/** Historial por REST + mensajes nuevos por STOMP/WebSocket. */
export function useCourseChat(courseId: number) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const client = useRef<Client | null>(null)

  useEffect(() => {
    let cancelled = false
    api.messages(courseId).then(m => { if (!cancelled) setMessages(m) }).catch(e => setError(e.message))

    const c = new Client({
      brokerURL: wsUrl(),
      connectHeaders: { Authorization: `Bearer ${tokenStore.get() ?? ''}` },
      reconnectDelay: 3000,
      onConnect: () => {
        setConnected(true)
        setError(null)
        c.subscribe(`/topic/courses/${courseId}/chat`, frame => {
          const msg: ChatMessage = JSON.parse(frame.body)
          setMessages(prev => (prev.some(p => p.id === msg.id) ? prev : [...prev, msg]))
        })
      },
      onWebSocketClose: () => setConnected(false),
      onStompError: f => setError(f.headers['message'] ?? 'Error de chat'),
    })
    c.activate()
    client.current = c
    return () => { cancelled = true; setConnected(false); void c.deactivate() }
  }, [courseId])

  const send = useCallback((content: string) => {
    const text = content.trim()
    if (!text || !client.current?.connected) return false
    client.current.publish({ destination: `/app/courses/${courseId}/chat`, body: JSON.stringify({ content: text }) })
    return true
  }, [courseId])

  return { messages, connected, error, send }
}
