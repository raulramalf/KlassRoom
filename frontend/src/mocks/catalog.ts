// DATOS DE EJEMPLO — ver mocks/index.ts
import type { Module } from '../components/CurriculumAccordion'

export interface MockCourse {
  slug: string; title: string; color: string; category: string; level: 'Básico' | 'Intermedio' | 'Avanzado'
  instructor: string; rating: number; reviews: number; duration: string; hours: number; members: number; online: number
  price: number; language: string; description: string; learn: string[]; requirements: string[]; modules: Module[]
}

const lesson = (title: string, kind: 'video' | 'lectura' | 'quiz', duration: string, state: 'done' | 'current' | 'locked' | 'open' = 'open') => ({ title, kind, duration, state })

const basics: Module[] = [
  { title: 'Módulo 1 · Primeros pasos', lessons: [lesson('Bienvenida y objetivos', 'video', '4 min', 'done'), lesson('Cómo trabajar en el curso', 'lectura', '6 min', 'done'), lesson('Test de nivel', 'quiz', '10 min', 'current')] },
  { title: 'Módulo 2 · Fundamentos', lessons: [lesson('Conceptos clave', 'video', '18 min'), lesson('Ejemplos resueltos', 'lectura', '12 min'), lesson('Ejercicios guiados', 'quiz', '20 min')] },
  { title: 'Módulo 3 · Práctica', lessons: [lesson('Caso práctico', 'video', '25 min', 'locked'), lesson('Proyecto final', 'lectura', '45 min', 'locked')] },
]

export const catalog: MockCourse[] = [
  { slug: 'algebra-desde-cero', title: 'Álgebra desde cero', color: '#2B3A9E', category: 'Matemáticas', level: 'Básico', instructor: 'Elena Ruiz', rating: 4.8, reviews: 214, duration: '6 h', hours: 6, members: 1280, online: 42, price: 0, language: 'Español', description: 'Expresiones, ecuaciones y sistemas con ejercicios guiados y una comunidad que resuelve dudas contigo.', learn: ['Operar con expresiones algebraicas', 'Resolver ecuaciones de primer grado', 'Plantear y resolver sistemas', 'Interpretar problemas con lenguaje algebraico'], requirements: ['Aritmética básica', 'Ganas de practicar'], modules: basics },
  { slug: 'historia-contemporanea', title: 'Historia contemporánea de España', color: '#BE185D', category: 'Historia', level: 'Intermedio', instructor: 'Marcos Vidal', rating: 4.6, reviews: 98, duration: '9 h', hours: 9, members: 640, online: 17, price: 29, language: 'Español', description: 'Del siglo XIX a la actualidad: causas, protagonistas y debates, con comentarios de texto y líneas del tiempo.', learn: ['Situar los grandes procesos en el tiempo', 'Analizar fuentes primarias', 'Elaborar comentarios de texto', 'Debatir con argumentos'], requirements: ['Lectura comprensiva'], modules: basics },
  { slug: 'lengua-escritura', title: 'Lengua y comunicación escrita', color: '#6D28D9', category: 'Lengua', level: 'Básico', instructor: 'Noa Prats', rating: 4.7, reviews: 156, duration: '5 h', hours: 5, members: 910, online: 28, price: 0, language: 'Español', description: 'Escribe con claridad: estructura, ortografía útil y revisión entre compañeros.', learn: ['Estructurar un texto', 'Revisar y reescribir', 'Dar y recibir feedback', 'Citar fuentes'], requirements: ['Ninguno'], modules: basics },
  { slug: 'biologia-celular', title: 'Biología celular', color: '#15803D', category: 'Ciencias', level: 'Intermedio', instructor: 'Dr. Iván Mena', rating: 4.9, reviews: 77, duration: '8 h', hours: 8, members: 420, online: 9, price: 39, language: 'Español', description: 'La célula por dentro: orgánulos, membranas y división celular con laboratorios virtuales.', learn: ['Identificar orgánulos', 'Explicar el transporte', 'Distinguir mitosis y meiosis'], requirements: ['Biología de ESO'], modules: basics },
  { slug: 'programacion-inicial', title: 'Introducción a la programación', color: '#334155', category: 'Tecnología', level: 'Básico', instructor: 'Carla Soto', rating: 4.8, reviews: 340, duration: '12 h', hours: 12, members: 2100, online: 88, price: 49, language: 'Español', description: 'Piensa como programador: variables, condiciones, bucles y funciones, con proyectos pequeños cada semana.', learn: ['Escribir programas sencillos', 'Depurar errores', 'Dividir problemas en funciones', 'Publicar un proyecto'], requirements: ['Ordenador con conexión'], modules: basics },
  { slug: 'fisica-mecanica', title: 'Física: mecánica clásica', color: '#0E7490', category: 'Ciencias', level: 'Avanzado', instructor: 'Dra. Julia Roca', rating: 4.5, reviews: 63, duration: '14 h', hours: 14, members: 330, online: 6, price: 59, language: 'Español', description: 'Cinemática, dinámica y energía con problemas resueltos paso a paso.', learn: ['Modelar movimientos', 'Aplicar las leyes de Newton', 'Resolver problemas de energía'], requirements: ['Álgebra y trigonometría'], modules: basics },
  { slug: 'ingles-b1', title: 'Inglés B1 en comunidad', color: '#B45309', category: 'Idiomas', level: 'Intermedio', instructor: 'Sam Carter', rating: 4.4, reviews: 188, duration: '10 h', hours: 10, members: 1500, online: 51, price: 25, language: 'Inglés', description: 'Conversación semanal, escritura guiada y retos cooperativos para llegar al nivel B1.', learn: ['Mantener una conversación', 'Escribir correos y opiniones', 'Comprender audios cotidianos'], requirements: ['Nivel A2'], modules: basics },
  { slug: 'educacion-financiera', title: 'Educación financiera', color: '#0F766E', category: 'Vida diaria', level: 'Básico', instructor: 'Lola Fernández', rating: 4.7, reviews: 121, duration: '4 h', hours: 4, members: 780, online: 14, price: 0, language: 'Español', description: 'Presupuesto, ahorro y consumo responsable con casos reales y plantillas.', learn: ['Hacer un presupuesto', 'Entender el ahorro y el interés', 'Evitar fraudes comunes'], requirements: ['Ninguno'], modules: basics },
]

