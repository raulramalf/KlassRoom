/**
 * Textos y datos de la landing (español). Todo el contenido editable vive aquí.
 * Reglas: nada de métricas, clientes ni opiniones inventados. Lo que es de ejemplo está marcado como tal.
 */
export type OS = 'win' | 'mac' | 'linux'

/** TODO: [URL_DESCARGA_WIN/MAC/LINUX] — pon aquí las URLs reales de los instaladores. Vacío = "Próximamente". */
export const DOWNLOADS: { os: OS; name: string; ext: string; href: string; size: string; requirements: string }[] = [
  { os: 'win', name: 'Windows', ext: '.msi / .exe', href: '', size: '≈ 10 MB (por confirmar)', requirements: 'Windows 10 o superior con WebView2' },
  { os: 'mac', name: 'macOS', ext: '.dmg', href: '', size: 'Por confirmar', requirements: 'macOS 11 o superior' },
  { os: 'linux', name: 'Linux', ext: '.AppImage / .deb', href: '', size: 'Por confirmar', requirements: 'Distribuciones con WebKitGTK' },
]
export const APP_VERSION = '0.1.0'

/** TODO: [RUTAS_ACTUALES] */
export const ROUTES = { login: '/acceso', register: '/acceso?modo=registro' }

export const SEO = {
  title: 'KlassRoom — Aprende en equipo, no a solas',
  description: 'KlassRoom es un workspace de aprendizaje: cursos como canales, chat en tiempo real, tareas, calificaciones, asistencia y videollamadas con Google Meet. En la web o como app de escritorio.',
}

export const NAV = [
  { label: 'Producto', href: '#producto' },
  { label: 'Cómo funciona', href: '#como-funciona' },
  { label: 'Descargar', href: '#descarga' },
  { label: 'Precios', href: '#precios' },
  { label: 'FAQ', href: '#faq' },
]

export const HERO = {
  eyebrow: 'Workspace de aprendizaje',
  title: 'Aprende en equipo, no a solas',
  subtitle: 'Cursos como canales, dudas en hilos y tu progreso siempre a la vista. Todo en un espacio de trabajo pensado para aprender en comunidad.',
  primary: 'Usar en la web',
  secondary: 'Descargar la app',
  micro: 'Web · App de escritorio · Instalable en el móvil',
}

/** Prueba social honesta: hechos verificables del producto en lugar de cifras de clientes. */
export const FACTS = [
  { value: 'Tiempo real', label: 'Chat, mensajes y presencia' },
  { value: 'Web + escritorio', label: 'La misma interfaz en ambos' },
  { value: 'Google Meet', label: 'Videollamadas integradas por enlace' },
  { value: 'WCAG AA', label: 'Contrastes y teclado comprobados' },
]

export const WHAT_IS = [
  { icon: 'book', title: 'Cursos y rutas', text: 'Cada curso es un canal con su tablón, tareas, calificaciones y ruta de aprendizaje que se desbloquea al dominar cada competencia.' },
  { icon: 'users', title: 'Comunidad y mensajes', text: 'Chat del curso con respuestas, reacciones y menciones, y mensajes directos con tu profesor. Sabes quién está en línea.' },
  { icon: 'chart', title: 'Progreso y seguimiento', text: 'Notas, asistencia y próximas entregas siempre visibles. El profesorado detecta pronto a quién necesita ayuda.' },
]

export const TOUR = [
  { id: 'espacio', title: 'Tu espacio de aprendizaje', text: 'Una barra lateral con tus cursos como canales, mensajes con presencia y novedades sin leer en negrita. Lo que sigue, siempre a un clic.', variant: 'full' as const },
  { id: 'hilos', title: 'Hilos para resolver dudas sin perder el hilo', text: 'Abre una novedad o una duda en el panel derecho sin salir de lo que estás haciendo. Responde, reacciona y vuelve.', variant: 'thread' as const },
  { id: 'progreso', title: 'Tu progreso, siempre visible', text: 'Anillos y barras de avance por curso, tareas pendientes y agenda de la semana en una sola pantalla de inicio.', variant: 'progress' as const },
]

export const COMPARE = [
  { id: 'web', title: 'En la web', badge: 'Acceso inmediato', points: ['Sin instalar nada', 'Funciona en cualquier navegador moderno', 'Instalable en el móvil como aplicación', 'Siempre la última versión'], cta: 'Usar en la web' },
  { id: 'desktop', title: 'App de escritorio', badge: 'Ventana propia', points: ['Ventana propia, ligera y rápida', 'Atajos de teclado y avisos del sistema', 'Interfaz idéntica a la web', 'Pensada para sesiones largas de estudio'], cta: 'Descargar la app' },
]

