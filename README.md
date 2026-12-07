# COSMIX 2.0

Tienda de belleza / accesorios con React + Vite + Supabase.

## Nuevas funciones (v2+)

1. **Historial de mis pedidos** – Guardado local de pedidos del dispositivo + seguimiento por código.
2. **Elegir fecha de entrega** – Campo de fecha en el checkout.
3. **Compartir catálogo** – Botón de compartir (Web Share API o copiar enlace).
4. **Pantalla de bienvenida** – Splash la primera vez que entra el cliente.
5. **Más sonidos y efectos** – SFX adicionales + partículas de temporada.
6. **Inicio con todos los productos** – Botón “Ver todo el catálogo” + vista completa.
7. **Temas por temporada** – Navidad, San Valentín, Día de la Madre, Halloween, Pascua (desde Ajustes del admin).
8. **Música suave** – Ambiente generativo por tema, apagada por defecto, el cliente la activa.
9. **Alerta de productos sin ventas** – En el Panel del admin, con botón para poner oferta rápida.

## Variables de entorno (Vercel)

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
VITE_ADMIN_EMAIL=tu@email.com   # opcional: oculta el campo email en login
```

## Cambios necesarios en Supabase

Ejecuta esto en el **SQL Editor** de Supabase:

```sql
-- 1) Columnas nuevas en settings (tema + imagen QR de pago)
ALTER TABLE settings ADD COLUMN IF NOT EXISTS theme text DEFAULT 'default';
ALTER TABLE settings ADD COLUMN IF NOT EXISTS qr_image text;

-- 2) (Opcional pero recomendado) Fecha de entrega en pedidos
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_date date;

-- 3) Si tu función create_order aún no acepta p_delivery_date,
--    actualízala para recibir el parámetro y guardarlo, o
--    el frontend ya hace fallback: concatena la fecha en la dirección.

-- Ejemplo de firma ampliada (ajusta a tu función real):
-- CREATE OR REPLACE FUNCTION create_order(
--   p_name text, p_phone text, p_address text, p_payment text,
--   p_items jsonb, p_delivery_date date DEFAULT NULL
-- ) ...
-- INSERT INTO orders (..., delivery_date) VALUES (..., p_delivery_date);

-- 4) sold_count en products (si no existe, para la alerta de "sin ventas")
ALTER TABLE products ADD COLUMN IF NOT EXISTS sold_count integer DEFAULT 0;
```

Si ya tienes un trigger que actualiza `sold_count` al crear pedidos, perfecto.  
Si no, los productos con `sold_count = 0` (o NULL) aparecen en “Productos sin ventas”.

## Despliegue

1. Sube el código a tu repo.
2. En Vercel: añade/verifica las variables de entorno.
3. Redeploy.
4. Ejecuta el SQL de arriba en Supabase.
5. En Admin → Ajustes elige el tema de temporada y guarda.

No hace falta cambiar nada más en Vercel salvo las env vars si aún no las tienes.
