-- Datos de demostración del Dream Garage y de las preguntas de los vehículos.
-- Se corre DESPUÉS de inserts.sql y garage-demo.sql (con el backend ya arrancado una vez, para
-- que existan la tabla AnswerLikes y la columna parent_id). Se puede correr varias veces.
-- Uso: docker compose exec -T db psql -U postgres -d supercoderosos_db < db/scripts/community-demo.sql

BEGIN;

-- 1. Vehículos de santi_dream y valen_moto (fotos reales de Unsplash) para guardarlos en el Dream Garage
INSERT INTO "Car" (user_id, garage_id, name, description, type, brand, model, generation, year, color, motor, potence, transmission, traction, kilometraje, photo, is_principal)
SELECT u.id, g.id, v.name, v.description, v.type::"Car_type_enum", v.brand, v.model, v.generation, v.year, v.color, v.motor, v.potence, v.transmission, v.traction, v.km, v.photo, false
FROM (VALUES
  ('santi_dream', 'Crimson Drift', 'Built for drift days, still street legal', 'carro', 'Nissan', '180SX', 'S13', 1996, 'Rosso · Gloss', 'SR20DET 2.0L Turbo', '320 hp', 'Manual 5', 'RWD', 142000, 'https://images.unsplash.com/photo-1484136063621-1acbc3b4ec98?fm=jpg&w=1600&q=80&fit=crop'),
  ('santi_dream', 'Sun Burst', 'Weekend car with a loud attitude', 'carro', 'BMW', 'M4', 'F82', 2018, 'Giallo · Gloss', 'S55 3.0L Twin Turbo', '480 hp', 'Automatic 7', 'RWD', 36000, 'https://images.unsplash.com/photo-1590424599820-0e7a41598db9?fm=jpg&w=1600&q=80&fit=crop'),
  ('valen_moto', 'Night Shift', 'Track toy that still sees the night streets', 'carro', 'Porsche', '911 GT3 RS', '992', 2023, 'Graphite · Satin', '4.0L Flat Six', '518 hp', 'PDK 7', 'RWD', 8000, 'https://images.unsplash.com/photo-1758675704087-503c955e1763?fm=jpg&w=1600&q=80&fit=crop'),
  ('valen_moto', 'Black Mamba', 'Muscle car for the long highway nights', 'carro', 'Dodge', 'Challenger R/T', 'LC', 2019, 'Midnight Black · Gloss', 'HEMI 5.7L V8', '375 hp', 'Automatic 8', 'RWD', 41000, 'https://images.unsplash.com/photo-1506610654-064fbba4780c?fm=jpg&w=1600&q=80&fit=crop')
) AS v(username, name, description, type, brand, model, generation, year, color, motor, potence, transmission, traction, km, photo)
JOIN "User" u ON u.username = v.username
LEFT JOIN "Garage" g ON g.user_id = u.id
WHERE NOT EXISTS (SELECT 1 FROM "Car" c WHERE c.user_id = u.id AND c.name = v.name);

-- Galería: la foto principal
INSERT INTO "CarPhotos" (car_id, photo_url)
SELECT c.id, c.photo FROM "Car" c
WHERE c.name IN ('Crimson Drift', 'Sun Burst', 'Night Shift', 'Black Mamba')
  AND NOT EXISTS (SELECT 1 FROM "CarPhotos" p WHERE p.car_id = c.id);

