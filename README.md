# EDUKI 🦉

**Educación interactiva para niños de 4 a 10 años.** Plataforma web de minijuegos educativos (matemáticas y lectoescritura) con un panel para docentes que permite seguir el desempeño de cada grupo y de cada estudiante.

- **Estudiantes:** entran con el código de su salón, su nombre y una clave de 3 números, y juegan con la ayuda de la mascota Kiko (con voz y animaciones).
- **Docentes:** crean grupos, comparten el código de acceso y revisan estadísticas, errores frecuentes y actividad.

---

## Tabla de contenidos

1. [Características](#características)
2. [Tecnologías](#tecnologías)
3. [Estructura del proyecto](#estructura-del-proyecto)
4. [Requisitos](#requisitos)
5. [Instalación y ejecución](#instalación-y-ejecución)
6. [Variables de entorno](#variables-de-entorno)
7. [Juegos disponibles](#juegos-disponibles)
8. [Sistema de puntos](#sistema-de-puntos)
9. [API](#api)
10. [Seguridad](#seguridad)
11. [Cómo agregar un juego nuevo](#cómo-agregar-un-juego-nuevo)

---

## Características

- 15 minijuegos con 4 niveles de dificultad (inicial, básico, intermedio, avanzado).
- Mascota interactiva, síntesis de voz en español (`speechSynthesis`), confeti y animaciones (respeta `prefers-reduced-motion`).
- Registro e inicio de sesión de estudiantes con **código de grupo + nombre + PIN de 3 dígitos**, y selección de avatar.
- Registro e inicio de sesión de docentes con correo y contraseña (Supabase Auth).
- Panel docente:
  - Resumen general de todos los grupos.
  - Por grupo: listado de estudiantes (búsqueda y orden), desempeño por juego y nivel, errores más frecuentes y gráfico de actividad (7 a 90 días).
  - Ficha de cada estudiante con historial de partidas y detalle de cada respuesta.
  - Restablecer la clave (PIN) de un estudiante y desbloquear su cuenta.
- Cada respuesta se guarda en la primera intención, lo que permite medir el acierto real.

## Tecnologías

| Capa | Tecnología |
| --- | --- |
| Frontend | HTML, CSS y JavaScript vanilla (sin framework ni bundler), Web Components (`eduki-mascot`, `eduki-back`, `eduki-end`, `eduki-logo`) |
| Backend | Node.js (ES Modules), Express 5 |
| Base de datos y Auth | Supabase (PostgreSQL + Supabase Auth) |
| Validación | Zod |
| Seguridad | Helmet, CORS, express-rate-limit, bcryptjs, jsonwebtoken |
| Gestor de paquetes | pnpm 12.15.0 |

## Estructura del proyecto

```
.
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── rate.mjs                  # Script para probar el rate limit del login
│   └── src/
│       ├── server.js             # Arranque del servidor
│       ├── app.js                # Configuración de Express y rutas
│       ├── config.js             # Variables de entorno y reglas de puntos
│       ├── lib/
│       │   ├── http.js           # HttpError, asyncHandler, validate, errorHandler
│       │   ├── juego.js          # Corrección de respuestas y cálculo de puntos
│       │   ├── supabase.js       # Clientes de Supabase (admin y anon)
│       │   └── validators.js     # Esquemas Zod
│       ├── middleware/
│       │   └── auth.js           # requireDocente / requireEstudiante
│       └── routes/
│           ├── catalogos.js      # avatares, niveles, juegos
│           ├── docentes.js
│           ├── estudiantes.js
│           ├── grupos.js
│           ├── partidas.js
│           └── panel.js
└── frontend/
    ├── index.html                # Portada
    ├── pages/
    │   ├── roles.html            # Elegir Estudiante / Maestro + login y registro
    │   ├── menu.html             # Menú de juegos del estudiante
    │   └── panel.html            # Panel docente
    ├── css/                      # styles.css, index.css, roles.css, menu.css, panel.css
    ├── js/
    │   ├── core/                 # utils.js (confeti, estrellas), voz.js
    │   ├── components/           # mascota, atrás, fin, logo, fondo
    │   ├── index.js, roles.js, menu.js, panel.js
    └── games/
        ├── shared/               # juego.js y juego.css (lógica y estilos comunes)
        └── <juego>/              # index.html + <juego>.js + <juego>.css
```

> La carpeta `database` está en `.gitignore`, por lo que el esquema SQL de Supabase no forma parte del repositorio (ver [Base de datos](#base-de-datos)).

## Requisitos

- **Node.js 22 o superior** (requerido por `@supabase/supabase-js`).
- **pnpm** 12.15.0 (el `package.json` lo descarga automáticamente si falta).
- Un proyecto de **Supabase** con el esquema del proyecto creado.

## Instalación y ejecución

```bash
# 1. Clonar el repositorio
git clone <url-del-repositorio>
cd <carpeta-del-proyecto>

# 2. Instalar dependencias del backend
cd backend
pnpm install

# 3. Configurar variables de entorno
cp .env.example .env
# Edita .env con las claves de tu proyecto de Supabase

# 4. Iniciar en desarrollo (con recarga automática)
pnpm dev

# o en producción
pnpm start
```

El servidor Express sirve tanto la API como el frontend, así que no hace falta un servidor aparte:

- Aplicación: <http://localhost:3000/frontend/index.html>
- Health check: <http://localhost:3000/api/health>

## Variables de entorno

Definidas en `backend/.env` (ver `backend/.env.example`):

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `SUPABASE_URL` | Sí | URL del proyecto de Supabase |
| `SUPABASE_PUBLISHABLE_KEY` | Sí | Clave pública (también se acepta `SUPABASE_ANON_KEY`) |
| `SUPABASE_SECRET_KEY` | Sí | Clave secreta de servicio (también se acepta `SUPABASE_SERVICE_ROLE_KEY`). **Nunca** la expongas en el frontend |
| `JWT_SECRET` | Sí | Secreto para firmar los tokens de estudiantes. Mínimo 32 caracteres |
| `PORT` | No | Puerto del servidor (por defecto `3000`) |
| `NODE_ENV` | No | `development` o `production` |
| `CORS_ORIGINS` | No | Orígenes permitidos separados por coma. En producción, si está vacío, CORS queda deshabilitado |

El servidor no arranca si falta alguna variable obligatoria.

### Base de datos

El backend espera, como mínimo, estas tablas y vistas en Supabase:

- Tablas: `docentes`, `grupos`, `estudiantes`, `avatares`, `materias`, `juegos`, `niveles_dificultad`, `partidas`, `respuestas`.
- Vistas: `v_resumen_estudiante`, `v_desempeno_por_juego`.

Los docentes se almacenan en Supabase Auth y su perfil en la tabla `docentes` (mismo `id`). Los niveles usan los códigos `inicial`, `basico`, `intermedio` y `avanzado`.

## Juegos disponibles

| Código | Juego | Habilidad | ¿Tiene niveles? |
| --- | --- | --- | --- |
| `cuantos` | ¿Cuántos? | Conteo | No |
| `sumar` | Sumar | Matemáticas | Sí |
| `restar` | Restar | Matemáticas | Sí |
| `multiplicar` | Multiplicar | Tablas (arrastrar y soltar) | Sí |
| `dividir` | Dividir | Matemáticas y problemas | Sí |
| `lluvia` | Lluvia | Cálculo mental con tiempo | Sí |
| `globos` | Explota globos | Números en palabras | Sí |
| `combinacion` | Combinación | Crucigrama de operaciones | Sí |
| `letra` | Primera letra | Lectoescritura | No |
| `dibujo` | Elige un dibujo | Lectoescritura | No |
| `fabrica` | Fábrica de palabras | Sílabas | Sí |
| `sopa` | Sopa de letras | Vocabulario | Sí |
| `lectura` | Lectura de comprensión | Comprensión lectora | Sí |
| `memoria` | Memoria | Parejas de imágenes | Sí |
| `memo-palabras` | Memo. de palabras | Palabra + dibujo | Sí |

Un juego aparece en el menú según la tabla `juegos` (campos `activo` y `disponible`); si `disponible` es falso se muestra como "Pronto".

## Sistema de puntos

Calculado en el servidor al finalizar la partida (`backend/src/lib/juego.js`, valores en `config.js`):

```
puntos = aciertos × 10 × multiplicador_del_nivel
si aciertos == total y total >= 3  →  puntos × 1.2   (bono por partida perfecta)
```

| Nivel | Multiplicador |
| --- | --- |
| inicial | 1 |
| básico | 1.25 |
| intermedio | 1.5 |
| avanzado | 2 |

Una partida admite un máximo de 50 respuestas. Solo se registra el **primer intento** de cada pregunta.

## API

Todas las rutas cuelgan de `/api`. Las marcadas con 🔒 requieren `Authorization: Bearer <token>`.

### Catálogos (públicos)

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/health` | Estado del servidor |
| GET | `/avatares` | Avatares activos |
| GET | `/niveles` | Niveles de dificultad |
| GET | `/juegos?materia=` | Juegos activos (filtro opcional por materia) |

### Docentes

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/docentes/registro` | Crear cuenta |
| POST | `/docentes/login` | Iniciar sesión (devuelve `access_token`) |
| GET / PATCH 🔒 | `/docentes/me` | Ver / actualizar nombre o contraseña |

### Estudiantes

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/estudiantes/registro` | Registrarse con código de grupo, nombre y PIN |
| POST | `/estudiantes/login` | Iniciar sesión |
| GET / PATCH 🔒 | `/estudiantes/me` | Ver / cambiar nombre o PIN |
| PATCH 🔒 | `/estudiantes/me/avatar` | Cambiar avatar |

### Grupos (docente 🔒)

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/grupos` | Crear grupo (genera código de acceso de 6 caracteres) |
| GET | `/grupos` | Listar mis grupos |
| PATCH | `/grupos/:id` | Renombrar grupo |

### Partidas (estudiante 🔒)

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/partidas` | Iniciar partida (`juego`, `nivel`) |
| POST | `/partidas/:id/respuestas` | Registrar una respuesta |
| POST | `/partidas/:id/finalizar` | Cerrar partida y calcular puntos |
| GET | `/partidas/mias` | Mis partidas (paginado) |
| GET | `/partidas/mias/resumen` | Mi resumen |
| GET | `/partidas/mias/desempeno` | Mi desempeño por juego |
| GET | `/partidas/:id` | Detalle de una partida propia |

### Panel docente 🔒

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/panel/resumen` | Totales y lista de grupos |
| GET | `/panel/grupos/:grupoId/estudiantes?orden=` | Estudiantes (`puntos`, `acierto`, `partidas`, `actividad`, `nombre`) |
| GET | `/panel/grupos/:grupoId/desempeno` | Rendimiento por juego y nivel |
| GET | `/panel/grupos/:grupoId/errores?limit=&juego=` | Preguntas más falladas |
| GET | `/panel/grupos/:grupoId/actividad?dias=` | Partidas y puntos por día |
| GET | `/panel/estudiantes/:id` | Ficha del estudiante |
| GET | `/panel/estudiantes/:id/partidas` | Historial paginado |
| PATCH | `/panel/estudiantes/:id/pin` | Restablecer PIN y desbloquear |
| GET | `/panel/partidas/:partidaId` | Detalle de una partida con sus respuestas |

Los errores devuelven JSON con la forma `{ "error": "mensaje" }` (y `detalles` cuando falla la validación).

## Seguridad

- **Docentes:** autenticación con Supabase Auth; el backend valida el token en cada petición.
- **Estudiantes:** JWT propio firmado con `JWT_SECRET`, con vigencia de 3 horas. El PIN se guarda con hash bcrypt.
- **Bloqueo por intentos:** tras 5 PIN incorrectos la cuenta se bloquea 5 minutos. El docente puede desbloquearla restableciendo el PIN.
- **Rate limit:** 200 solicitudes por 15 minutos en las rutas de login/registro (`/api/docentes`, `/api/estudiantes`). Puedes comprobarlo con `node backend/rate.mjs`.
- **Aislamiento de datos:** cada consulta del panel verifica que el grupo, estudiante o partida pertenezca al docente autenticado.
- **Otros:** Helmet, CORS por lista blanca, límite de 10 kB en el cuerpo de las peticiones, validación con Zod, IDs validados como UUID y protección contra inyección de fórmulas al exportar CSV.

## Cómo agregar un juego nuevo

1. **Base de datos:** inserta el juego en la tabla `juegos` (`codigo`, `nombre`, `descripcion`, `icono_url`, `tiene_niveles`, `activo`, `disponible`, `orden`, materia).
2. **Carpeta:** crea `frontend/games/<codigo>/` con `index.html`, `<codigo>.js` y `<codigo>.css`. El nombre de la carpeta debe coincidir con el `codigo`. Copia la estructura de un juego existente, por ejemplo `sumar`.
3. **Lógica:** en el JS usa las utilidades de `games/shared/juego.js`:
   - `partida.iniciar(JUEGO, NIVEL)` al comenzar.
   - `partida.responder({ enunciado, dada, correcta, tiempoMs })` en el primer intento de cada pregunta.
   - `partida.finalizar()` al terminar, y `showEndModal(score, total, puntos)` para la pantalla final.
   - Define `window.restartGame` para el botón "Jugar otra vez".
4. **Menú:** opcionalmente agrega colores del juego en `TEMAS` dentro de `frontend/js/menu.js`.
5. Si el juego tiene niveles, define un `LEVEL_CONFIG` con las claves `inicial`, `basico`, `intermedio` y `avanzado`, y lee el nivel desde `?nivel=` en la URL.

---

EDUKI — ¡Aprende jugando! 🎉
