-- Datos de demostración de la tienda, con precios en dólares (USD) y fotos reales de Unsplash (licencia gratuita).
-- Se corre DESPUÉS de inserts.sql y se puede correr varias veces: es idempotente y no duplica.
-- Uso: docker compose exec -T db psql -U postgres -d supercoderosos_db < db/scripts/shop-demo.sql

BEGIN;

-- Fotos reales de repuestos y modificaciones (Unsplash)
CREATE TEMP TABLE demo_shop_photo (key text PRIMARY KEY, url text) ON COMMIT DROP;
INSERT INTO demo_shop_photo VALUES
  ('wheels-main',    'https://images.unsplash.com/photo-1611633235555-45e252fe48c8?fm=jpg&w=1200&q=80&fit=crop'),
  ('wheels-side',    'https://images.unsplash.com/photo-1770750942596-be791b5d0ffe?fm=jpg&w=1200&q=80&fit=crop'),
  ('wheels-back',    'https://images.unsplash.com/photo-1580273916550-e323be2ae537?fm=jpg&w=1200&q=80&fit=crop'),
  ('exhaust-main',   'https://images.unsplash.com/photo-1760821388066-a7c910bc39bd?fm=jpg&w=1200&q=80&fit=crop'),
  ('exhaust-tips',   'https://images.unsplash.com/photo-1692309175422-b9d614f4764e?fm=jpg&w=1200&q=80&fit=crop'),
  ('coilovers-main', 'https://images.unsplash.com/photo-1760836395716-7dd00b71311a?fm=jpg&w=1200&q=80&fit=crop'),
  ('coilovers-2',    'https://images.unsplash.com/photo-1760836395763-25ea44ae8145?fm=jpg&w=1200&q=80&fit=crop'),
  ('moto-exhaust',   'https://images.unsplash.com/photo-1785100304380-6284a9e4de2d?fm=jpg&w=1200&q=80&fit=crop'),
  ('moto-exhaust-2', 'https://images.unsplash.com/photo-1786011625634-872c2772b79b?fm=jpg&w=1200&q=80&fit=crop'),
  ('intake-main',    'https://images.unsplash.com/photo-1654616111851-5394318e3279?fm=jpg&w=1200&q=80&fit=crop'),
  ('intake-2',       'https://images.unsplash.com/photo-1594573677313-757d4aeea449?fm=jpg&w=1200&q=80&fit=crop');

-- 1. Actualizar precios en USD y foto principal de los productos del seed
UPDATE "Product" p
SET price = v.price,
    photo = (SELECT url FROM demo_shop_photo WHERE key = v.photo_key)
FROM (VALUES
  ('Enkei RPF1 18x9.5',       1250, 'wheels-main'),
  ('Invidia Q300 Cat-back',    890, 'exhaust-main'),
  ('BC Racing BR Coilovers',  1150, 'coilovers-main'),
  ('Akrapovic Slip-On MT-09', 1300, 'moto-exhaust'),
  ('K&N Cold Air Intake',      350, 'intake-main')
) AS v(name, price, photo_key)
WHERE p.name = v.name;

-- 2. Reemplazar fotos ficticias (images.example.com) en la galería de productos y asegurar fotos reales
DELETE FROM "ProductPhotos" WHERE photo_url LIKE 'https://images.example.com/%';

CREATE TEMP TABLE demo_product_gallery (product_name text, photo_key text) ON COMMIT DROP;
INSERT INTO demo_product_gallery VALUES
  ('Enkei RPF1 18x9.5',       'wheels-side'),
  ('Enkei RPF1 18x9.5',       'wheels-back'),
  ('Invidia Q300 Cat-back',   'exhaust-tips'),
  ('BC Racing BR Coilovers',  'coilovers-2'),
  ('Akrapovic Slip-On MT-09', 'moto-exhaust-2'),
  ('K&N Cold Air Intake',     'intake-2');

INSERT INTO "ProductPhotos" (product_id, photo_url)
SELECT p.id, ph.url
FROM demo_product_gallery g
JOIN "Product" p ON p.name = g.product_name
JOIN demo_shop_photo ph ON ph.key = g.photo_key
WHERE NOT EXISTS (
  SELECT 1 FROM "ProductPhotos" pp
  WHERE pp.product_id = p.id AND pp.photo_url = ph.url
);

-- 3. Ajustar a USD los pedidos existentes que quedaron con precios antiguos en pesos (> 100000)
UPDATE "OrderItems" oi
SET price_at_purchase = p.price
FROM "Product" p
WHERE oi.product_id = p.id
  AND oi.price_at_purchase > 100000;

UPDATE "Orders" o
SET total = sub.new_total
FROM (
  SELECT order_id, SUM(price_at_purchase * quantity) AS new_total
  FROM "OrderItems"
  GROUP BY order_id
) AS sub
WHERE o.id = sub.order_id
  AND o.total > 100000;

-- 4. Ajustar a USD las modificaciones del seed por si garage-demo.sql aún no se ha corrido
UPDATE "Modifications" m
SET price = v.price
FROM (VALUES
  ('Enkei RPF1 in silver',         1250),
  ('Lowered 35 mm for track days', 1150),
  ('Next step: Q300 cat-back',      890),
  ('Titanium slip-on',             1300)
) AS v(description, price)
WHERE m.description = v.description
  AND m.price > 100000;

COMMIT;
