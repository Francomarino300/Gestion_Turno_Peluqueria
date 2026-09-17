"use client";

import { useEffect, useState } from "react";
import { upcomingDays, formatLongDateEs, todayISO, currentHHMM, greeting } from "@/lib/dates";
import { buildGoogleCalendarUrl } from "@/lib/calendar";
import { buildBarberWhatsAppUrl } from "@/lib/whatsapp";

function ScissorsIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-2px", marginLeft: 6 }}>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <line x1="20" y1="4" x2="8.12" y2="15.88" />
      <line x1="14.47" y1="14.48" x2="20" y2="20" />
      <line x1="8.12" y1="8.12" x2="12" y2="12" />
    </svg>
  );
}

export default function ReservarPage() {
  const [days, setDays] = useState(() => upcomingDays(14));
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState([]);
  const [selected, setSelected] = useState(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState(null); // { cancelUrl, gcalUrl }

  useEffect(() => {
    function refreshIfDayChanged() {
      const current = todayISO();
      setDays((prev) => (prev[0]?.iso === current ? prev : upcomingDays(14)));
    }
    const interval = setInterval(refreshIfDayChanged, 60_000);
    document.addEventListener("visibilitychange", refreshIfDayChanged);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshIfDayChanged);
    };
  }, []);

  useEffect(() => {
    if (!date) return;
    setLoading(true);
    setSelected(null);
    setError("");
    setMessage("");
    setConfirmation(null);
    fetch(`/api/slots?date=${date}`)
      .then((r) => r.json())
      .then((data) => {
        let result = data.slots || [];
        if (date === todayISO()) {
          const now = currentHHMM();
          result = result.filter((s) => s.start > now);
        }
        setSlots(result);
      })
      .catch(() => setError("No se pudieron cargar los horarios. Probá de nuevo."))
      .finally(() => setLoading(false));
  }, [date]);

  async function handleBook(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    setConfirmation(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: name,
          client_phone: phone,
          date,
          start: selected.start,
          end: selected.end,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "No se pudo reservar el turno.");
        return;
      }

      setMessage(`¡Listo, ${name.split(" ")[0]}! Tu turno quedó para el ${formatLongDateEs(date)} a las ${selected.start}hs.`);

      const cancelUrl = `${window.location.origin}/cancelar/${data.cancellation_token}`;
      const gcalUrl = buildGoogleCalendarUrl({
        date,
        start: selected.start,
        end: selected.end,
        title: "Turno de peluquería",
        details: `Reservado desde la web. Para cancelar: ${cancelUrl}`,
      });
      const whatsappUrl = buildBarberWhatsAppUrl({
        date,
        start: selected.start,
        clientName: name,
        longDate: formatLongDateEs(date),
      });
      setConfirmation({ cancelUrl, gcalUrl, whatsappUrl });

      setSelected(null);
      setName("");
      setPhone("");

      const refreshed = await fetch(`/api/slots?date=${date}`).then((r) => r.json());
      let result = refreshed.slots || [];
      if (date === todayISO()) {
        const now = currentHHMM();
        result = result.filter((s) => s.start > now);
      }
      setSlots(result);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page">
      <div className="stripe" />

      <p className="eyebrow">
        {greeting()}
        <ScissorsIcon />
      </p>
      <h1 className="title title-hero">
        Reservá tu turno <em>en segundos</em>
      </h1>

      <div className="panel">
        <p className="field-label" style={{ marginBottom: 10 }}>
          Elegí un día
        </p>
        <div className="date-strip">
          {days.map((d) => (
            <button
              key={d.iso}
              className={`date-chip ${date === d.iso ? "selected" : ""} ${d.iso === todayISO() ? "is-today" : ""}`}
              onClick={() => setDate(d.iso)}
            >
              <span className="weekday">{d.iso === todayISO() ? "hoy" : d.weekday}</span>
              <span className="day">{d.day}</span>
              <span className="month">{d.month}</span>
            </button>
          ))}
        </div>

        {date && (
          <>
            <div className="divider fade-in">
              <h2 className="date-heading">{formatLongDateEs(date)}</h2>
            </div>

            {loading && <p className="msg-muted">Buscando horarios disponibles…</p>}
            {error && <p className="msg-error">{error}</p>}

            {!loading && !error && slots.length === 0 && (
              <p className="msg-muted">
                No quedan horarios libres {date === todayISO() ? "para lo que resta de hoy" : "este día"}. Probá con otra fecha.
              </p>
            )}

            <div className="slot-grid fade-in">
              {slots.map((s) => (
                <button
                  key={s.start}
                  className={`slot-btn ${selected?.start === s.start ? "selected" : ""}`}
                  onClick={() => setSelected(s)}
                >
                  {s.start}
                </button>
              ))}
            </div>
          </>
        )}

        {selected && (
          <form onSubmit={handleBook} className="divider fade-in">
            <p className="msg-muted" style={{ marginBottom: 16 }}>
              Turno el <strong style={{ color: "var(--ink)" }}>{formatLongDateEs(date)}</strong> a
              las <strong style={{ color: "var(--ink)" }}>{selected.start}hs</strong>
            </p>

            <label className="field">
              <span className="field-label">Nombre</span>
              <input required value={name} onChange={(e) => setName(e.target.value)} />
            </label>

            <label className="field">
              <span className="field-label">WhatsApp</span>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+54 9 11 ..."
              />
            </label>

            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? "Reservando…" : "Confirmar turno"}
            </button>
          </form>
        )}

        {message && (
          <div className="divider fade-in success-box" style={{ flexDirection: "column", alignItems: "flex-start", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <svg className="success-check" viewBox="0 0 52 52" width="28" height="28">
                <circle cx="26" cy="26" r="24" fill="none" stroke="var(--sage)" strokeWidth="3" />
                <path fill="none" stroke="var(--sage)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" d="M14 27l8 8 16-16" />
              </svg>
              <p className="msg-success" style={{ margin: 0 }}>{message}</p>
            </div>

            {confirmation && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%" }}>
                {confirmation.whatsappUrl && (
                  <a
                    href={confirmation.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                    style={{ textAlign: "center", textDecoration: "none", display: "inline-block" }}
                  >
                    Avisarle por WhatsApp
                  </a>
                )}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                  <a
                    href={confirmation.gcalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-link"
                    style={{ border: "1px solid var(--line)", borderRadius: 4, padding: "8px 14px" }}
                  >
                    Agregar a Google Calendar
                  </a>
                  <a
                    href={confirmation.cancelUrl}
                    className="btn-link"
                    style={{ border: "1px solid var(--line)", borderRadius: 4, padding: "8px 14px" }}
                  >
                    Ver / cancelar este turno
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
