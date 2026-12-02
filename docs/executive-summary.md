# Resumen ejecutivo

## El problema
- **Lentitud y fricción:** cargas pesadas, navegación confusa, muchos pasos para acciones simples.
- **UX obsoleta:** interfaces de otra década que frenan la adopción entre alumnos nativos digitales.
- **Funcionalidad vs. simplicidad:** las herramientas simples se quedan cortas pedagógicamente; las potentes exigen configuración experta.
- **Datos sin acción:** se acumulan notas y entregas, pero casi nunca se convierten en intervención temprana.

## La solución
KlassRoom es un LMS híbrido (web + escritorio nativo) basado en tres principios:
1. **Velocidad como característica.**
2. **Elegancia como estándar:** interfaz "Command Center" para uso diario.
3. **Profundidad sin complejidad:** herramientas pedagógicas avanzadas que funcionan bien por defecto.

## Pilares de producto
| Pilar | Descripción | Estado |
|---|---|---|
| Rutas adaptativas | El contenido se desbloquea por competencias demostradas, no por calendario. | Implementado |
| Analítica de riesgo | Señales explicables (entregas, notas, inactividad) para intervenir pronto. | Heurística implementada; modelo predictivo en roadmap |
| Tareas y entregas | Asignación, entrega, corrección y feedback. | Implementado |
| Chat en tiempo real | Mensajería por curso sobre WebSocket. | Implementado |

## Ventaja tecnológica
Spring Boot (seguridad, rendimiento, WebSockets) · React + Vite + TypeScript (UI rápida y mantenible) ·
Tauri (app de escritorio con RAM y tamaño de instalador mínimos, frente a Electron) · PostgreSQL en producción y H2 en desarrollo.

## Posicionamiento (valoración cualitativa, sin benchmarks todavía)
| | Moodle | Google Classroom | MS Teams | KlassRoom |
|---|---|---|---|---|
| UX moderna y velocidad | Baja | Media | Media | Objetivo: alta |
| Profundidad pedagógica | Alta | Baja | Media | Alta |
| Facilidad de configuración | Baja | Alta | Media | Alta |

> Antes de presentar estas comparaciones a inversores conviene respaldarlas con benchmarks reales y un piloto en un centro.

## Público objetivo
Colegios que quieren modernizarse, academias y formación online, y equipos directivos que necesitan datos accionables sobre el progreso de sus alumnos.
