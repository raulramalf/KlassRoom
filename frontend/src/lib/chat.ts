import { Client } from '@stomp/stompjs'
import { useCallback, useEffect, useRef, useState } from 'react'
import { API_BASE, api, tokenStore, type ChatEvent, type ChatMessage } from './api'

export function wsUrl(): string {
  if (API_BASE) return API_BASE.replace(/^http/, 'ws') + '/ws'
  return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`
}

/** Historial por REST + eventos en vivo por STOMP: mensajes, ediciones, reacciones, "escribiendo…" y presencia. */
export function useCourseChat(courseId: number) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [typing, setTyping] = useState<Record<number, { name: string; until: number }>>({})
  const [online, setOnline] = useState<Set<number>>(new Set())
  const client = useRef<Client | null>(null)
  const lastTyping = useRef(0)

  useEffect(() => {
    let cancelled = false
    api.messages(courseId).then(m => { if (!cancelled) setMessages(m) }).catch(e => setError(e.message))
    const loadOnline = () => api.online(courseId).then(ids => { if (!cancelled) setOnline(new Set(ids)) }).catch(() => {})
    loadOnline()
    const poll = setInterval(loadOnline, 30000)

    const c = new Client({
      brokerURL: wsUrl(),
      connectHeaders: { Authorization: `Bearer ${tokenStore.get() ?? ''}` },
      reconnectDelay: 3000,
      onConnect: () => {
        setConnected(true)
        setError(null)
        loadOnline()
        c.subscribe(`/topic/courses/${courseId}/chat`, frame => {
          const ev: ChatEvent = JSON.parse(frame.body)
          setMessages(prev => {
            const i = prev.findIndex(p => p.id === ev.message.id)
            if (i === -1) return ev.type === 'CREATED' ? [...prev, ev.message] : prev
            const next = [...prev]
            next[i] = ev.message
            return next
          })
          if (ev.type === 'CREATED') setTyping(t => { const { [ev.message.senderId]: _gone, ...rest } = t; return rest })
        })
        c.subscribe(`/topic/courses/${courseId}/typing`, frame => {
          const t: { userId: number; name: string } = JSON.parse(frame.body)
          setTyping(prev => ({ ...prev, [t.userId]: { name: t.name, until: Date.now() + 4000 } }))
        })
      },
      onWebSocketClose: () => setConnected(false),
      onStompError: f => setError(f.headers['message'] ?? 'Error de chat'),
    })
    c.activate()
    client.current = c

    const expire = setInterval(() => setTyping(t => {
      const now = Date.now()
      const keep = Object.entries(t).filter(([, v]) => v.until > now)
      return keep.length === Object.keys(t).length ? t : Object.fromEntries(keep)
    }), 1000)
    return () => { cancelled = true; clearInterval(poll); clearInterval(expire); setConnected(false); void c.deactivate() }
  }, [courseId])

  /** Envía un mensaje. Puede ir sin texto si lleva archivos ya subidos (attachmentIds). */
  const send = useCallback((content: string, replyToId?: number, attachmentIds: number[] = []) => {
    const text = content.trim()
    if ((!text && attachmentIds.length === 0) || !client.current?.connected) return false
    lastTyping.current = 0 // tras enviar, la siguiente pulsación vuelve a avisar enseguida
    client.current.publish({ destination: `/app/courses/${courseId}/chat`, body: JSON.stringify({ content: text, replyToId: replyToId ?? null, attachmentIds }) })
    return true
  }, [courseId])

  /** Avisa a los demás de que estás escribiendo (como máximo una vez cada 2,5 s). */
  const notifyTyping = useCallback(() => {
    const now = Date.now()
    if (now - lastTyping.current < 2500 || !client.current?.connected) return
    lastTyping.current = now
    client.current.publish({ destination: `/app/courses/${courseId}/typing`, body: '' })
  }, [courseId])

  return { messages, connected, error, send, notifyTyping, typingNames: Object.values(typing).map(t => t.name), online }
}

/**
 * Conexión de tiempo real de toda la sesión: mantiene al usuario "en línea" mientras la app está abierta
 * y avisa al instante de mensajes privados nuevos (sin esperar al sondeo de 30 s).
 */
export function useSessionConnection(userId: number | undefined, onDirectMessage: () => void, onStatus?: (connected: boolean) => void) {
  const cb = useRef(onDirectMessage)
  cb.current = onDirectMessage
  const status = useRef(onStatus)
  status.current = onStatus
  useEffect(() => {
    if (!userId) return
    const c = new Client({
      brokerURL: wsUrl(),
      connectHeaders: { Authorization: `Bearer ${tokenStore.get() ?? ''}` },
      reconnectDelay: 5000,
      onConnect: () => { status.current?.(true); c.subscribe(`/topic/users/${userId}/dm`, () => cb.current()) },
      onWebSocketClose: () => status.current?.(false),
    })
    c.activate()
    return () => { void c.deactivate() }
  }, [userId])
}
