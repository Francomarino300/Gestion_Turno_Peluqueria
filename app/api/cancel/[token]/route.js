import { NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import { supabase } from "@/lib/supabaseClient";
import { notifyGoogleSheet } from "@/lib/googleSheets";
 
export async function GET(request, { params }) {
  const { token } = params;
 
  const { data, error } = await supabase.rpc("get_appointment_by_token", {
    p_token: token,
  });
 
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
 
  const appointment = data?.[0] || null;
  if (!appointment) {
    return NextResponse.json({ error: "No encontramos ese turno" }, { status: 404 });
  }
 
  return NextResponse.json({ appointment });
}
 
export async function POST(request, { params }) {
  const { token } = params;
 
  const { data, error } = await supabase.rpc("cancel_appointment_by_token", {
    p_token: token,
  });
 
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
 
  if (!data) {
    return NextResponse.json(
      { error: "Ese turno no existe o ya estaba cancelado" },
      { status: 409 }
    );
  }
 
  waitUntil(notifyGoogleSheet({ action: "cancel", token }));
 
  return NextResponse.json({ ok: true });
}