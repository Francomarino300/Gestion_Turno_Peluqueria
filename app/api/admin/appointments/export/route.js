import { isAdminAuthenticated } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

function csvEscape(value) {
  const str = String(value ?? "");
  if (/[";\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET() {
  if (!isAdminAuthenticated()) {
    return new Response("No autorizado", { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from("appointments")
    .select("date, start_time, end_time, client_name, client_phone, status")
    .order("date")
    .order("start_time");

  if (error) {
    return new Response(error.message, { status: 500 });
  }

  const header = ["Fecha", "Hora inicio", "Hora fin", "Cliente", "Teléfono", "Estado"];
  const rows = (data || []).map((a) => [
    a.date,
    a.start_time.slice(0, 5),
    a.end_time.slice(0, 5),
    a.client_name,
    a.client_phone,
    a.status === "confirmed" ? "Confirmado" : "Cancelado",
  ]);

  const csv = [header, ...rows].map((row) => row.map(csvEscape).join(";")).join("\n");
  // BOM al principio para que Excel abra los acentos bien
  const csvWithBom = "\uFEFF" + csv;

  return new Response(csvWithBom, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="turnos-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
