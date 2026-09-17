function toISODate(d) {
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d - tz).toISOString().slice(0, 10);
}

export function todayISO() {
  return toISODate(new Date());
}

// Próximos `count` días a partir de hoy, como objetos { iso, weekday, day, month }
export function upcomingDays(count = 14) {
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < count; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    days.push({
      iso: toISODate(d),
      weekday: d.toLocaleDateString("es-AR", { weekday: "short" }).replace(".", ""),
      day: d.getDate(),
      month: d.toLocaleDateString("es-AR", { month: "short" }).replace(".", ""),
    });
  }

  return days;
}

// "iso" en formato YYYY-MM-DD -> "miércoles 17 de septiembre"
export function formatLongDateEs(iso) {
  if (!iso) return "";
  const [year, month, day] = iso.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

// "HH:MM" actual, para filtrar horarios que ya pasaron si se está mirando hoy
export function currentHHMM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 6) return "Buenas noches";
  if (h < 13) return "Buenos días";
  if (h < 20) return "Buenas tardes";
  return "Buenas noches";
}
