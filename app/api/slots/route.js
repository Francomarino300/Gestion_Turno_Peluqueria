import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";
import { generateSlots } from "@/lib/slots";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");

  if (!date) {
    return NextResponse.json({ error: "Falta la fecha" }, { status: 400 });
  }

  // OJO: new Date('YYYY-MM-DD') interpreta la fecha en UTC. Para obtener
  // el día de la semana correcto en horario local, la parseamos a mano.
  const [year, month, day] = date.split("-").map(Number);
  const dayOfWeek = new Date(year, month - 1, day).getDay();

  const [{ data: availability, error: availError }, { data: blockedRows, error: blockedError }, { data: taken, error: takenError }] =
    await Promise.all([
      supabase
        .from("availability")
        .select("start_time, end_time")
        .eq("day_of_week", dayOfWeek),
      supabase.from("blocked_dates").select("id").eq("date", date),
      supabase.rpc("get_taken_slots", { p_date: date }),
    ]);

  if (availError || blockedError || takenError) {
    return NextResponse.json(
      { error: (availError || blockedError || takenError).message },
      { status: 500 }
    );
  }

  const slots = generateSlots({
    dayAvailability: availability,
    takenSlots: taken,
    blocked: (blockedRows || []).length > 0,
  });

  return NextResponse.json({ slots });
}
