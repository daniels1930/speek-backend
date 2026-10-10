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
Cada corrida crea un usuario `qa_<número>` y la carpeta **99 - Limpieza** lo borra al final.

## 4. Quién hace cada petición

El nombre de cada petición empieza con quién la hace. El token ya viene puesto en la pestaña **Authorization**:

| Prefijo | Authorization | Usuario |
|---|---|---|
| `ADMIN:` | Bearer Token `{{tokenAdmin}}` | admin@speek.com (admin) |
| `JUANES:` | Bearer Token `{{tokenJuanes}}` | juanes_z (user, dueño de los carros 1 y 2) |
| `VALEN:` | Bearer Token `{{tokenValen}}` | valen_moto (user, dueña del carro 3) |
| `PRUEBA:` | Bearer Token `{{tokenPrueba}}` | el usuario nuevo de cada corrida |
| `SIN TOKEN:` | No Auth | visitante |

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
