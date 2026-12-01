-- Publicaciones de ejemplo para ver el feed con fotos y probar "Load more".
-- Se corre después de inserts.sql. Se puede correr varias veces: no duplica.
-- Fotos: Unsplash (licencia gratuita).

BEGIN;

CREATE TEMP TABLE demo_posts (username text, description text, photo text, hours_ago int, likes text[]) ON COMMIT DROP;

INSERT INTO demo_posts VALUES
('juanes_z', 'Finally finished the detailing. That paint is unreal in the sun.', 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?fm=jpg&w=1200&q=80&fit=crop', 2, ARRAY['valen_moto','santi_dream']::text[]),
('santi_dream', 'Parking lot find. Would you keep it black or wrap it?', 'https://images.unsplash.com/photo-1506610654-064fbba4780c?fm=jpg&w=1200&q=80&fit=crop', 5, ARRAY['juanes_z']::text[]),
('valen_moto', 'This engine bay build took two years. Respect.', 'https://images.unsplash.com/photo-1776176359255-235a39d722f8?fm=jpg&w=1200&q=80&fit=crop', 9, ARRAY['juanes_z','santi_dream']::text[]),
('juanes_z', 'New headlights installed. Night drives hit different now.', 'https://images.unsplash.com/photo-1556448851-9359658faa54?fm=jpg&w=1200&q=80&fit=crop', 14, ARRAY['santi_dream']::text[]),
('santi_dream', 'Red coupe at the meet today. Dream Garage material.', 'https://images.unsplash.com/photo-1484136063621-1acbc3b4ec98?fm=jpg&w=1200&q=80&fit=crop', 20, ARRAY['valen_moto','juanes_z']::text[]),
('valen_moto', 'Wild graphics at the show this weekend. Love it or hate it?', 'https://images.unsplash.com/photo-1776176359215-d4b2b8c8d16e?fm=jpg&w=1200&q=80&fit=crop', 26, ARRAY[]::text[]),
('juanes_z', 'Sunday meetup in Cali was packed. Who else was there?', 'https://images.unsplash.com/photo-1552458693-b34517c16f32?fm=jpg&w=1200&q=80&fit=crop', 32, ARRAY['valen_moto']::text[]),
('santi_dream', 'Back roads and fall colors. Best drive of the year.', 'https://images.unsplash.com/photo-1494697536454-6f39e2cc972d?fm=jpg&w=1200&q=80&fit=crop', 40, ARRAY['juanes_z']::text[]),
('valen_moto', 'Drift day. The turbo is finally dialed in.', 'https://images.unsplash.com/photo-1788451091236-888b1315c3fe?fm=jpg&w=1200&q=80&fit=crop', 50, ARRAY['juanes_z','santi_dream']::text[]),
('juanes_z', 'Any recommendations for a good ceramic coating shop?', 'https://images.unsplash.com/photo-1566009002888-a8e15b0e1650?fm=jpg&w=1200&q=80&fit=crop', 60, ARRAY[]::text[]),
('santi_dream', 'Yellow M3 spotted downtown. Instant favorite.', 'https://images.unsplash.com/photo-1590424599820-0e7a41598db9?fm=jpg&w=1200&q=80&fit=crop', 72, ARRAY['valen_moto']::text[]),
('valen_moto', 'Those orange wheels on grey. Yes or no?', 'https://images.unsplash.com/photo-1758675704087-503c955e1763?fm=jpg&w=1200&q=80&fit=crop', 84, ARRAY['juanes_z','santi_dream']::text[]);

INSERT INTO "Post" (user_id, description, created_at)
SELECT u.id, d.description, now() - make_interval(hours => d.hours_ago)
FROM demo_posts d
JOIN "User" u ON u.username = d.username
WHERE NOT EXISTS (SELECT 1 FROM "Post" p WHERE p.description = d.description);

INSERT INTO "PostMedia" (post_id, media_url, media_type)
SELECT p.id, d.photo, 'photo'
FROM demo_posts d
JOIN "Post" p ON p.description = d.description
WHERE NOT EXISTS (SELECT 1 FROM "PostMedia" m WHERE m.post_id = p.id);

INSERT INTO "Likes" (post_id, user_id)
SELECT p.id, u.id
FROM demo_posts d
JOIN "Post" p ON p.description = d.description
CROSS JOIN LATERAL unnest(d.likes) AS liker(username)
JOIN "User" u ON u.username = liker.username
WHERE NOT EXISTS (SELECT 1 FROM "Likes" l WHERE l.post_id = p.id AND l.user_id = u.id);

-- Fotos extra en la primera publicación, para probar las flechas del carrusel
INSERT INTO "PostMedia" (post_id, media_url, media_type)
SELECT p.id, u.url, 'photo'
FROM "Post" p
CROSS JOIN (VALUES
  ('https://images.unsplash.com/photo-1552458526-7fe72702ae33?fm=jpg&w=1200&q=80&fit=crop'),
  ('https://images.unsplash.com/photo-1522813592722-0650544ffe03?fm=jpg&w=1200&q=80&fit=crop'),
  ('https://images.unsplash.com/photo-1573997770833-8a5a7967bb75?fm=jpg&w=1200&q=80&fit=crop')
) AS u(url)
WHERE p.description = 'Finally finished the detailing. That paint is unreal in the sun.'
AND NOT EXISTS (SELECT 1 FROM "PostMedia" m WHERE m.post_id = p.id AND m.media_url = u.url);

-- Reemplazar URLs ficticias (images.example.com / videos.example.com) en los posts del seed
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
