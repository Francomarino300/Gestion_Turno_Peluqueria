import { NextResponse } from "next/server";
import crypto from "crypto";
import { waitUntil } from "@vercel/functions";
import { supabase } from "@/lib/supabaseClient";
import { notifyGoogleSheet } from "@/lib/googleSheets";
 
export async function POST(request) {
  const body = await request.json();
  const { client_name, client_phone, date, start, end } = body || {};
 
  if (!client_name || !client_phone || !date || !start || !end) {
    return NextResponse.json({ error: "Faltan datos" }, { status: 400 });
  }
 
  // Lo generamos acá en vez de leerlo de vuelta de la base: como el rol
  // público no tiene permiso de SELECT sobre "appointments" (a propósito,
  // para no exponer turnos de otros clientes), no podríamos recuperarlo
  // después del insert.
  const cancellationToken = crypto.randomUUID();
 
  const { error } = await supabase.from("appointments").insert({
    client_name,
    client_phone,
    date,
    start_time: start,
    end_time: end,
    status: "confirmed",
    cancellation_token: cancellationToken,
  });
 
  if (error) {
    // Código de violación de la restricción unique (turno ya tomado)
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Ese horario ya fue reservado, elegí otro" },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
 
  // Le mandamos la confirmación al cliente ya mismo; waitUntil le
  // avisa a Vercel que no mate la función hasta que este aviso a la
  // planilla termine, sin que el cliente tenga que esperarlo.
  waitUntil(
    notifyGoogleSheet({
      action: "create",
      token: cancellationToken,
      date,
      start,
      end,
      client_name,
      client_phone,
    })
  );
 
  return NextResponse.json({ ok: true, cancellation_token: cancellationToken });
}