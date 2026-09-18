import { NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { notifyGoogleSheet } from "@/lib/googleSheets";
 
export async function GET(request) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
 
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
 
  let query = supabaseAdmin
    .from("appointments")
    .select("*")
    .eq("status", "confirmed")
    .order("date")
    .order("start_time");
 
  if (from) query = query.gte("date", from);
 
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ appointments: data });
}
 
// Cancelar un turno (no lo borra, lo marca como cancelled para llevar historial)
export async function DELETE(request) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
 
  const { id } = await request.json();
 
  // Traemos el token para poder avisarle a la planilla cuál fila actualizar
  const { data, error } = await supabaseAdmin
    .from("appointments")
    .update({ status: "cancelled" })
    .eq("id", id)
    .select("cancellation_token")
    .single();
 
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
 
  if (data?.cancellation_token) {
    waitUntil(notifyGoogleSheet({ action: "cancel", token: data.cancellation_token }));
  }
 
  return NextResponse.json({ ok: true });
}
 