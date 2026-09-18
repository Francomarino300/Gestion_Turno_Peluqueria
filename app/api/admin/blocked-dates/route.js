import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
 
export async function GET(request) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
 
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
 
  let query = supabaseAdmin.from("blocked_dates").select("*").order("date");
  if (from) query = query.gte("date", from);
 
  const { data, error } = await query;
 
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ blocked: data });
}
 
export async function POST(request) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
 
  const { date, reason } = await request.json();
  if (!date) return NextResponse.json({ error: "Falta la fecha" }, { status: 400 });
 
  const { error } = await supabaseAdmin
    .from("blocked_dates")
    .insert({ date, reason: reason || null });
 
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
 
export async function DELETE(request) {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
 
  const { id } = await request.json();
  const { error } = await supabaseAdmin.from("blocked_dates").delete().eq("id", id);
 
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}