-- Unas mejoras por vehículo (el número de mods sale en las tarjetas)
INSERT INTO "Modifications" (car_id, modification_catalog_id, name, brand, install_date, description, price, status)
SELECT c.id, mc.id, v.name, v.brand, v.install_date::date, NULL, v.price, v.status::"Modifications_status_enum"
FROM (VALUES
  ('Crimson Drift', 'Coilovers', 'BC Racing BR coilovers', 'BC Racing', '2025-03-10', 1300, 'installed'),
  ('Crimson Drift', '18 inch wheels', 'Work Meister S1', 'Work', '2025-04-02', 3200, 'installed'),
  ('Crimson Drift', 'ECU tune', 'Standalone ECU', 'Haltech', '2025-06-20', 1800, 'installed'),
  ('Crimson Drift', 'Bucket seats', 'Bride Zeta IV', 'Bride', NULL, 1500, 'planned'),
  ('Sun Burst', 'Cat-back exhaust', 'Akrapovic Evolution', 'Akrapovic', '2025-02-14', 4800, 'installed'),
  ('Sun Burst', '18 inch wheels', 'HRE P101', 'HRE', '2025-05-01', 6200, 'installed'),
  ('Sun Burst', 'Rear spoiler', 'Carbon ducktail', 'Seibon', NULL, 900, 'planned'),
  ('Night Shift', 'Performance tires', 'Michelin Pilot Sport Cup 2', 'Michelin', '2025-01-20', 2400, 'installed'),
  ('Night Shift', 'Rear spoiler', 'Swan neck wing', 'Porsche', '2025-01-20', 0, 'installed'),
  ('Night Shift', '18 inch wheels', 'Orange forged wheels', 'BBS', '2025-07-08', 7800, 'installed'),
  ('Night Shift', 'Cat-back exhaust', 'Titanium exhaust', 'Akrapovic', NULL, 9500, 'planned'),
  ('Black Mamba', 'Cold air intake', 'Mopar cold air intake', 'Mopar', '2024-11-03', 450, 'installed'),
  ('Black Mamba', 'Cat-back exhaust', 'Borla ATAK', 'Borla', '2025-03-22', 1700, 'installed'),
  ('Black Mamba', 'ECU tune', 'Stage 1 tune', 'Diablosport', NULL, 600, 'planned')
) AS v(car_name, catalog_name, name, brand, install_date, price, status)
JOIN "Car" c ON c.name = v.car_name
JOIN "ModificationCatalog" mc ON mc.name = v.catalog_name
WHERE NOT EXISTS (SELECT 1 FROM "Modifications" m WHERE m.car_id = c.id AND m.name = v.name);

-- 2. Dream Garage de juanes_z, santi_dream y valen_moto (con fechas de guardado distintas)
INSERT INTO "SavedCars" (user_id, car_id, context, created_at)
SELECT u.id, c.id, 'dream_garage', now() - v.ago::interval
FROM (VALUES
  ('juanes_z', 'Night Shift', '2 hours'),
  ('juanes_z', 'Crimson Drift', '5 days'),
  ('juanes_z', 'Sun Burst', '9 days'),
  ('juanes_z', 'Night Rider', '2 weeks'),
  ('juanes_z', 'Black Mamba', '1 month'),
  ('santi_dream', 'Night Shift', '3 days'),
  ('santi_dream', 'Grey Ghost', '1 week'),
  ('valen_moto', 'Z Daily', '4 days'),
  ('valen_moto', 'Sun Burst', '6 days'),
  ('valen_moto', 'Crimson Drift', '3 weeks')
) AS v(username, car_name, ago)
JOIN "User" u ON u.username = v.username
JOIN "Car" c ON c.name = v.car_name
WHERE NOT EXISTS (
  SELECT 1 FROM "SavedCars" s
  WHERE s.user_id = u.id AND s.car_id = c.id AND s.context = 'dream_garage'
);

-- 3. Preguntas sobre el Z Daily de juanes_z (y una de juanes_z sobre el Night Shift)
INSERT INTO "Question" (titulo, question_text, car_id, from_user_id, modification_id, created_at)
SELECT v.titulo, v.question_text, c.id, u.id,
  (SELECT m.id FROM "Modifications" m WHERE m.car_id = c.id AND m.name = v.mod_name),
  now() - v.ago::interval
FROM (VALUES
  ('Z Daily', 'santi_dream', 'Which exhaust brand did you use?', 'Thinking about the same setup on my car. Is it loud enough to hear over the intake?', 'Invidia Q300 cat-back', '3 days'),
  ('Z Daily', 'santi_dream', 'Is it the original color?', 'Looks deeper than factory white in the photos.', NULL, '1 week'),
  ('Night Shift', 'juanes_z', 'Are the orange wheels forged?', 'They look amazing on the graphite paint. Any rub at full lock?', 'Orange forged wheels', '1 day')
) AS v(car_name, username, titulo, question_text, mod_name, ago)
JOIN "Car" c ON c.name = v.car_name
JOIN "User" u ON u.username = v.username
WHERE NOT EXISTS (SELECT 1 FROM "Question" q WHERE q.car_id = c.id AND q.titulo = v.titulo);

-- Respuestas (las del dueño salen con OWNER). Primero las directas y luego las que responden
-- a otra respuesta (parent): en una sola consulta la respuesta padre todavía no existiría
CREATE TEMP TABLE demo_answer (titulo text, username text, answer_text text, parent_text text, ago text) ON COMMIT DROP;
INSERT INTO demo_answer VALUES
  ('Which exhaust brand did you use?', 'juanes_z', 'Invidia Q300, still planned. I want it louder than stock but with no drone on the highway.', NULL, '2 days'),
  ('Which exhaust brand did you use?', 'valen_moto', 'I had the Q300 on my old car. Zero drone at 100 km/h, you will like it.', 'Invidia Q300, still planned. I want it louder than stock but with no drone on the highway.', '1 day'),
  ('Coilover setup', 'santi_dream', 'Same kit on mine. Firm but fine for a daily once you soften the damping a few clicks.', NULL, '5 days'),
  ('Coilover setup', 'juanes_z', 'Agreed: 10 clicks from full soft on the street, full stiff only at the track.', 'Same kit on mine. Firm but fine for a daily once you soften the damping a few clicks.', '4 days'),
  ('Are the orange wheels forged?', 'valen_moto', 'Yes, BBS forged. No rub at all, it already had the right offset.', NULL, '20 hours');

