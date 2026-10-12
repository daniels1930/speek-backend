-- Datos de prueba de Supercoderosos.
-- Primero levantar la app una vez (synchronize crea las tablas) y luego:
--   docker compose exec -T db psql -U postgres -d supercoderosos_db < db/scripts/inserts.sql
-- Correr una sola vez: las tablas sin campos únicos quedarían duplicadas.
-- Las FK se buscan por nombre (no por id fijo) para que funcione aunque la base ya tenga datos.

-- Insert Roles
INSERT INTO roles (role_name) VALUES
('user'),
('admin')
ON CONFLICT (role_name) DO NOTHING;

-- Insert Permissions: uno por cada acción de la app (los usa @Permissions en los controllers).
-- Si ya existe el código, se actualiza su descripción
INSERT INTO "Permissions" (code, description) VALUES
('create_car', 'Registrar vehículos en mi garage'),
('update_car', 'Editar mis vehículos y elegir el principal'),
('delete_car', 'Eliminar mis vehículos y mi garage'),
('manage_car_photos', 'Subir, editar y quitar fotos de mis vehículos'),
('save_car', 'Favoritos, Dream Garage y seguir vehículos'),
('manage_build', 'Agregar, editar, instalar y eliminar modificaciones de mi build'),
('create_question', 'Preguntar sobre un vehículo'),
('update_question', 'Editar mis preguntas'),
('delete_question', 'Eliminar mis preguntas'),
('create_answer', 'Responder preguntas'),
('update_answer', 'Editar mis respuestas'),
('delete_answer', 'Eliminar mis respuestas'),
('create_post', 'Crear publicaciones'),
('update_post', 'Editar mis publicaciones'),
('delete_post', 'Eliminar mis publicaciones'),
('manage_post_media', 'Agregar y quitar fotos/videos de mis publicaciones'),
('create_comment', 'Comentar y responder comentarios'),
('update_comment', 'Editar mis comentarios'),
('delete_comment', 'Eliminar mis comentarios'),
('like_post', 'Dar y quitar like'),
('save_post', 'Guardar publicaciones'),
('create_group', 'Crear grupos'),
('update_group', 'Editar los grupos que creé'),
('delete_group', 'Eliminar los grupos que creé'),
('join_group', 'Unirme y salir de grupos'),
('follow_user', 'Seguir y dejar de seguir'),
('read_notifications', 'Ver mis notificaciones'),
('update_notifications', 'Marcar como leídas y borrar mis notificaciones'),
('manage_cart', 'Agregar, cambiar y quitar productos de mi carrito'),
('create_order', 'Comprar mi carrito'),
('read_own_orders', 'Ver mis pedidos'),
('read_own_profile', 'Ver mi perfil'),
('update_profile', 'Editar mi perfil'),
('update_account', 'Contraseña, correo, privacidad, notificaciones y cerrar cuenta'),
('read_users', 'Ver el listado completo de usuarios'),
('suspend_user', 'Suspender y reactivar cuentas'),
('delete_user', 'Eliminar cuentas permanentemente'),
('assign_role', 'Asignar roles a otros usuarios'),
('access_admin_panel', 'Entrar al panel de administración'),
('manage_roles', 'Administrar roles, permisos y sus relaciones'),
('manage_shop', 'Administrar productos, categorías, fotos y pedidos de la tienda'),
('manage_catalog', 'Administrar el catálogo de modificaciones del build'),
('moderate_content', 'Editar o eliminar contenido de otros usuarios (moderación)')
ON CONFLICT (code) DO UPDATE SET description = EXCLUDED.description;

