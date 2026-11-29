-- Datos de demostración del garaje y los builds, con fotos reales de Unsplash (licencia gratuita).
-- Se corre DESPUÉS de inserts.sql y se puede correr varias veces: solo agrega o arregla lo que falte.
-- Uso: docker compose exec -T db psql -U postgres -d supercoderosos_db < db/scripts/garage-demo.sql

BEGIN;

-- Fotos de Unsplash en el tamaño que usa la app
CREATE TEMP TABLE demo_photo (key text PRIMARY KEY, url text) ON COMMIT DROP;
INSERT INTO demo_photo VALUES
  -- Vehículos
  ('370z',          'https://images.unsplash.com/photo-1647943093662-9ac4566c2f29?fm=jpg&w=1600&q=80&fit=crop'),
  ('370z-2',        'https://images.unsplash.com/photo-1644582304243-6b5018815668?fm=jpg&w=1600&q=80&fit=crop'),
  ('370z-3',        'https://images.unsplash.com/photo-1647943093017-8a1ddce030c2?fm=jpg&w=1600&q=80&fit=crop'),
  ('type-r',        'https://images.unsplash.com/photo-1731947735301-de293d179403?fm=jpg&w=1600&q=80&fit=crop'),
  ('mt09',          'https://images.unsplash.com/photo-1611112443065-18ba328bf289?fm=jpg&w=1600&q=80&fit=crop'),
  ('mt09-2',        'https://images.unsplash.com/photo-1629134038107-ccfec7d2192a?fm=jpg&w=1600&q=80&fit=crop'),
  -- Mejoras
  ('wheels',        'https://images.unsplash.com/photo-1611633235555-45e252fe48c8?fm=jpg&w=1200&q=80&fit=crop'),
  ('wheels-2',      'https://images.unsplash.com/photo-1770750942596-be791b5d0ffe?fm=jpg&w=1200&q=80&fit=crop'),
  ('coilovers',     'https://images.unsplash.com/photo-1760836395716-7dd00b71311a?fm=jpg&w=1200&q=80&fit=crop'),
  ('coilovers-2',   'https://images.unsplash.com/photo-1760836395763-25ea44ae8145?fm=jpg&w=1200&q=80&fit=crop'),
  ('exhaust',       'https://images.unsplash.com/photo-1760821388066-a7c910bc39bd?fm=jpg&w=1200&q=80&fit=crop'),
  ('exhaust-2',     'https://images.unsplash.com/photo-1692309175422-b9d614f4764e?fm=jpg&w=1200&q=80&fit=crop'),
  ('engine',        'https://images.unsplash.com/photo-1688885387668-cb2238bd3822?fm=jpg&w=1200&q=80&fit=crop'),
  ('engine-2',      'https://images.unsplash.com/photo-1654616111851-5394318e3279?fm=jpg&w=1200&q=80&fit=crop'),
  ('engine-3',      'https://images.unsplash.com/photo-1781454278699-684ec678944d?fm=jpg&w=1200&q=80&fit=crop'),
  ('engine-4',      'https://images.unsplash.com/photo-1594573677313-757d4aeea449?fm=jpg&w=1200&q=80&fit=crop'),
  ('moto-exhaust',  'https://images.unsplash.com/photo-1785100304380-6284a9e4de2d?fm=jpg&w=1200&q=80&fit=crop'),
  ('moto-exhaust-2','https://images.unsplash.com/photo-1786011625634-872c2772b79b?fm=jpg&w=1200&q=80&fit=crop'),
  ('moto-brake',    'https://images.unsplash.com/photo-1631734076801-b2c1e044f834?fm=jpg&w=1200&q=80&fit=crop'),
  ('moto-tires',    'https://images.unsplash.com/photo-1558980394-4c7c9299fe96?fm=jpg&w=1200&q=80&fit=crop'),
  ('moto-tires-2',  'https://images.unsplash.com/photo-1763244737839-220b4cd0259e?fm=jpg&w=1200&q=80&fit=crop');

-- 1. Fotos reales en lugar de las de ejemplo (images.example.com no existe)
UPDATE "Car" SET photo = (SELECT url FROM demo_photo WHERE key = '370z')
WHERE name = 'Z Daily' AND (photo IS NULL OR photo LIKE 'https://images.example.com/%');
UPDATE "Car" SET photo = (SELECT url FROM demo_photo WHERE key = 'type-r')
WHERE name = 'Type R Project' AND (photo IS NULL OR photo LIKE 'https://images.example.com/%');
UPDATE "Car" SET photo = (SELECT url FROM demo_photo WHERE key = 'mt09')
WHERE name = 'Night Rider' AND (photo IS NULL OR photo LIKE 'https://images.example.com/%');

