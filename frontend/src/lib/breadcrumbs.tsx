import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export interface Crumb { label: string; to?: string }
interface Ctx { crumbs: Crumb[]; set: (c: Crumb[]) => void }
const BreadcrumbsCtx = createContext<Ctx>({ crumbs: [], set: () => {} })

/** Las migas de pan viven en la barra superior; cada página publica las suyas con usePublishCrumbs. */
export function BreadcrumbsProvider({ children }: { children: ReactNode }) {
  const [crumbs, set] = useState<Crumb[]>([])
  const value = useMemo(() => ({ crumbs, set }), [crumbs])
  return <BreadcrumbsCtx.Provider value={value}>{children}</BreadcrumbsCtx.Provider>
}

export const useCrumbs = () => useContext(BreadcrumbsCtx).crumbs

/** Publica las migas de la página actual (y las retira al salir). */
export function usePublishCrumbs(items?: Crumb[]) {
  const { set } = useContext(BreadcrumbsCtx)
  const key = JSON.stringify(items ?? [])
  useEffect(() => {
    set(JSON.parse(key) as Crumb[])
    return () => set([])
  }, [key, set])
}
