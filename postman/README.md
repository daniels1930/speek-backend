# Cómo probar el backend con Postman

## 1. Levantar el backend

```bash
docker compose up -d
npm install
npm run start:dev
```

La primera vez (o si cambió el seed), con el backend ya corriendo una vez para que se creen las tablas:

```bash
docker compose exec -T db psql -U postgres -d supercoderosos_db < db/scripts/inserts.sql
```

En el `.env` tienen que estar `JWT_SECRET` y `JWT_EXPIRES_IN` (copiarlos de `.env.example`).

## 2. Importar la colección

Postman → **Import** → arrastrar `postman/speek-backend.postman_collection.json`.
Si ya tenían una versión vieja importada, bórrenla primero.

## 3. Correrla completa

Clic derecho en la colección → **Run collection** → **Run**.
Se corre en orden (carpetas 00 → 99) y debe salir todo en verde.

No hay que copiar tokens ni ids: cada petición guarda lo que crea y las siguientes lo usan.
Cada corrida registra un usuario **NUEVO** (`qa_<número>`) y la carpeta **99 - Limpieza** lo borra al final.

La colección cubre **todas las rutas de la API** (171): 236 peticiones con 336 pruebas.

### Contra producción (Railway)

En la pestaña **Variables** de la colección, cambiar `baseUrl` a `https://backend-speek-262-production-48e6f1bb.up.railway.app` (con `https` y **sin** `/` al final; si no, todo da 404).
Ahí pasa todo menos `Restablecer contraseña con el token`: en producción la API no devuelve el `reset_token` por seguridad.
Ojo: cada corrida crea y borra datos en la base de producción y deja un usuario `tmp_<número>` con la cuenta cerrada.

## 4. Quién hace cada petición

El nombre de cada petición empieza con **quién la hace** (por rol). El token ya viene puesto en la pestaña **Authorization**:

| Prefijo | Authorization | Quién es |
|---|---|---|
| `ADMIN:` | Bearer Token `{{tokenAdmin}}` | admin@speek.com (rol admin) |
| `USER:` | Bearer Token `{{tokenUser}}` | juanes_z (rol user, dueño de los carros 1 y 2) |
| `OTRO USER:` | Bearer Token `{{tokenOtroUser}}` | valen_moto (rol user): la "otra persona", para probar que no se puede tocar lo ajeno |
| `NUEVO:` | Bearer Token `{{tokenNuevo}}` | usuario que se registra al empezar cada corrida y se borra al final |
| `TEMPORAL:` | Bearer Token `{{tokenTemp}}` | usuario que la carpeta 99 registra solo para probar el cierre de cuenta |
| `SIN TOKEN:` | No Auth | visitante (sin sesión) |

**¿Por qué NUEVO?** Para probar registro, cambiar contraseña o correo, comprar, cerrar sesión, etc. sin dañar a los usuarios del seed.
**¿Por qué USER y OTRO USER?** Hacen falta dos usuarios normales distintos para probar los 403 (ej. `OTRO USER: Editar vehículo ajeno`).

Contraseña de los usuarios del seed: `Password123!`

## 5. Probar una petición suelta

1. Correr primero el login de ese usuario en la carpeta **00 - Auth** (ej. `SIN TOKEN: Login ADMIN` para las `ADMIN:`).
2. Las que usan ids (`{{carId}}`, `{{postId}}`…) necesitan haber corrido antes la petición que los crea.
3. Si da **401**, el token está vacío o venció (dura 1 hora): vuelvan a correr el login.

## 6. Qué significan los errores esperados

Algunas peticiones están hechas para fallar y así comprobar la seguridad. Su nombre lo dice:

- **401**: sin token o token inválido.
- **403**: no tiene permiso, o el recurso es de otra persona.
- **400**: datos inválidos, o se mandó `user_id` en el body (el usuario siempre sale del token).
- **404**: no existe.
- **409**: está repetido o ya estaba en ese estado.

Si la petición dice que espera 403 y responde 403, **está bien**: el test pasa en verde.
