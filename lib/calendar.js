// Arma un link de "Agregar a Google Calendar" con el evento precargado.
// No requiere login de Google ni permisos: es solo una URL con parámetros,
// el usuario ve la pantalla de Google y confirma él mismo.
export function buildGoogleCalendarUrl({ date, start, end, title, details }) {
  const toGCalDateTime = (d, t) => `${d.replace(/-/g, "")}T${t.replace(":", "")}00`;

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${toGCalDateTime(date, start)}/${toGCalDateTime(date, end)}`,
    details: details || "",
    ctz: "America/Argentina/Buenos_Aires",
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