export const SHORTCUTS = [
  { keys: 'Ctrl K', label: 'Buscar' }, { keys: 'Esc', label: 'Cerrar panel' }, { keys: 'Ctrl [', label: 'Atrás' },
  { keys: 'Ctrl ]', label: 'Adelante' }, { keys: 'G  H', label: 'Ir a Inicio' }, { keys: '?', label: 'Ver atajos' },
]

/** Conversación de ejemplo (no son opiniones de clientes). */
export const CHAT_EXAMPLES = [
  { author: 'Lucía', time: '09:30', text: '¿Alguien me explica por qué cambia el signo al pasar restando?', reactions: ['👀 2'] },
  { author: 'Pablo', time: '09:41', text: '@Lucía porque aplicas la operación inversa en los dos miembros. Te dejo un ejemplo en el hilo.', reactions: ['👍 5', '✅ 3'] },
  { author: 'Profe Elena', time: '09:52', text: 'Buena explicación, Pablo. Lo repasamos mañana en la tutoría.', reactions: ['❤️ 4'] },
]

/** TODO: [PRECIOS] — precios de EJEMPLO, no definidos. */
export const PRICING = {
  note: 'Precios de ejemplo. Aún no hay planes definidos.',
  plans: [
    { id: 'gratis', name: 'Gratis', monthly: 0, yearly: 0, desc: 'Para probar con una clase.', features: ['Hasta 1 curso', 'Chat y tablón', 'Web y escritorio'], recommended: false },
    { id: 'aula', name: 'Aula', monthly: 9, yearly: 90, desc: 'Para docentes que enseñan a diario.', features: ['Cursos ilimitados', 'Calificaciones y asistencia', 'Reuniones con Google Meet', 'Archivos adjuntos'], recommended: true },
    { id: 'centro', name: 'Centro', monthly: 29, yearly: 290, desc: 'Para colegios y academias.', features: ['Todo lo de Aula', 'Varios espacios', 'Soporte prioritario', 'Importación de alumnos'], recommended: false },
  ],
}

export const FAQ = [
  { q: '¿Qué es KlassRoom?', a: 'Un espacio de trabajo para aprender en comunidad: cursos con tablón, tareas, calificaciones, asistencia, chat, mensajes y reuniones, en la web y como app de escritorio.' },
  { q: '¿Necesito instalar algo?', a: 'No. Funciona en el navegador y puede instalarse en el móvil como aplicación. La app de escritorio es opcional.' },
  { q: '¿Cómo funcionan las videollamadas?', a: 'Con Google Meet: el profesor crea la reunión en Meet, guarda el enlace en el curso y avisa a la clase. KlassRoom no procesa audio ni vídeo.' },
  { q: '¿Qué ve cada persona?', a: 'Los profesores gestionan sus cursos, tareas y notas; los alumnos ven su progreso. Las entregas son privadas entre el alumno y el profesor.' },
  { q: '¿Funciona con teclado y lectores de pantalla?', a: 'Se ha diseñado para el teclado, con contrastes AA, modo oscuro y alto contraste. No se ha validado con lectores de pantalla ni con usuarios; está pendiente.' },
  { q: '¿Hay app para macOS y Linux?', a: 'La aplicación de escritorio está en preparación; hoy el instalador previsto es para Windows. En macOS y Linux puedes usar la web.' },
  { q: '¿Cuánto cuesta?', a: 'Los planes aún no están definidos. Los precios de esta página son de ejemplo.' },
  { q: '¿Qué pasa con mis datos?', a: 'Se guardan en el servidor donde se despliegue KlassRoom. Antes de usarlo con alumnado real conviene revisar las limitaciones de seguridad indicadas en la documentación.' },
]

export const FOOTER = [
  { title: 'Producto', links: [{ label: 'Qué es', href: '#producto' }, { label: 'Cómo funciona', href: '#como-funciona' }, { label: 'Descargar', href: '#descarga' }, { label: 'Precios', href: '#precios' }] },
  { title: 'Recursos', links: [{ label: 'Preguntas frecuentes', href: '#faq' }, { label: 'Atajos de teclado', href: '#atajos' }] },
  { title: 'Empresa', links: [{ label: 'Sobre nosotros' }, { label: 'Contacto' }] },
  { title: 'Legal', links: [{ label: 'Privacidad' }, { label: 'Términos' }, { label: 'Cookies' }] },
]