-- Insert Role-Permission relationships
-- admin: todos los permisos
INSERT INTO "RolePermissions" (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN "Permissions" p WHERE r.role_name = 'admin'
ON CONFLICT DO NOTHING;
-- user: todo lo de un usuario normal (sin administración ni moderación)
INSERT INTO "RolePermissions" (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN "Permissions" p
WHERE r.role_name = 'user' AND p.code IN ('create_car', 'update_car', 'delete_car', 'manage_car_photos', 'save_car', 'manage_build', 'create_question', 'update_question', 'delete_question', 'create_answer', 'update_answer', 'delete_answer', 'create_post', 'update_post', 'delete_post', 'manage_post_media', 'create_comment', 'update_comment', 'delete_comment', 'like_post', 'save_post', 'create_group', 'update_group', 'delete_group', 'join_group', 'follow_user', 'read_notifications', 'update_notifications', 'manage_cart', 'create_order', 'read_own_orders', 'read_own_profile', 'update_profile', 'update_account')
ON CONFLICT DO NOTHING;

-- Insert Users: el id lo genera la base (en una base nueva quedan 1 admin, 2 juanes, 3 valen, 4 santi).
-- Contraseña de todos: Password123!
INSERT INTO "User" (name, username, email, bio, role_id, password_hash) VALUES
('Admin Speek', 'admin_speek', 'admin@speek.com', 'Platform administrator', (SELECT id FROM roles WHERE role_name = 'admin'), '$2b$10$p687T6V1M96787JY5yerYebfTCQOVPSuygTMS3k0J4xcnPnHfwnBy'),
('Juan Esteban Rios', 'juanes_z', 'juanes@example.com', 'Nissan Z fan, track days on weekends', (SELECT id FROM roles WHERE role_name = 'user'), '$2b$10$p687T6V1M96787JY5yerYebfTCQOVPSuygTMS3k0J4xcnPnHfwnBy'),
('Valentina Gomez', 'valen_moto', 'valen@example.com', 'Naked bikes and mountain roads', (SELECT id FROM roles WHERE role_name = 'user'), '$2b$10$p687T6V1M96787JY5yerYebfTCQOVPSuygTMS3k0J4xcnPnHfwnBy'),
('Santiago Mejia', 'santi_dream', 'santi@example.com', 'No car yet, building my Dream Garage', (SELECT id FROM roles WHERE role_name = 'user'), '$2b$10$p687T6V1M96787JY5yerYebfTCQOVPSuygTMS3k0J4xcnPnHfwnBy')
ON CONFLICT (username) DO NOTHING;

-- Insert Garages (santi_dream no tiene garage todavía)
INSERT INTO "Garage" (user_id) VALUES
((SELECT id FROM "User" WHERE username = 'juanes_z')),
((SELECT id FROM "User" WHERE username = 'valen_moto'))
ON CONFLICT (user_id) DO NOTHING;

-- Insert Cars
INSERT INTO "Car" (user_id, garage_id, name, description, type, brand, model, generation, year, color, motor, potence, transmission, traction, kilometraje, photo, is_principal) VALUES
((SELECT id FROM "User" WHERE username = 'juanes_z'), (SELECT id FROM "Garage" WHERE user_id = (SELECT id FROM "User" WHERE username = 'juanes_z')), 'Z Daily', 'My daily and track car', 'carro', 'Nissan', '370Z', 'Z34', 2015, 'Pearl White', 'VQ37VHR 3.7L V6', '332 hp', 'Manual 6', 'RWD', 68000, 'https://images.example.com/cars/370z.jpg', true),
((SELECT id FROM "User" WHERE username = 'juanes_z'), (SELECT id FROM "Garage" WHERE user_id = (SELECT id FROM "User" WHERE username = 'juanes_z')), 'Type R Project', 'Weekend project car', 'carro', 'Honda', 'Civic Type R', 'FK8', 2018, 'Championship White', 'K20C1 2.0L Turbo', '306 hp', 'Manual 6', 'FWD', 42000, 'https://images.example.com/cars/fk8.jpg', false),
((SELECT id FROM "User" WHERE username = 'valen_moto'), (SELECT id FROM "Garage" WHERE user_id = (SELECT id FROM "User" WHERE username = 'valen_moto')), 'Night Rider', 'Naked bike for the mountains', 'moto', 'Yamaha', 'MT-09', 'Gen 3', 2022, 'Midnight Black', 'CP3 890cc', '117 hp', 'Manual 6', NULL, 15000, 'https://images.example.com/cars/mt09.jpg', true);

-- Insert Car Photos
INSERT INTO "CarPhotos" (car_id, photo_url) VALUES
((SELECT id FROM "Car" WHERE name = 'Z Daily'), 'https://images.example.com/cars/370z-front.jpg'),
((SELECT id FROM "Car" WHERE name = 'Z Daily'), 'https://images.example.com/cars/370z-rear.jpg'),
((SELECT id FROM "Car" WHERE name = 'Night Rider'), 'https://images.example.com/cars/mt09-side.jpg');

-- Insert Modification Catalog (en inglés porque la app es en inglés)
INSERT INTO "ModificationCatalog" (code, name, category) VALUES
('WHEELS_18', '18 inch wheels', 'Wheels'),
('TIRES_PERFORMANCE', 'Performance tires', 'Tires'),
('SUSPENSION_COILOVERS', 'Coilovers', 'Suspension'),
('EXHAUST_CATBACK', 'Cat-back exhaust', 'Exhaust'),
('ENGINE_INTAKE', 'Cold air intake', 'Engine'),
('PERFORMANCE_ECU_TUNE', 'ECU tune', 'Performance'),
('EXTERIOR_SPOILER', 'Rear spoiler', 'Exterior'),
('INTERIOR_BUCKET_SEATS', 'Bucket seats', 'Interior'),
('ELECTRONICS_GENERIC', 'Electronics', 'Electronics'),
('OTHER_GENERIC', 'Other', 'Other')
ON CONFLICT (code) DO NOTHING;

-- Insert Product Categories (en inglés)
INSERT INTO "ProductCategory" (name) VALUES
('Wheels'),
('Tires'),
('Suspension'),
('Exhaust'),
('Performance'),
('Exterior'),
('Interior'),
('Accessories')
ON CONFLICT (name) DO NOTHING;

-- Insert Products
INSERT INTO "Product" (name, description, price, photo, vehicle_type, category_id) VALUES
('Enkei RPF1 18x9.5', 'Lightweight 18 inch racing wheel', 1250000, 'https://images.example.com/shop/rpf1.jpg', 'carro', (SELECT id FROM "ProductCategory" WHERE name = 'Wheels')),
('Invidia Q300 Cat-back', 'Stainless steel cat-back exhaust for 370Z', 3400000, 'https://images.example.com/shop/q300.jpg', 'carro', (SELECT id FROM "ProductCategory" WHERE name = 'Exhaust')),
('BC Racing BR Coilovers', 'Height and damping adjustable coilovers', 5200000, 'https://images.example.com/shop/bc.jpg', 'carro', (SELECT id FROM "ProductCategory" WHERE name = 'Suspension')),
('Akrapovic Slip-On MT-09', 'Titanium slip-on exhaust for Yamaha MT-09', 4100000, 'https://images.example.com/shop/akrapovic.jpg', 'moto', (SELECT id FROM "ProductCategory" WHERE name = 'Exhaust')),
('K&N Cold Air Intake', 'High flow intake kit', 1600000, 'https://images.example.com/shop/kn.jpg', 'carro', (SELECT id FROM "ProductCategory" WHERE name = 'Performance'));

-- Insert Product Photos
INSERT INTO "ProductPhotos" (product_id, photo_url) VALUES
((SELECT id FROM "Product" WHERE name = 'Enkei RPF1 18x9.5'), 'https://images.example.com/shop/rpf1-side.jpg'),
((SELECT id FROM "Product" WHERE name = 'Enkei RPF1 18x9.5'), 'https://images.example.com/shop/rpf1-back.jpg'),
((SELECT id FROM "Product" WHERE name = 'Invidia Q300 Cat-back'), 'https://images.example.com/shop/q300-tips.jpg');

-- Insert Modifications (build del 370Z y de la MT-09)
INSERT INTO "Modifications" (car_id, modification_catalog_id, brand, install_date, description, price, status, product_id) VALUES
((SELECT id FROM "Car" WHERE name = 'Z Daily'), (SELECT id FROM "ModificationCatalog" WHERE code = 'WHEELS_18'), 'Enkei', '2025-03-10', 'Enkei RPF1 in silver', 1250000, 'installed', (SELECT id FROM "Product" WHERE name = 'Enkei RPF1 18x9.5')),
((SELECT id FROM "Car" WHERE name = 'Z Daily'), (SELECT id FROM "ModificationCatalog" WHERE code = 'SUSPENSION_COILOVERS'), 'BC Racing', '2025-06-22', 'Lowered 35 mm for track days', 5200000, 'installed', NULL),
((SELECT id FROM "Car" WHERE name = 'Z Daily'), (SELECT id FROM "ModificationCatalog" WHERE code = 'EXHAUST_CATBACK'), 'Invidia', NULL, 'Next step: Q300 cat-back', 3400000, 'planned', (SELECT id FROM "Product" WHERE name = 'Invidia Q300 Cat-back')),
((SELECT id FROM "Car" WHERE name = 'Night Rider'), (SELECT id FROM "ModificationCatalog" WHERE code = 'EXHAUST_CATBACK'), 'Akrapovic', '2024-11-05', 'Titanium slip-on', 4100000, 'installed', NULL);

-- Insert Modification Photos (antes / después)
INSERT INTO "ModificationPhotos" (modification_id, photo_url, photo_type) VALUES
((SELECT id FROM "Modifications" WHERE description = 'Enkei RPF1 in silver'), 'https://images.example.com/build/370z-stock-wheels.jpg', 'before'),
((SELECT id FROM "Modifications" WHERE description = 'Enkei RPF1 in silver'), 'https://images.example.com/build/370z-rpf1.jpg', 'after'),
((SELECT id FROM "Modifications" WHERE description = 'Titanium slip-on'), 'https://images.example.com/build/mt09-akrapovic.jpg', 'after');

-- Insert Saved Cars (favoritos y Dream Garage)
INSERT INTO "SavedCars" (user_id, car_id, context) VALUES
((SELECT id FROM "User" WHERE username = 'santi_dream'), (SELECT id FROM "Car" WHERE name = 'Z Daily'), 'dream_garage'),
((SELECT id FROM "User" WHERE username = 'santi_dream'), (SELECT id FROM "Car" WHERE name = 'Night Rider'), 'favorite'),
((SELECT id FROM "User" WHERE username = 'valen_moto'), (SELECT id FROM "Car" WHERE name = 'Type R Project'), 'favorite');

-- Insert Groups
INSERT INTO "Group" (name, description, creator_id, photo, related_brand) VALUES
('Nissan Z Club Colombia', 'Owners and fans of the Nissan Z', (SELECT id FROM "User" WHERE username = 'juanes_z'), 'https://images.example.com/groups/zclub.jpg', 'Nissan'),
('Naked Bikes Medellin', 'Weekend rides through Antioquia', (SELECT id FROM "User" WHERE username = 'valen_moto'), 'https://images.example.com/groups/naked.jpg', NULL);

-- Insert Group Members
INSERT INTO "GroupMembers" (group_id, user_id) VALUES
((SELECT id FROM "Group" WHERE name = 'Nissan Z Club Colombia'), (SELECT id FROM "User" WHERE username = 'juanes_z')),
((SELECT id FROM "Group" WHERE name = 'Nissan Z Club Colombia'), (SELECT id FROM "User" WHERE username = 'santi_dream')),
((SELECT id FROM "Group" WHERE name = 'Naked Bikes Medellin'), (SELECT id FROM "User" WHERE username = 'valen_moto'));

-- Insert Followers
INSERT INTO "Followers" (follower_user_id, followed_user_id) VALUES
((SELECT id FROM "User" WHERE username = 'valen_moto'), (SELECT id FROM "User" WHERE username = 'juanes_z')),
((SELECT id FROM "User" WHERE username = 'santi_dream'), (SELECT id FROM "User" WHERE username = 'juanes_z')),
((SELECT id FROM "User" WHERE username = 'juanes_z'), (SELECT id FROM "User" WHERE username = 'valen_moto'));

-- Insert Posts
INSERT INTO "Post" (user_id, description, car_id, group_id) VALUES
((SELECT id FROM "User" WHERE username = 'juanes_z'), 'New wheels on the Z, what do you think?', (SELECT id FROM "Car" WHERE name = 'Z Daily'), NULL),
((SELECT id FROM "User" WHERE username = 'valen_moto'), 'Sunday ride to Santa Fe de Antioquia', (SELECT id FROM "Car" WHERE name = 'Night Rider'), (SELECT id FROM "Group" WHERE name = 'Naked Bikes Medellin'));

-- Insert Post Media
INSERT INTO "PostMedia" (post_id, media_url, media_type) VALUES
((SELECT id FROM "Post" WHERE description = 'New wheels on the Z, what do you think?'), 'https://images.example.com/posts/z-wheels.jpg', 'photo'),
((SELECT id FROM "Post" WHERE description = 'Sunday ride to Santa Fe de Antioquia'), 'https://videos.example.com/posts/ride.mp4', 'video');

-- Insert Likes
INSERT INTO "Likes" (post_id, user_id) VALUES
((SELECT id FROM "Post" WHERE description = 'New wheels on the Z, what do you think?'), (SELECT id FROM "User" WHERE username = 'valen_moto')),
((SELECT id FROM "Post" WHERE description = 'New wheels on the Z, what do you think?'), (SELECT id FROM "User" WHERE username = 'santi_dream'));

-- Insert Comments (un comentario raíz con una respuesta)
INSERT INTO "Comments" (post_id, user_id, parent_comment_id, content) VALUES
((SELECT id FROM "Post" WHERE description = 'New wheels on the Z, what do you think?'), (SELECT id FROM "User" WHERE username = 'valen_moto'), NULL, 'They look amazing! What offset?');
INSERT INTO "Comments" (post_id, user_id, parent_comment_id, content) VALUES
((SELECT id FROM "Post" WHERE description = 'New wheels on the Z, what do you think?'), (SELECT id FROM "User" WHERE username = 'juanes_z'), (SELECT id FROM "Comments" WHERE content = 'They look amazing! What offset?'), 'Thanks! +15 all around');

-- Insert Saved Posts
INSERT INTO "SavedPost" (user_id, post_id) VALUES
((SELECT id FROM "User" WHERE username = 'santi_dream'), (SELECT id FROM "Post" WHERE description = 'New wheels on the Z, what do you think?'));

-- Insert Notifications
INSERT INTO "Notifications" (user_id, type, reference_type, reference_id, message) VALUES
((SELECT id FROM "User" WHERE username = 'juanes_z'), 'new_follower', 'user', NULL, 'valen_moto started following you'),
((SELECT id FROM "User" WHERE username = 'juanes_z'), 'new_comment', 'post', (SELECT id FROM "Post" WHERE description = 'New wheels on the Z, what do you think?'), 'valen_moto commented on your post');

-- Insert Cart (santi_dream tiene productos sin comprar)
INSERT INTO "Cart" (user_id, product_id, quantity) VALUES
((SELECT id FROM "User" WHERE username = 'santi_dream'), (SELECT id FROM "Product" WHERE name = 'Enkei RPF1 18x9.5'), 4),
((SELECT id FROM "User" WHERE username = 'santi_dream'), (SELECT id FROM "Product" WHERE name = 'K&N Cold Air Intake'), 1);

-- Insert Orders with their items (compra ya hecha por juanes_z)
WITH new_order AS (
  INSERT INTO "Orders" (user_id, total, status)
  VALUES ((SELECT id FROM "User" WHERE username = 'juanes_z'), 5000000, 'completed')
  RETURNING id
)
INSERT INTO "OrderItems" (order_id, product_id, quantity, price_at_purchase)
SELECT new_order.id, (SELECT id FROM "Product" WHERE name = 'Enkei RPF1 18x9.5'), 4, 1250000 FROM new_order;

-- Insert Questions with their answers
WITH new_question AS (
  INSERT INTO "Question" (titulo, question_text, car_id, from_user_id, modification_id)
  VALUES ('Coilover setup', 'What spring rates are you running on the BC coilovers?', (SELECT id FROM "Car" WHERE name = 'Z Daily'), (SELECT id FROM "User" WHERE username = 'valen_moto'), (SELECT id FROM "Modifications" WHERE description = 'Lowered 35 mm for track days'))
  RETURNING id
)
INSERT INTO "Answers" (question_id, user_id, answer_text)
SELECT new_question.id, (SELECT id FROM "User" WHERE username = 'juanes_z'), '10k front and 8k rear, very good on track' FROM new_question;
