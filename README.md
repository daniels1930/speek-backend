<p align="center">
  <img src="https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExb2pueHIzaW56aDZwZHBqbDFxamVnMW9xOXVnZWtvNmhxbHMyNW5zYSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/h4T7ZXKvTyVksNC7Nr/giphy.gif" width="600" alt="Sports car banner"/>
</p>

# Supercoderosos — Backend

## El proyecto

Los amantes de los carros y las motos no tienen un lugar centralizado para encontrar información de vehículos, conectar con gente que comparte su pasión o comprar repuestos para modificar su vehículo. Hoy tienen que saltar entre Marketplace, Facebook e Instagram para hacer cosas que deberían estar en una sola plataforma.

Este proyecto resuelve eso: un espacio donde los dueños de vehículos documentan la evolución de su build, la comparten con una comunidad que de verdad la entiende y encuentran los repuestos que necesitan, todo en un solo lugar.

La plataforma gira alrededor de cuatro elementos: el **vehículo**, su **build** (modificaciones), la **comunidad** que sigue esa evolución y la **tienda** donde se encuentran los repuestos.

Este repositorio contiene el **backend**, hecho con NestJS y TypeORM.

**En producción (Railway):**
- API: https://backend-speek-262-production-48e6f1bb.up.railway.app
- Documentación (Swagger): https://backend-speek-262-production-48e6f1bb.up.railway.app/docs

## Funcionalidades

- **Cuentas:** registro, inicio de sesión con JWT, recuperación de contraseña, cierre de sesión, perfil, privacidad y preferencias de notificaciones.
- **Administración:** listado de usuarios, suspender o reactivar cuentas, asignar roles, eliminar cuentas, panel de resumen, y roles y permisos.
- **Garage:** vehículos (carros y motos) con especificaciones, foto principal y galería, y un vehículo principal.
- **Perfil del vehículo:** build, publicaciones, preguntas y respuestas (con la etiqueta OWNER), favoritos y seguidores.
- **Build:** historial de modificaciones por categoría y fecha, con estado instalada o planeada, fotos de antes y después, y agregar productos de la tienda.
- **Discover:** buscador de vehículos, usuarios y marcas, filtros, destacados y builds populares.
- **Comunidad:** publicaciones con fotos y videos, likes, comentarios con respuestas y publicaciones guardadas.
- **Grupos y social:** grupos por temática, miembros, seguidores y notificaciones.
- **Dream Garage:** lista de vehículos deseados.
- **Tienda:** productos, categorías, fotos, carrito y pedidos.

## Tecnologías

- **Framework:** NestJS (Node.js + TypeScript)
- **ORM:** TypeORM
- **Base de datos:** PostgreSQL
- **Infraestructura local:** Docker Compose
- **Autenticación:** JWT (Passport) con roles y permisos
- **Documentación:** Swagger (OpenAPI)
- **Despliegue:** Docker (Dockerfile multi-stage) en Railway
- **Pruebas:** Jest (unitarias) y Postman (integración)

---

## 1. Requisitos

