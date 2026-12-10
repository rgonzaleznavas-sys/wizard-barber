# Wizard Barber · Reservas

App web (tipo app, instalable en el celular) para agendar citas en la barbería.

- **/**: inicio con logo y servicios
- **/reservar**: reserva en 4 pasos (servicio, barbero, horario, datos)
- **/admin**: panel de citas del día (login con Supabase)

Sin variables de Supabase la app corre en **modo demo** con datos de ejemplo.

## Configuración
1. En Supabase > SQL Editor, ejecuta `supabase/migrations/0001_init.sql`.
2. Crea el usuario del dueño en Authentication > Users y dale acceso:
   `insert into public.admins (user_id) values ('<uuid del usuario>');`
3. Copia `.env.example` a `.env.local` con la URL y la anon key.
4. `npm install && npm run dev`

Nombre, zona horaria y WhatsApp del negocio: `src/lib/config.ts`.
Horarios, servicios y barberos: tablas `working_hours`, `services`, `barbers`.
