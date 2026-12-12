<div align="center">

# KlassRoom

**La clase, a la velocidad del pensamiento.**

LMS de nueva generación · Web + app de escritorio nativa (Windows)

</div>

KlassRoom combina la velocidad del software moderno, una interfaz premium estilo "Command Center" y herramientas
pedagógicas avanzadas, sin la complejidad de configuración de Moodle ni las limitaciones de Google Classroom.

## Qué incluye hoy

Inspirado en Google Classroom (tablón, trabajo de clase, calificaciones), Microsoft Teams (chat, reuniones,
búsqueda, notificaciones) y apps de centros escolares como iPasen (asistencia, mensajes con el profesor).

| Área | Funcionalidad | Estado |
|---|---|---|
| Cuenta | Registro / login con JWT, roles **profesor**, **alumno** y **administrador**, perfil, foto y cambio de contraseña | ✅ |
| Cursos | Código de acceso, color, grupo/aula, ajustes, archivar/restaurar, abandonar, **añadir alumnos por correo** | ✅ |
| **Tablón** | Anuncios y materiales con **archivos adjuntos** y enlaces, comentarios | ✅ |
| **Trabajo de clase** | Tareas con fecha y puntos, instrucciones con formato, **rúbrica por criterios**, opción de **no admitir entregas tardías**, entrega con archivos y corrección con nota (suma de criterios) y feedback | ✅ |
| **Archivos** | Subida hasta 10 MB con lista blanca de tipos, descarga autenticada, entregas privadas | ✅ (almacenamiento en disco local) |
| **Ruta adaptativa** | Competencias que se desbloquean al dominar la anterior; el backend bloquea lo no desbloqueado | ✅ |
| **Chat del curso** | Tiempo real, **respuestas con cita, reacciones, edición y borrado, "escribiendo…", presencia en línea, @menciones resaltadas** | ✅ |
| **Mensajes** | Tres columnas (conversaciones y chats de clase · conversación · contacto), profesor ↔ alumno que comparten curso, tiempo real, no leídos, búsqueda en la lista y en la conversación y **«Visto»** | ✅ (sin chats grupales) |
| **Reuniones** | **Google Meet** por curso: el profesor crea la reunión en Meet, guarda el enlace (validado) y avisa a la clase; los alumnos entran desde la plataforma | ✅ enlace; no crea reuniones automáticamente |
| **Búsqueda global** | Cursos, publicaciones, tareas y personas desde `Ctrl K` o `/` | ✅ |
| Calificaciones y asistencia | Libro de notas, "mis notas", pasar lista, % de asistencia | ✅ |
| Calendario y pendientes | Vistas **mes, semana y día**, entregas y eventos de todas las clases, creación de eventos; por entregar / por calificar | ✅ |
| **Panel** | Por rol: estadísticas, actividad reciente, vencimientos, entregas o notas recientes, anuncios, rendimiento y semana | ✅ |
| **Administración** | Usuarios (crear, buscar, filtrar, ordenar, paginar, cambiar rol, activar/desactivar, acciones en lote), clases (archivar/restaurar), analítica de la plataforma, registro de actividad administrativa y ajustes de la institución (registro cerrado, profesores solo por la administración, dominio de correo) | ✅ |
| Notificaciones | Campana en la app + **avisos del sistema** opcionales (con la pestaña abierta) | ✅ |
| Alumnos en riesgo | Indicador explicable | ✅ heurística; ML pendiente |
| **Accesibilidad** | Tema de **alto contraste**, modo "sistema", enlace "saltar al contenido", foco atrapado en diálogos, atajos de teclado (`?`), foco visible, respeta "reducir movimiento" | ✅ sin auditoría formal |
| **Personalización** | Tema claro / oscuro / alto contraste / sistema, densidad cómoda o compacta | ✅ |
| **Calidad de interfaz** | Esqueletos de carga, estados vacíos, pantalla de error en vez de blanco, aviso sin conexión, carga diferida por pantalla, títulos de pestaña | ✅ |
| **Móvil** | Web responsive + **PWA instalable** (abre la interfaz sin red tras la primera visita) | ✅ app nativa: no |
| Escritorio | Tauri 2 con workflow de compilación para Windows | ⚠️ **nunca ejecutado** (ver [Windows](#windows-cómo-bajarla-y-usarla)) |

### Lo que NO tiene (y por qué)

Es un MVP sólido, no un sustituto completo de Teams, Classroom o iPasen. Lo que falta no se arregla solo con código:

- **Crear reuniones de Google Meet automáticamente, programarlas o grabarlas**: requiere iniciar sesión con Google (OAuth) y la API de Google Calendar/Meet, con credenciales del centro. Hoy el profesor crea la reunión en Meet y pega el enlace. Meet no se puede incrustar: siempre se abre en otra pestaña.
- **Inicio de sesión con Google/Microsoft (SSO)**: requiere registrar la app en cada proveedor y claves del centro.
- **Correo y notificaciones push reales** (con la app cerrada): requiere un servicio de correo y claves de notificaciones push.
- **Apps nativas de iOS/Android**: la PWA instalable las sustituye en parte; las nativas son otro proyecto.
- **Edición de documentos en equipo** (Word/Excel) y ecosistema de aplicaciones de terceros.
- **Cuentas de familias/tutores**, mensajes alumno-alumno (desactivados a propósito por seguridad), partes de conducta, horarios y boletines.
- **Cuestionarios autocorregidos, rúbricas, antiplagio**.
- **Administración multicentro**, importación masiva con creación de cuentas, auditoría y registros de cumplimiento (RGPD, ENS…).
- **Certificaciones, pruebas de carga y SLA**: no existen; no está probada con miles de usuarios.
- **Idiomas**: solo español. **Auditoría de accesibilidad** (WCAG) formal: pendiente.
- **Persistencia de archivos en la nube**: en Render los archivos se pierden al redesplegar salvo que se monte un disco persistente (`STORAGE_DIR`) o se migre a S3.

### Sobre la analítica de riesgo

Es una **heurística transparente, no machine learning**. Combina tareas vencidas sin entregar (45 %), déficit de nota
frente al 70 % (40 %) e inactividad de hasta 14 días (15 %), y muestra los motivos concretos al profesor. Las tareas
bloqueadas para el alumno no cuentan como "sin entregar". Está aislada en `RiskService` para poder sustituirla por un
modelo entrenado con el mismo contrato de salida.

## Stack

| Capa | Tecnología |
|---|---|
| Backend | Java 21 · Spring Boot 3.3 · Spring Security (JWT) · Spring Data JPA · WebSocket/STOMP |
| Frontend | React 18 · Vite · TypeScript · React Router · `@stomp/stompjs` |
| Escritorio | Tauri 2 (Rust) |
| Base de datos | H2 en memoria (dev, por defecto) · PostgreSQL (prod) |

## Estructura

```
klassroom/
├── backend/                       # API REST + WebSocket (Spring Boot)
│   └── src/main/java/com/klassroom/
│       ├── config/                # Seguridad, CORS, WebSocket, datos de demo
│       ├── security/              # JWT, usuario actual
│       ├── domain/                # Entidades JPA
│       ├── repo/                  # Repositorios Spring Data
│       ├── service/               # PathService, RiskService, ChatService, CourseAccess
│       ├── web/                   # Controladores REST + DTOs
│       └── ws/                    # Chat STOMP + interceptor de autenticación
├── frontend/                      # SPA React + Vite + TS
│   ├── src/{components,pages,lib,styles}
│   └── src-tauri/                 # Contenedor de escritorio (Tauri)
├── docs/                          # Pitch, resumen ejecutivo, visión, arquitectura, API
├── scripts/start-windows.bat      # Arranque con doble clic en Windows
├── render.yaml                    # Blueprint de Render (backend + PostgreSQL)
├── docker-compose.yml             # PostgreSQL local para probar el perfil prod
└── .github/workflows/             # CI (tests + build) y compilación del instalador de Windows
```

## Arranque local

Requisitos: **JDK 21** y **Node.js 20+**. No hace falta instalar Maven (se usa el wrapper) ni una base de datos.

```bash
# 1. Backend → http://localhost:8080  (perfil dev: H2 + datos de demo)
cd backend
./mvnw spring-boot:run
```

```bash
# 2. Frontend → http://localhost:5173  (Vite hace proxy de /api y /ws al backend)
cd frontend
npm install
npm run dev
```

### Cuentas de demo (solo perfil `dev`)

| Rol | Email | Contraseña |
|---|---|---|
| Profesor | `profe@klassroom.dev` | `klassroom123` |
| Alumna (va muy bien) | `ana@klassroom.dev` | `klassroom123` |
| Alumna (irregular) | `marta@klassroom.dev` | `klassroom123` |
| Alumno (en riesgo) | `luis@klassroom.dev` | `klassroom123` |
| Administración | `admin@klassroom.dev` | `klassroom123` |

El curso de demo tiene el código `MATH3A`. Abre dos navegadores (profesor y alumno) para ver el chat en tiempo real.

## Tests

```bash
cd backend && ./mvnw test      # 13 tests: ruta adaptativa, riesgo, flujos de API, archivos, mensajes, búsqueda y chat WebSocket
cd frontend && npm run build   # typecheck + build
```

## App de escritorio (Tauri)

La configuración está en `frontend/src-tauri/`. Requisitos de Windows: Rust estable, WebView2 y Microsoft C++ Build Tools
([guía oficial](https://tauri.app/start/prerequisites/)).

```bash
cd frontend
npm run tauri dev       # ventana nativa con hot reload (backend en :8080)
npm run tauri build     # instalador .msi / .exe
```

> **Estado:** el scaffold de Tauri se escribió pero **no se ha podido compilar** en el entorno donde se desarrolló
> (Linux sin WebKitGTK). La UI web sí está probada de extremo a extremo. Para el binario de producción define antes
> `VITE_API_URL` con la URL absoluta del backend (ver `frontend/.env.example`), porque en la app nativa no hay proxy de Vite.

## Despliegue

Vercel solo aloja el frontend (sitio estático). El backend usa WebSocket y Java, así que va en un host de contenedores.

```
Vercel (frontend)  ──HTTPS/WSS──►  Render (backend, Docker)  ──►  PostgreSQL (Render)
```

**1. Backend + base de datos en Render.** En Render: *New → Blueprint* y elige este repositorio. Lee `render.yaml`
y crea el servicio Docker y PostgreSQL, con `JWT_SECRET` generado automáticamente. Cuando te lo pida, rellena
`CORS_ORIGINS` con la URL de tu frontend (p. ej. `https://klassroom.vercel.app`, varias separadas por comas).

**2. Frontend en Vercel.** *Add New → Project*, importa el repo y configura:
- **Root Directory:** `frontend` (Vercel detecta Vite; `vercel.json` ya incluye la regla para recargar rutas).
- **Environment Variable:** `VITE_API_URL` = URL pública del backend en Render, sin barra final.

**3.** Haz *redeploy* del frontend tras definir `VITE_API_URL`.

**4. Primer administrador.** Define en el backend `ADMIN_EMAIL` y `ADMIN_PASSWORD` (al menos 12 caracteres; opcional `ADMIN_NAME`):
al arrancar se crea esa cuenta de administración si no existe. Nunca se usa una contraseña por defecto ni se asciende una
cuenta que ya existe. Después entra en la web, abre *Administración → Ajustes* y decide si el registro es público, si cualquiera
puede registrarse como profesor y si se limita a un dominio de correo. Desde *Usuarios* puedes crear cuentas de profesor.

> **No verificado:** el `Dockerfile`, `render.yaml` y `vercel.json` están escritos y el JAR empaquetado arranca,
> pero no se han ejecutado en Render ni en Vercel. Revisa los planes vigentes de Render: el gratuito duerme el
> servicio tras un rato sin tráfico (el primer acceso tarda y el chat se reconecta solo).
> Los datos de demo **no** se cargan en producción.

Antes de usarlo con alumnos reales: migraciones de BD (Flyway/Liquibase) en lugar de `ddl-auto: update`,
decidir el alta de profesores en *Administración → Ajustes* (por defecto cualquiera puede registrarse como tal), valorar cookies `HttpOnly` en vez de
`localStorage` para el token, y un broker externo (RabbitMQ/Redis) si hay varias instancias del backend.

## Windows: cómo bajarla y usarla

### Opción A: probar la app ya (recomendada)

1. Instala **Git**, **JDK 21** ([Temurin](https://adoptium.net)) y **Node.js 20+** ([nodejs.org](https://nodejs.org)).
2. Descarga el proyecto, con Git o con *Code → Download ZIP* en GitHub y descomprimiéndolo:
   ```bash
   git clone https://github.com/raulramalf/KlassRoom.git
   cd KlassRoom
   ```
3. Doble clic en **`scripts\start-windows.bat`**. Arranca backend y frontend (la primera vez tarda un par de
   minutos) y abre `http://localhost:5173`.
4. Entra con `profe@klassroom.dev` o `ana@klassroom.dev` (contraseña `klassroom123`).

Para detenerlo, cierra las dos ventanas negras. Sin script, usa los comandos de [Arranque local](#arranque-local).

### Opción B: instalador de escritorio (.msi / .exe)

No necesitas instalar Rust: GitHub lo compila por ti en un runner de Windows.

1. En GitHub: pestaña **Actions → Desktop (Windows) → Run workflow**.
2. Al terminar (varios minutos), entra en la ejecución y descarga **klassroom-windows** en *Artifacts*.
3. Descomprime e instala el `.msi` o el `.exe`.

La app de escritorio se conecta a `http://localhost:8080` salvo que definas la variable de repositorio
`VITE_API_URL` (*Settings → Secrets and variables → Actions → Variables*) con la URL de tu backend en Render.
Con la URL local, el backend debe estar arrancado (paso 3 de la opción A).

> **No verificado:** este workflow nunca se ha ejecutado. Es la primera compilación de Tauri del proyecto, así que
> es posible que falle y haya que ajustar algo. Si pasa, mira el log en Actions.

## Diseño

Plataforma educativa **premium**, con la organización de Google Classroom y la colaboración de Microsoft Teams, e identidad propia:
barra lateral clara y plegable (con tooltips), barra superior con migas de pan, búsqueda global (`Ctrl/Cmd+K`), ayuda, tema,
notificaciones y perfil; contenido con tarjetas en rejilla; en móvil, cajón y navegación inferior. Tema claro (por defecto),
oscuro y de alto contraste, con densidad cómoda o compacta.

| Token | Hex | Uso |
|---|---|---|
| Índigo | `#4F46E5` (hover `#4338CA`) | Acciones primarias, enlaces, foco, marca |
| Azul | `#2563EB` | Secundario |
| Cian | `#06B6D4` | Acento (relleno con texto oscuro) |
| Fondo / tarjeta / texto / borde | `#F8FAFC` / `#FFFFFF` / `#0F172A` / `#E2E8F0` | Superficies |

Tipografía **Inter**; iconos Lucide; escala de 4 px; radios 12 (tarjetas) y 8 (controles); transiciones de 150–250 ms.
**Se han ajustado algunos tonos de la paleta** (texto secundario, bordes de controles, texto de éxito/aviso/error y el
primario en oscuro) para cumplir contraste AA; la tabla completa con los motivos está en
[`docs/design-system.md`](docs/design-system.md).

- **Paneles por rol** (profesor, alumno y administrador), **clases** con portada, **tareas** con rúbrica, **calendario** (mes, semana y día), **mensajes** en tres columnas, **calificaciones** con exportación CSV, anuncios, recursos y notificaciones por categorías.
- **Administración** (`/admin`): usuarios, clases, actividad y ajustes de la institución, con tablas ordenables, filtrables, paginadas y con acciones en lote.
- **Seguridad de la administración:** el rol `ADMIN` no se puede conseguir desde el registro público; una cuenta desactivada pierde el acceso **al instante** (también con la sesión abierta y por WebSocket); el rol que cuenta es el de la base de datos, no el del token; nadie puede desactivarse ni cambiarse el rol a sí mismo; un profesor con clases o un alumno inscrito no puede cambiar de rol sin antes resolverlo; toda acción administrativa queda en el registro.
- **Imágenes y archivos:** foto de perfil, portada por clase, biblioteca con carpetas y propuestas de alumnos con aprobación, y archivos o imágenes en el chat.
- **Confirmaciones** con diálogo propio en todas las acciones destructivas y **formularios** con validación en línea.
- **Movimiento** sutil que se apaga con *Reducir movimiento* (Ajustes) o `prefers-reduced-motion` (cero animaciones en curso). La landing (`/`, sin sesión) conserva su hero con profundidad CSS 3D (no usa cámara ni WebXR).
- Verificación (Chromium): axe-core con 0 incumplimientos en 144 pantallas y estados (tres roles, tres temas), comprobaciones de reflujo a 320 px, tamaño de objetivos de 24 px, foco y espaciado de texto, y pruebas de extremo a extremo. Ver `docs/design-audit.md`.

> **Datos de ejemplo:** Explorar, el detalle del catálogo, los cursos destacados, la conversación y los precios de la landing
> son **ficticios** (marcados «Ejemplo»; ver `frontend/src/mocks/`). Los enlaces de descarga aún no existen y muestran «Próximamente».

> **No hecho (del documento de especificación):** chats grupales, reacciones y adjuntos en mensajes directos, selección de
> alumnos concretos al crear una tarea, editor de texto enriquecido tipo WYSIWYG (hay Markdown ligero), borrado de usuarios
> (se desactivan) y varias instituciones en una instalación. No se ha probado con lectores de pantalla, Safari, Firefox ni
> móviles reales, y no se declara conformidad WCAG.

Tokens, componentes, pantallas y límites: [`docs/design-system.md`](docs/design-system.md). Historial de auditorías: [`docs/design-audit.md`](docs/design-audit.md).

## Roadmap

- [ ] Compilar y firmar el instalador de Windows
- [ ] Modelo predictivo de riesgo entrenado con datos reales
- [ ] Chats grupales y adjuntos/reacciones en mensajes directos
- [ ] Tareas para alumnos concretos y recuperación de contraseña por la administración
- [ ] Migraciones de BD y despliegue (contenedores)

## Documentación

[`docs/`](docs): [pitch](docs/pitch.md) · [resumen ejecutivo](docs/executive-summary.md) ·
[visión (landing)](docs/vision.md) · [arquitectura](docs/architecture.md) · [API](docs/api.md) · [sistema de diseño](docs/design-system.md) · [auditoría de diseño y accesibilidad](docs/design-audit.md)

## Licencia

Por definir.