UPDATE "CarPhotos" SET photo_url = (SELECT url FROM demo_photo WHERE key = '370z-2')
WHERE photo_url = 'https://images.example.com/cars/370z-front.jpg';
UPDATE "CarPhotos" SET photo_url = (SELECT url FROM demo_photo WHERE key = '370z-3')
WHERE photo_url = 'https://images.example.com/cars/370z-rear.jpg';
UPDATE "CarPhotos" SET photo_url = (SELECT url FROM demo_photo WHERE key = 'mt09-2')
WHERE photo_url = 'https://images.example.com/cars/mt09-side.jpg';

-- 2. Cuatro vehículos más para juanes_z, cada uno con su foto
INSERT INTO "Car" (user_id, garage_id, name, description, type, brand, model, generation, year, color, motor, potence, transmission, traction, kilometraje, photo, is_principal)
SELECT u.id, g.id, v.name, v.description, v.type::"Car_type_enum", v.brand, v.model, v.generation, v.year, v.color, v.motor, v.potence, v.transmission, v.traction, v.km, v.photo, false
FROM "User" u
JOIN "Garage" g ON g.user_id = u.id
CROSS JOIN (VALUES
  ('Grey Ghost', 'Daily driver with a track day habit', 'carro', 'BMW', 'M4 Competition', 'G82', 2021, 'Brooklyn Grey', 'S58 3.0L Twin Turbo', '503 hp', 'Automatic 8', 'RWD', 18000, 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=1600'),
  ('Blue Thunder', 'V8 project, slowly getting louder', 'carro', 'Chevrolet', 'Camaro SS', '6th Gen', 2019, 'Hyper Blue', 'LT1 6.2L V8', '455 hp', 'Manual 6', 'RWD', 31000, 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1600'),
  ('Rosso', 'Sunday canyon bike', 'moto', 'Ducati', 'SuperSport 950 S', NULL, 2022, 'Ducati Red', 'Testastretta 937cc', '110 hp', 'Manual 6', NULL, 9000, 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=1600'),
  ('Orange Line', 'First bike, track trained', 'moto', 'KTM', 'RC 390', NULL, 2020, 'White Orange', '373cc Single', '43 hp', 'Manual 6', NULL, 21000, 'https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=1600')
) AS v(name, description, type, brand, model, generation, year, color, motor, potence, transmission, traction, km, photo)
WHERE u.username = 'juanes_z'
  AND NOT EXISTS (SELECT 1 FROM "Car" c WHERE c.user_id = u.id AND c.name = v.name);

-- Galería de los vehículos nuevos (la misma foto principal)
INSERT INTO "CarPhotos" (car_id, photo_url)
SELECT c.id, c.photo FROM "Car" c
WHERE c.user_id = (SELECT id FROM "User" WHERE username = 'juanes_z')
  AND c.name IN ('Grey Ghost', 'Blue Thunder', 'Rosso', 'Orange Line')
  AND NOT EXISTS (SELECT 1 FROM "CarPhotos" p WHERE p.car_id = c.id);

-- 3. Las mejoras del seed con nombre y precio en dólares, como las muestra la app
UPDATE "Modifications" m SET name = v.name, price = v.price
FROM (VALUES
  ('Enkei RPF1 in silver', 'Enkei RPF1 18x9.5', 1900),
  ('Lowered 35 mm for track days', 'BC Racing BR coilovers', 1150),
  ('Next step: Q300 cat-back', 'Invidia Q300 cat-back', 890),
  ('Titanium slip-on', 'Akrapovic titanium slip-on', 1300)
) AS v(description, name, price)
WHERE m.description = v.description AND m.name IS NULL;

-- 4. Más mejoras instaladas y planeadas (por nombre del vehículo y del catálogo)
INSERT INTO "Modifications" (car_id, modification_catalog_id, name, brand, install_date, description, price, status)
SELECT c.id, cat.id, m.name, m.brand, m.install_date::date, m.description, m.price, m.status::"Modifications_status_enum"
FROM (VALUES
  ('Z Daily', 'PERFORMANCE_ECU_TUNE', 'Stage 1 ECU tune', 'EcuTek', '2025-09-14', 'Smoother throttle and a cleaner pull to redline', 650, 'installed'),
  ('Z Daily', 'ENGINE_INTAKE', 'Injen cold air intake', 'Injen', '2025-08-02', 'That VQ sound, louder', 350, 'installed'),
  ('Type R Project', 'PERFORMANCE_ECU_TUNE', 'Hondata FlashPro tune', 'Hondata', '2025-02-01', 'Stage 1 map', 700, 'installed'),
  ('Type R Project', 'WHEELS_18', 'Volk TE37 Saga', 'Rays', NULL, 'Saving for these', 4200, 'planned'),
  ('Night Rider', 'SUSPENSION_COILOVERS', 'Öhlins rear shock', 'Öhlins', '2025-05-20', 'Set up for two-up mountain rides', 1100, 'installed'),
  ('Night Rider', 'TIRES_PERFORMANCE', 'Pirelli Diablo Rosso IV', 'Pirelli', '2025-07-11', NULL, 380, 'installed'),
  ('Grey Ghost', 'EXHAUST_CATBACK', 'Akrapovic Evolution exhaust', 'Akrapovic', '2025-03-10', 'Titanium cat-back', 5200, 'installed'),
  ('Grey Ghost', 'SUSPENSION_COILOVERS', 'KW V3 coilovers', 'KW', '2025-06-02', 'Street and track setup', 2900, 'installed'),
  ('Grey Ghost', 'PERFORMANCE_ECU_TUNE', 'Stage 1 tune', 'Bootmod3', NULL, 'Planned for the winter', 600, 'planned'),
  ('Blue Thunder', 'ENGINE_INTAKE', 'Cold air intake', 'K&N', '2024-11-20', NULL, 450, 'installed'),
  ('Blue Thunder', 'WHEELS_18', '20 inch forged wheels', 'Forgestar', NULL, 'Saving for these', 3800, 'planned'),
  ('Blue Thunder', 'EXTERIOR_SPOILER', 'ZL1 rear spoiler', 'GM', NULL, NULL, 900, 'planned'),
  ('Rosso', 'EXHAUST_CATBACK', 'Termignoni slip-on', 'Termignoni', '2025-04-15', NULL, 1400, 'installed'),
  ('Orange Line', 'TIRES_PERFORMANCE', 'Track tires', 'Pirelli', '2025-01-08', 'Diablo Supercorsa', 320, 'installed'),
  ('Orange Line', 'SUSPENSION_COILOVERS', 'Rear shock upgrade', 'Öhlins', NULL, NULL, 1100, 'planned')
) AS m(car_name, catalog_code, name, brand, install_date, description, price, status)
JOIN "Car" c ON c.name = m.car_name
JOIN "ModificationCatalog" cat ON cat.code = m.catalog_code
WHERE NOT EXISTS (SELECT 1 FROM "Modifications" x WHERE x.car_id = c.id AND x.name = m.name);

-- 5. Fotos de las mejoras instaladas (las de ejemplo se reemplazan)
DELETE FROM "ModificationPhotos" WHERE photo_url LIKE 'https://images.example.com/%';

CREATE TEMP TABLE demo_mod_photo (mod_name text, photo_key text) ON COMMIT DROP;
INSERT INTO demo_mod_photo VALUES
  ('Enkei RPF1 18x9.5', 'wheels'),
  ('Enkei RPF1 18x9.5', 'wheels-2'),
  ('BC Racing BR coilovers', 'coilovers'),
  ('Stage 1 ECU tune', 'engine-3'),
  ('Injen cold air intake', 'engine-2'),
  ('Hondata FlashPro tune', 'engine'),
  ('Akrapovic titanium slip-on', 'moto-exhaust'),
  ('Öhlins rear shock', 'moto-brake'),
  ('Pirelli Diablo Rosso IV', 'moto-tires'),
  ('Akrapovic Evolution exhaust', 'exhaust'),
  ('Akrapovic Evolution exhaust', 'exhaust-2'),
  ('KW V3 coilovers', 'coilovers-2'),
  ('Cold air intake', 'engine-4'),
  ('Termignoni slip-on', 'moto-exhaust-2'),
  ('Track tires', 'moto-tires-2');

-- Si una foto de demo ya no le corresponde a su mejora, se quita (así correrlo otra vez no acumula fotos)
DELETE FROM "ModificationPhotos" y
USING "Modifications" x
WHERE y.modification_id = x.id
  AND x.name IN (SELECT mod_name FROM demo_mod_photo)
  AND y.photo_url LIKE 'https://images.unsplash.com/%'
  AND y.photo_url NOT IN (
    SELECT p.url FROM demo_mod_photo f JOIN demo_photo p ON p.key = f.photo_key WHERE f.mod_name = x.name
  );

INSERT INTO "ModificationPhotos" (modification_id, photo_url, photo_type)
SELECT x.id, p.url, 'after'
FROM demo_mod_photo f
JOIN "Modifications" x ON x.name = f.mod_name
JOIN demo_photo p ON p.key = f.photo_key
WHERE NOT EXISTS (SELECT 1 FROM "ModificationPhotos" y WHERE y.modification_id = x.id AND y.photo_url = p.url);

-- 6. Foto de "antes" de cada mejora instalada: el vehículo como venía (su foto principal).
--    La de "después" es la de la pieza (paso 5)
INSERT INTO "ModificationPhotos" (modification_id, photo_url, photo_type)
SELECT x.id, c.photo, 'before'
FROM "Modifications" x
JOIN "Car" c ON c.id = x.car_id
WHERE x.status = 'installed'
  AND x.name IN (SELECT mod_name FROM demo_mod_photo)
  AND c.photo IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "ModificationPhotos" y WHERE y.modification_id = x.id AND y.photo_type = 'before');

COMMIT;
