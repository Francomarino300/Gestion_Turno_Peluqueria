# Turnos — sistema de reservas para peluquero individual

Cada instancia de este proyecto es para **un solo peluquero**. El flujo pensado
para tu negocio: clonás este proyecto, lo conectás a un proyecto de Supabase
nuevo, lo deployás en Vercel con la URL del cliente, y le das el link
`/reservar` para que se lo pase a sus clientes.

## Cómo levantarlo

1. **Crear proyecto en Supabase** (gratis): supabase.com → New project.
2. Ir a **SQL Editor** y correr el contenido de `supabase/schema.sql`. Esto
   crea las tablas `appointments`, `availability`, `blocked_dates`, la
   función `get_taken_slots` y las políticas de seguridad (RLS).
3. Copiar `.env.local.example` a `.env.local` y completar:
   - `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` → Settings → API
   - `SUPABASE_SERVICE_ROLE_KEY` → la misma pantalla, la "service_role" key
     (¡nunca la expongas en el frontend!)
   - `ADMIN_PASSWORD` → la contraseña para entrar a `/admin`
4. Instalar dependencias y correr en local:
   ```
   npm install
   npm run dev
   ```
5. Deployar en Vercel (`vercel` o desde el dashboard), cargando las mismas
   variables de entorno en Project Settings → Environment Variables.

## Páginas

- `/reservar` → página pública que el peluquero comparte con sus clientes.
- `/admin` → panel privado (pide contraseña) para que el peluquero defina
  sus horarios de trabajo, bloquee días puntuales, y vea/cancele turnos.

## Cómo funciona el cálculo de horarios

`lib/slots.js` genera los turnos de 40 minutos a partir de:
- Los rangos horarios que el peluquero cargó para ese día de la semana
  (tabla `availability`).
- Restando los turnos ya reservados ese día puntual (vía `get_taken_slots`).
- Devolviendo lista vacía si ese día está en `blocked_dates`.

No hay filas pre-generadas para cada slot — se calculan al vuelo en cada
consulta, así que no hay que "sembrar" la base con horarios vacíos.

## Qué falta (a propósito, para la próxima iteración)

- Recordatorio/confirmación por WhatsApp — lo dejamos afuera por ahora.
- Servicios con duración variable (hoy todo es fijo en 40 min).
- Reemplazar el login por contraseña simple por algo más robusto
  (ej. Supabase Auth) si en algún momento hay más de un peluquero
  usando la misma instancia.