INSERT INTO "Answers" (question_id, user_id, answer_text, parent_id, created_at)
SELECT q.id, u.id, v.answer_text, NULL, now() - v.ago::interval
FROM demo_answer v
JOIN "Question" q ON q.titulo = v.titulo
JOIN "User" u ON u.username = v.username
WHERE v.parent_text IS NULL
  AND NOT EXISTS (SELECT 1 FROM "Answers" a WHERE a.question_id = q.id AND a.answer_text = v.answer_text);

INSERT INTO "Answers" (question_id, user_id, answer_text, parent_id, created_at)
SELECT q.id, u.id, v.answer_text, p.id, now() - v.ago::interval
FROM demo_answer v
JOIN "Question" q ON q.titulo = v.titulo
JOIN "User" u ON u.username = v.username
JOIN "Answers" p ON p.question_id = q.id AND p.answer_text = v.parent_text
WHERE NOT EXISTS (SELECT 1 FROM "Answers" a WHERE a.question_id = q.id AND a.answer_text = v.answer_text);

-- Si una respuesta de demo quedó sin su respuesta padre, se cuelga de ella
UPDATE "Answers" a SET parent_id = p.id
FROM demo_answer v
JOIN "Question" q ON q.titulo = v.titulo
JOIN "Answers" p ON p.question_id = q.id AND p.answer_text = v.parent_text
WHERE a.question_id = q.id AND a.answer_text = v.answer_text AND a.parent_id IS DISTINCT FROM p.id;

-- Likes en las respuestas
INSERT INTO "AnswerLikes" (answer_id, user_id)
SELECT a.id, u.id
FROM (VALUES
  ('Invidia Q300, still planned.%', 'santi_dream'),
  ('Invidia Q300, still planned.%', 'valen_moto'),
  ('10k front and 8k rear%', 'santi_dream'),
  ('Same kit on mine.%', 'valen_moto'),
  ('Same kit on mine.%', 'juanes_z'),
  ('Agreed: 10 clicks%', 'valen_moto'),
  ('Yes, BBS forged.%', 'juanes_z')
) AS v(answer_like, username)
JOIN "Answers" a ON a.answer_text LIKE v.answer_like
JOIN "User" u ON u.username = v.username
ON CONFLICT DO NOTHING;

-- 4. Fotos reales para los grupos del seed (images.example.com no existe)
UPDATE "Group"
SET photo = 'https://images.unsplash.com/photo-1647943093662-9ac4566c2f29?fm=jpg&w=1600&q=80&fit=crop'
WHERE name = 'Nissan Z Club Colombia'
  AND (photo IS NULL OR photo LIKE 'https://images.example.com/%');

UPDATE "Group"
SET photo = 'https://images.unsplash.com/photo-1611112443065-18ba328bf289?fm=jpg&w=1600&q=80&fit=crop'
WHERE name = 'Naked Bikes Medellin'
  AND (photo IS NULL OR photo LIKE 'https://images.example.com/%');

-- 5. Media real para los posts del seed (images.example.com y videos.example.com no existen)
UPDATE "PostMedia" pm
SET media_url = 'https://images.unsplash.com/photo-1611633235555-45e252fe48c8?fm=jpg&w=1200&q=80&fit=crop',
    media_type = 'photo'
FROM "Post" p
WHERE pm.post_id = p.id
  AND p.description = 'New wheels on the Z, what do you think?'
  AND pm.media_url LIKE 'https://images.example.com/%';

UPDATE "PostMedia" pm
SET media_url = 'https://images.unsplash.com/photo-1629134038107-ccfec7d2192a?fm=jpg&w=1200&q=80&fit=crop',
    media_type = 'photo'
FROM "Post" p
WHERE pm.post_id = p.id
  AND p.description = 'Sunday ride to Santa Fe de Antioquia'
  AND (pm.media_url LIKE 'https://videos.example.com/%' OR pm.media_url LIKE 'https://images.example.com/%');

COMMIT;
