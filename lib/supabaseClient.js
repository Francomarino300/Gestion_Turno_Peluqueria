import { createClient } from "@supabase/supabase-js";

// Cliente público: solo puede hacer lo que las policies de RLS permiten
// (leer disponibilidad, leer días bloqueados, crear turnos).
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);
