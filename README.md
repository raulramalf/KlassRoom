<div align="center">

# KlassRoom

**La clase, a la velocidad del pensamiento.**

LMS de nueva generación · Web + app de escritorio nativa (Windows)

</div>

KlassRoom combina la velocidad del software moderno, una interfaz premium estilo "Command Center" y herramientas
pedagógicas avanzadas, sin la complejidad de configuración de Moodle ni las limitaciones de Google Classroom.

## Qué incluye hoy

| Funcionalidad | Estado |
|---|---|
| Registro / login con JWT, roles **profesor** y **alumno** | ✅ |
| Cursos con código de acceso para que los alumnos se unan | ✅ |
| **Rutas de aprendizaje adaptativas**: las competencias se desbloquean al dominar la anterior; las tareas bloqueadas no se pueden entregar (lo valida el backend) | ✅ |
| Tareas, entregas, corrección con nota y feedback | ✅ |
| **Chat en tiempo real** por curso (STOMP sobre WebSocket, autenticado y autorizado por curso) | ✅ |
| **Alumnos en riesgo**: indicador explicable (ver más abajo) | ✅ heurística; ML pendiente |
| Paleta de comandos `Ctrl/Cmd + K` | ✅ |
| App de escritorio con Tauri | ⚠️ configurada y con workflow de compilación para Windows, **nunca ejecutado** (ver [Windows](#windows-cómo-bajarla-y-usarla)) |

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

El curso de demo tiene el código `MATH3A`. Abre dos navegadores (profesor y alumno) para ver el chat en tiempo real.

## Tests

```bash
cd backend && ./mvnw test      # 11 tests: ruta adaptativa, riesgo, flujo completo de API y chat WebSocket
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

**3.** Haz *redeploy* del frontend tras definir `VITE_API_URL`. Regístrate como profesor en la web y crea tu primer curso.

> **No verificado:** el `Dockerfile`, `render.yaml` y `vercel.json` están escritos y el JAR empaquetado arranca,
> pero no se han ejecutado en Render ni en Vercel. Revisa los planes vigentes de Render: el gratuito duerme el
> servicio tras un rato sin tráfico (el primer acceso tarda y el chat se reconecta solo).
> Los datos de demo **no** se cargan en producción.

Antes de usarlo con alumnos reales: migraciones de BD (Flyway/Liquibase) en lugar de `ddl-auto: update`,
revisar el alta de profesores (hoy cualquiera puede registrarse como tal), valorar cookies `HttpOnly` en vez de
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

Estética "Command Center": modo oscuro, bordes finos, glassmorphism y botones con sombra táctil tipo tecla.
Tipografía **Inter** (empaquetada, funciona offline).

| Token | Hex |
|---|---|
| Blood Red | `#8C1C13` |
| Blushed Brick | `#BF4342` |
| Sand Dune | `#E7D7C1` |

## Roadmap

- [ ] Compilar y firmar el instalador de Windows
- [ ] Modelo predictivo de riesgo entrenado con datos reales
- [ ] Adjuntos en entregas, rúbricas y calendario
- [ ] Notificaciones y mensajes directos
- [ ] Migraciones de BD y despliegue (contenedores)

## Documentación

[`docs/`](docs): [pitch](docs/pitch.md) · [resumen ejecutivo](docs/executive-summary.md) ·
[visión (landing)](docs/vision.md) · [arquitectura](docs/architecture.md) · [API](docs/api.md)

## Licencia

Por definir.
