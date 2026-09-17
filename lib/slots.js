const SLOT_MINUTES = 40;

function timeToMinutes(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(mins) {
  const h = String(Math.floor(mins / 60)).padStart(2, "0");
  const m = String(mins % 60).padStart(2, "0");
  return `${h}:${m}`;
}

/**
 * Genera los turnos de 40 minutos disponibles para un día puntual.
 *
 * @param {Object} params
 * @param {Array<{start_time: string, end_time: string}>} params.dayAvailability
 *   Rangos horarios en los que el peluquero trabaja ese día de la semana.
 * @param {Array<{start_time: string, end_time: string}>} params.takenSlots
 *   Turnos ya reservados ese día puntual.
 * @param {boolean} params.blocked
 *   Si ese día puntual está bloqueado (feriado, vacaciones, etc).
 * @returns {Array<{start: string, end: string}>}
 */
export function generateSlots({ dayAvailability, takenSlots, blocked }) {
  if (blocked || !dayAvailability?.length) return [];

  const taken = new Set(
    (takenSlots || []).map((t) => t.start_time.slice(0, 5))
  );

  const slots = [];

  for (const range of dayAvailability) {
    let cursor = timeToMinutes(range.start_time);
    const end = timeToMinutes(range.end_time);

    while (cursor + SLOT_MINUTES <= end) {
      const start = minutesToTime(cursor);
      const slotEnd = minutesToTime(cursor + SLOT_MINUTES);

      if (!taken.has(start)) {
        slots.push({ start, end: slotEnd });
      }

      cursor += SLOT_MINUTES;
    }
  }

  return slots;
}

export { SLOT_MINUTES };
