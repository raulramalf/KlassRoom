import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from './api'
import { useAuth } from './auth'

interface Ctx { versions: Record<number, number>; refresh: () => void }
const AvatarsCtx = createContext<Ctx>({ versions: {}, refresh: () => {} })

/**
 * Directorio de fotos de perfil: id de persona → versión de su foto, solo de quienes tienen foto y puedo ver
 * (yo, mi profesor/alumnado y mis compañeros). Así los avatares piden la imagen únicamente cuando existe,
 * y la versión sirve para cachear y para refrescar al cambiar la foto.
 */
export function AvatarsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [versions, setVersions] = useState<Record<number, number>>({})
  const refresh = useCallback(() => { api.avatars().then(setVersions).catch(() => {}) }, [])
  useEffect(() => {
    if (!user) { setVersions({}); return }
    refresh()
    const id = window.setInterval(refresh, 5 * 60 * 1000)
    window.addEventListener('focus', refresh)
    return () => { window.clearInterval(id); window.removeEventListener('focus', refresh) }
  }, [user, refresh])
  const value = useMemo(() => ({ versions, refresh }), [versions, refresh])
  return <AvatarsCtx.Provider value={value}>{children}</AvatarsCtx.Provider>
}

export const useAvatars = () => useContext(AvatarsCtx)
