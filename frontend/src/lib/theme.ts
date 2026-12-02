import { useCallback, useEffect, useState } from 'react'

export type ThemeMode = 'system' | 'light' | 'dark' | 'contrast'
export type Density = 'comfortable' | 'compact'
const MODE_KEY = 'klassroom.themeMode'
const DENSITY_KEY = 'klassroom.density'

const read = (key: string): string | null => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key: string, v: string) => { try { localStorage.setItem(key, v) } catch { /* sin storage */ } }

function readMode(): ThemeMode {
  const v = read(MODE_KEY) ?? read('klassroom.theme') // compatibilidad con la clave antigua
  return v === 'dark' || v === 'light' || v === 'contrast' || v === 'system' ? v : 'light'
}
const readDensity = (): Density => (read(DENSITY_KEY) === 'compact' ? 'compact' : 'comfortable')

/** El modo "sistema" respeta el tema y el contraste que pide el sistema operativo. */
function resolve(mode: ThemeMode): 'light' | 'dark' | 'contrast' {
  if (mode !== 'system') return mode
  if (window.matchMedia('(prefers-contrast: more)').matches) return 'contrast'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function apply(mode: ThemeMode, density: Density) {
  document.documentElement.dataset.theme = resolve(mode)
  document.documentElement.dataset.density = density
}

export function useTheme() {
  const [mode, setModeState] = useState<ThemeMode>(readMode)
  const [density, setDensityState] = useState<Density>(readDensity)

  useEffect(() => {
    apply(mode, density)
    write(MODE_KEY, mode)
    write(DENSITY_KEY, density)
    if (mode !== 'system') return
    const qs = [window.matchMedia('(prefers-color-scheme: dark)'), window.matchMedia('(prefers-contrast: more)')]
    const on = () => apply(mode, density)
    qs.forEach(q => q.addEventListener('change', on))
    return () => qs.forEach(q => q.removeEventListener('change', on))
  }, [mode, density])

  const theme = resolve(mode)
  const toggle = useCallback(() => setModeState(m => (resolve(m) === 'dark' ? 'light' : 'dark')), [])
  return { mode, theme, density, setMode: setModeState, setDensity: setDensityState, toggle }
}

// Aplica los ajustes guardados antes del primer render para evitar parpadeos.
apply(readMode(), readDensity())