export const reviews = [
  { author: 'Sara Gil', stars: 5, time: 'hace 2 semanas', text: 'Los ejercicios guiados y las dudas en el canal me ayudaron muchísimo.' },
  { author: 'Pablo Ruiz', stars: 4, time: 'hace 1 mes', text: 'Muy claro. Me habría gustado más ejemplos de nivel avanzado.' },
  { author: 'Lucía Marín', stars: 5, time: 'hace 1 mes', text: 'La comunidad responde rápido y el ritmo es perfecto.' },
]
export const starsDistribution = [{ s: 5, p: 78 }, { s: 4, p: 15 }, { s: 3, p: 5 }, { s: 2, p: 1 }, { s: 1, p: 1 }]

export const communityFeed = [
  { id: 1, author: 'Elena Ruiz', time: '09:12', text: 'Bienvenidos al módulo 2. Si algo no queda claro, preguntad aquí: lo vemos juntos.', online: true, reactions: [{ e: '👍', n: 12 }, { e: '🎉', n: 4 }] },
  { id: 2, author: 'Lucía Marín', time: '09:30', text: '¿Alguien me explica por qué cambia el signo al pasar restando al otro lado?', online: true, reactions: [] },
  { id: 3, author: 'Pablo Ruiz', time: '09:41', text: '@Lucía Marín porque estás aplicando la operación inversa en los dos miembros. Te dejo un ejemplo en el hilo.', online: false, reactions: [{ e: '✅', n: 3 }], highlight: true },
]

export const pinnedResources = [
  { name: 'Guía de estudio del módulo 2.pdf', size: '1,2 MB' },
  { name: 'Plantilla de ejercicios.docx', size: '86 KB' },
  { name: 'Formulario de dudas frecuentes', size: 'Enlace' },
]