- [Node.js](https://nodejs.org/) 20 o superior, y npm
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (para la base de datos)
- [Postman](https://www.postman.com/downloads/) (para probar la API)

## 2. Instalación y ejecución

```bash
git clone https://github.com/daniels1930/speek-backend.git
cd speek-backend
npm install
cp .env.example .env
```

En el `.env`, pon un valor propio en `JWT_SECRET` (cualquier texto largo y difícil de adivinar). Las demás variables ya funcionan para desarrollo local:

| Variable | Para qué sirve |
|---|---|
| `POSTGRES_*` | Conexión a la base de datos (el contenedor expone el puerto `5433`) |
| `PORT` | Puerto de la API (por defecto `3000`) |
| `JWT_SECRET` | Clave con la que se firman los tokens |
| `JWT_EXPIRES_IN` | Duración del token (por defecto `1h`) |
| `PUBLIC_APP_URL` | Dirección que usan los links para compartir |

Levanta la base de datos y la API:

```bash
docker compose up -d
npm run start:dev
```

La primera vez que arranca, TypeORM crea las tablas solo (`synchronize: true`). Cuando veas `Backend corriendo en http://localhost:3000`, abre **otra terminal** y carga los datos de prueba:

```bash
docker compose exec -T db psql -U postgres -d supercoderosos_db < db/scripts/inserts.sql
```

El seed se corre **una sola vez**: si lo corres otra vez, se duplican los datos. Para empezar de cero, mira la sección [Reiniciar la base de datos](#10-reiniciar-la-base-de-datos).

Después carga las fotos reales y los builds de ejemplo (vehículos, mejoras instaladas y planeadas). Este script sí se puede correr varias veces:

```bash
docker compose exec -T db psql -U postgres -d supercoderosos_db < db/scripts/garage-demo.sql
```

Y los del Dream Garage y las preguntas de los vehículos (también se puede correr varias veces):

```bash
docker compose exec -T db psql -U postgres -d supercoderosos_db < db/scripts/community-demo.sql
```

Y los precios en dólares y fotos reales de la tienda (también se puede correr varias veces):

```bash
docker compose exec -T db psql -U postgres -d supercoderosos_db < db/scripts/shop-demo.sql
```

La API queda en `http://localhost:3000` y su documentación en `http://localhost:3000/docs`.

## 3. Usuarios de prueba (seed)

Todos tienen la contraseña **`Password123!`**.

| id | Usuario | Correo | Rol | Qué tiene |
|---|---|---|---|---|
| 1 | `admin_speek` | admin@speek.com | admin | Todos los permisos |
| 2 | `juanes_z` | juanes@example.com | user | 2 carros con build, posts, grupo, un pedido |
| 3 | `valen_moto` | valen@example.com | user | 1 moto, posts, grupo |
| 4 | `santi_dream` | santi@example.com | user | Sin vehículo: Dream Garage y carrito |

## 4. Autenticación

1. Inicia sesión con `POST /auth/login`:
   ```json
   { "login": "juanes_z", "password": "Password123!" }
   ```
   `login` puede ser el correo o el username.
2. Copia el `access_token` de la respuesta.
3. Mándalo en cada petición protegida con el header `Authorization: Bearer <access_token>`. En Postman: pestaña **Authorization** → **Bearer Token**.

Cómo funcionan los permisos:
- Los endpoints **públicos** (ver vehículos, posts, productos…) no piden token.
- El resto pide token (**401** sin token) y el **permiso** que corresponde a cada acción (**403** si no lo tiene).
- El rol `user` puede hacer todo lo de un usuario normal. El rol `admin` además administra usuarios, roles, la tienda y el catálogo del build.
- Solo el dueño puede editar o borrar lo suyo (**403** si es de otra persona).
- El usuario siempre sale del token: si mandas `user_id` en el body, responde **400**.
- El token dura 1 hora. Si da **401**, vuelve a iniciar sesión.

## 5. Documentación con Swagger

Con la API corriendo, abre **`http://localhost:3000/docs`** (o en producción: https://backend-speek-262-production-48e6f1bb.up.railway.app/docs). Ahí están todos los endpoints agrupados por módulo, con lo que reciben y lo que responden.

Para probar un endpoint desde el navegador:
1. Abre el endpoint → **Try it out** → llena los datos → **Execute**.
2. Para los que tienen candado 🔒: ejecuta `POST /auth/login`, copia el `access_token`, haz clic en **Authorize** (arriba a la derecha), pégalo y acepta. Desde ahí todos los endpoints protegidos usan ese token.

Cómo está armado:
- `src/main.ts` crea la página en la ruta `/docs` (`SwaggerModule.setup`).
- El plugin de Swagger en `nest-cli.json` lee los DTOs y sus validaciones (`@IsEmail`, `@MinLength`…) para documentar los body automáticamente.
- Cada controller tiene `@ApiTags` (la sección) y cada endpoint `@ApiOperation` (qué hace). Los filtros opcionales usan `@ApiQuery`.
- El decorador `@Permissions(...)` además marca el endpoint con el candado y documenta las respuestas 401 y 403.

## 6. Probar con Postman (recomendado)

En la carpeta `postman/` está la colección completa, con pruebas automáticas. Cubre **todas las rutas de la API** (171), con 236 peticiones y 336 pruebas:

1. Postman → **Import** → arrastra `postman/speek-backend.postman_collection.json`.
2. Clic derecho en la colección → **Run collection** → **Run**.
3. Se corre en orden (carpetas 00 a 99) y todo debe salir en verde.

La colección inicia sesión sola, guarda los ids que va creando y al final borra lo que creó. Cada petición dice en su nombre quién la hace (`ADMIN:`, `USER:`, `OTRO USER:`, `NUEVO:`, `TEMPORAL:`, `SIN TOKEN:`). Algunas están hechas para fallar a propósito (401, 403, 400…) y así comprobar la seguridad: si responden lo que dicen, pasan en verde. Más detalles en [`postman/README.md`](postman/README.md).

**Contra producción:** cambia la variable `baseUrl` de la colección a `https://backend-speek-262-production-48e6f1bb.up.railway.app` (con `https` y **sin** `/` al final). Ahí todo pasa menos `Restablecer contraseña con el token`: en producción la API no devuelve el `reset_token` por seguridad (en una app real llegaría por correo), así que esa prueba no tiene con qué restablecer.

## 7. Cómo probar cada funcionalidad

Si quieres probar una por una a mano, usa estos endpoints. "Público" no pide token; los demás piden iniciar sesión.

### Cuentas
| Qué probar | Endpoint |
|---|---|
| Crear cuenta (la foto es opcional) | `POST /auth/register` con `name`, `username`, `email`, `password` y `picture` opcional |
| Iniciar sesión con correo o username | `POST /auth/login` |
| Responder si tiene vehículo (después de registrarse) | `PATCH /users/me/onboarding` con `{ "has_vehicle": true }` |
| Recuperar contraseña | `POST /auth/forgot-password` → en desarrollo devuelve `reset_token` (en producción no) → `POST /auth/reset-password` con `token` y `newPassword` |
| Ver quién soy | `GET /auth/me` |
| Cerrar sesión (el token deja de servir) | `POST /auth/logout` |

### Perfil y configuración
| Qué probar | Endpoint |
|---|---|
| Ver mi perfil (vehículos, builds, posts, grupos) | `GET /users/me` |
| Ver el perfil de otro usuario | `GET /users/:id` (público, respeta su privacidad) |
| Editar foto, nombre, username y biografía | `PATCH /users/me` |
| Cambiar contraseña | `PATCH /users/me/password` con `currentPassword`, `newPassword` y `confirmPassword` |
| Cambiar correo | `PATCH /users/me/email` con `email` y `password` |
| Privacidad | `PATCH /users/me/privacy` con `show_email`, `show_vehicles`, `show_posts` o `show_groups` |
| Preferencias de notificaciones | `PATCH /users/me/notification-settings` con `notify_questions`, `notify_follows`, `notify_comments` o `notify_likes` |
| Cerrar mi cuenta | `POST /users/me/close` con `password` y `confirm: true` |

### Administración (como `admin_speek`)
| Qué probar | Endpoint |
|---|---|
| Panel de resumen | `GET /users/admin/summary` |
| Listado y búsqueda de usuarios | `GET /users?search=juan&status=active` |
| Suspender o reactivar | `PATCH /users/:id/suspend` y `PATCH /users/:id/reactivate` |
| Asignar rol | `PATCH /users/:id/role` con `{ "role": "admin" }` |
| Eliminar cuenta con todo su contenido | `DELETE /users/:id` |
| Roles y permisos | `/roles`, `/permissions` y `/role-permissions` |

### Garage y vehículos
| Qué probar | Endpoint |
|---|---|
| Agregar vehículo (crea el garage si no existe) | `POST /car` con `name`, `type` (`carro`/`moto`), `brand`, `model` y specs opcionales |
| Ver My Garage | `GET /garage/user/:userId` o `GET /car/user/:userId` (público) |
| Perfil del vehículo | `GET /car/:id` (público) |
| Galería de fotos | `POST /car-photos` con `carId` y `photo_url`, y `GET /car-photos/car/:carId` |
| Editar vehículo | `PATCH /car/:id` |
| Elegir el principal | `PATCH /car/:id/principal` |
| Eliminar vehículo (con fotos, build y preguntas) | `DELETE /car/:id` |
| Compartir el perfil | `GET /car/:id/share` |
| Favoritos, Dream Garage y seguir vehículo | `POST /saved-cars` con `carId` y `context` (`favorite`, `dream_garage` o `following`); ver con `GET /saved-cars/me?context=...`; quitar con `DELETE /saved-cars/:id` |
| Seguidores de un vehículo | `GET /saved-cars/car/:carId?context=following` |

### Discover
| Qué probar | Endpoint (todos públicos) |
|---|---|
| Buscador de vehículos, usuarios y marcas | `GET /car/search?q=nissan` |
| Filtros combinados | `GET /car/filter?type=moto&brand=yamaha` o `?text=370z` |
| Destacados | `GET /car/featured` o `?type=moto&limit=4` |
| Builds populares | `GET /car/popular-builds` |
| Publicaciones recientes | `GET /post` |

### Build
| Qué probar | Endpoint |
|---|---|
| Catálogo de tipos de modificación | `GET /modification-catalog?category=Wheels` (crear o editar: solo admin) |
| Agregar modificación | `POST /modifications` con `carId`, `modificationCatalogId`, `status` (`installed`/`planned`) y opcionales `name`, `brand`, `install_date`, `description`, `price` |
| Fotos de antes y después | `POST /modification-photos` con `modificationId`, `photo_url` y `photo_type` (`before`/`after`) |
| Build actual, planeadas e historial | `GET /modifications/car/:carId/current`, `/planned` y `/history` |
| Pasar de planeada a instalada | `PATCH /modifications/:id/install` |
| Agregar un producto de la tienda al build | `POST /modifications/from-product` con `carId` y `productId` |
| Editar o eliminar | `PATCH /modifications/:id` y `DELETE /modifications/:id` |

### Preguntas y respuestas
| Qué probar | Endpoint |
|---|---|
| Preguntar sobre un vehículo (opcional: ligada a una modificación) | `POST /question` con `carId`, `titulo`, `questionText` y `modificationId` opcional |
| Ver las preguntas de un vehículo | `GET /question/car/:carId` (público) |
| Responder (el dueño sale con la etiqueta OWNER) | `POST /answers` con `questionId` y `answerText` |
| Notificación al dueño | El dueño la ve en `GET /notifications` |

### Comunidad
| Qué probar | Endpoint |
|---|---|
| Crear publicación (opcional: ligada a mi vehículo o a un grupo) | `POST /post` con `description`, y opcionales `car_id` y `group_id` |
| Agregar fotos o videos | `POST /post-media` con `post_id`, `media_url` y `media_type` (`photo`/`video`) |
| Posts de un vehículo o de un grupo | `GET /post/car/:carId` y `GET /post/group/:groupId` |
| Like | `POST /likes`, `POST /likes/toggle` o `DELETE /likes/:postId`; ver con `GET /likes/post/:postId` |
| Comentar y responder | `POST /comments` con `post_id`, `content` y `parent_comment_id` opcional; ver con `GET /comments/post/:postId` |
| Guardar publicación | `POST /saved-post`, `GET /saved-post/me` y `DELETE /saved-post/:postId` |
| Compartir | `GET /post/:id/share` |

### Grupos, seguidores y notificaciones
| Qué probar | Endpoint |
|---|---|
| Crear grupo (el creador queda como miembro) | `POST /group` con `name`, y opcionales `description`, `photo` y `related_brand` |
| Explorar y buscar grupos | `GET /group?search=drift` (busca en nombre, descripción y marca) |
| Unirse o salir | `POST /group-members` con `group_id`, y `DELETE /group-members/:id` |
| Seguir a un usuario | `POST /followers` con `followed_user_id`; dejar de seguir con `DELETE /followers/:id` |
| Seguidores y seguidos | `GET /followers?followed_user_id=2` y `GET /followers?follower_user_id=2` |
| Mis notificaciones | `GET /notifications?is_read=false` y `PATCH /notifications/:id` con `is_read: true` |

### Tienda
| Qué probar | Endpoint |
|---|---|
| Explorar, buscar, filtrar y ordenar | `GET /product?search=enkei&category_id=1&vehicle_type=carro&sort_by=price&order=DESC` (público) |
| Detalle del producto | `GET /product/:id` (público) |
| Administrar productos, categorías y fotos | `/product`, `/product-category` y `/product-photos` (solo admin) |
| Agregar al carrito | `POST /cart` con `product_id` y `quantity` |
| Revisar el carrito (con total) | `GET /cart/me`; cambiar cantidad con `PATCH /cart/:id`; quitar con `DELETE /cart/:id` |
| Resumen antes de comprar | `GET /orders/checkout-preview` |
| Comprar | `POST /orders` (vacía el carrito y crea el pedido como `pending`) |
| Mis pedidos | `GET /orders/me` y `GET /orders/:id` |
| Completar o cancelar un pedido | `PATCH /orders/:id` con `status` (solo admin) |

## 8. Despliegue (Docker + Railway)

La API está desplegada en [Railway](https://railway.app) con su propia base de datos PostgreSQL.

### Dockerfile multi-stage

El `Dockerfile` arma la imagen en 3 etapas:

1. **deps:** instala todas las dependencias con `npm ci` (versiones exactas del `package-lock.json`).
2. **builder:** compila TypeScript a JavaScript (`npm run build` → `dist/`).
3. **runner:** imagen final con solo las dependencias de producción (`npm ci --omit=dev`) y la carpeta `dist/`. Arranca con `node dist/main`.

Solo la última etapa llega a producción, así que la imagen queda liviana (sin TypeScript, Jest ni herramientas de desarrollo). El `.dockerignore` evita copiar `node_modules`, `dist` y el `.env` al construirla.

Para probar el build de la imagen en local:

```bash
docker build -t speek-backend .
```

### Cómo está configurado Railway

1. Un servicio **PostgreSQL** (Railway genera las credenciales y el volumen persistente).
2. Un servicio con este repositorio de GitHub, rama **`main`**, con **Builder: Dockerfile**.
3. Las variables del backend:

| Variable | Valor en Railway |
|---|---|
| `POSTGRES_HOST` | `postgres.railway.internal` (red privada de Railway, no la IP pública) |
| `POSTGRES_PORT` | `5432` |
| `POSTGRES_USER` | `postgres` |
| `POSTGRES_PASSWORD` | la `PGPASSWORD` del servicio de Postgres |
| `POSTGRES_DB` | `railway` |
| `PORT` | `3000` |
| `JWT_SECRET` | un secreto distinto al de desarrollo |
| `JWT_EXPIRES_IN` | `1h` |
| `PUBLIC_APP_URL` | el dominio público de Railway |

4. Un dominio público generado en **Settings → Networking**.

Cada push o merge a `main` vuelve a desplegar la API automáticamente. Para ver la base de producción desde DBeaver se usa el acceso público del servicio de Postgres (**Settings → Networking**); si el proveedor de internet no resuelve el dominio `*.proxy.rlwy.net`, se pone su IP (`dig +short <dominio>`).

## 9. Comandos útiles

| Comando | Qué hace |
|---|---|
| `npm run start:dev` | Arranca la API y se reinicia con cada cambio |
| `npm run build` | Compila el proyecto en `dist/` |
| `npm run lint` | Revisa el código con oxlint |
| `npm test` | Corre las pruebas unitarias |
| `docker build -t speek-backend .` | Construye la imagen de producción |

## 10. Reiniciar la base de datos

Para borrar todos los datos y empezar de cero:

```bash
docker compose exec -T db psql -U postgres -d supercoderosos_db -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
```

Después reinicia la API (para que TypeORM vuelva a crear las tablas) y vuelve a cargar el seed.

## 11. Problemas comunes

| Problema | Solución |
|---|---|
| `401 Unauthorized` | Falta el token o ya venció (dura 1 hora): vuelve a iniciar sesión |
| `EADDRINUSE: address already in use :::3000` | Ya hay otra API corriendo en el puerto 3000: ciérrala o cambia `PORT` en el `.env` |
| `The container name "/postgres-db" is already in use` | Otro proyecto usa ese nombre de contenedor: cambia `POSTGRES_CONTAINER_NAME` en el `.env` |
| `The "user" role does not exist` al registrarse | Falta cargar el seed (paso 2) |
| La API no arranca por `JWT_SECRET` | Copia las variables `JWT_*` de `.env.example` a tu `.env` |
| En Postman contra Railway todo da `404` | El `baseUrl` termina en `/` (queda `//auth/...`) o usa `http`: debe ser `https://...railway.app` sin `/` al final |

## 12. Estructura del proyecto

```
src/
├── auth/          # registro, login, JWT, usuarios, roles y permisos
├── vehicles/      # car, garage, car-photos, saved-cars
├── build/         # modification-catalog, modifications, modification-photos
├── qa/            # question, answers
├── community/     # post, post-media, comments, likes, saved-post
├── social/        # group, group-members, followers, notifications
├── shop/          # product, product-category, product-photos, cart, orders, order-items
├── entities/      # entidades de TypeORM (tablas)
└── main.ts        # arranque de la app (ValidationPipe global y Swagger en /docs)
db/scripts/inserts.sql   # datos de prueba (seed)
postman/                 # colección de Postman con pruebas automáticas
Dockerfile               # imagen de producción (multi-stage) para Railway
.dockerignore            # lo que no entra en la imagen
docker-compose.yml       # PostgreSQL local
```
