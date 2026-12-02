import { useEffect } from 'react'

/** Título de pestaña por pantalla (ayuda a lectores de pantalla y a distinguir pestañas). */
export function usePageTitle(title: string | null | undefined) {
  useEffect(() => { document.title = title ? `${title} · KlassRoom` : 'KlassRoom' }, [title])
}
