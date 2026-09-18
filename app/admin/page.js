"use client";
 
import { useEffect, useState } from "react";
import { formatLongDateEs, todayISO } from "@/lib/dates";
import { buildGoogleCalendarUrl } from "@/lib/calendar";
 
// Orden de despliegue lunes -> domingo, aunque en la base day_of_week sigue
// la convención de JS (0 = domingo ... 6 = sábado).
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DIAS = {
  0: "Domingo",
  1: "Lunes",
  2: "Martes",
  3: "Miércoles",
  4: "Jueves",
  5: "Viernes",
  6: "Sábado",
};
 
// Minutos de inactividad antes de cerrar la sesión automáticamente.
const INACTIVITY_LIMIT_MINUTES = 15;
const ACTIVITY_KEY = "admin_last_activity";
 
// Agrupa los turnos (ya vienen ordenados por fecha/hora desde la API)
// en bloques por día, para que el peluquero los lea de un vistazo en
// vez de una lista plana mezclando varias fechas.
function groupByDate(appointments) {
  const groups = [];
  for (const a of appointments) {
    const last = groups[groups.length - 1];
    if (last && last.date === a.date) {
      last.items.push(a);
    } else {
      groups.push({ date: a.date, items: [a] });
    }
  }
  return groups;
}
 
export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [loginError, setLoginError] = useState("");
 
  const [availability, setAvailability] = useState([]);
  const [blocked, setBlocked] = useState([]);
  const [appointments, setAppointments] = useState([]);
 
  const [addingDay, setAddingDay] = useState(null);
  const [rangeStart, setRangeStart] = useState("09:00");
  const [rangeEnd, setRangeEnd] = useState("18:00");
  const [savingRange, setSavingRange] = useState(false);
  const [removingRangeId, setRemovingRangeId] = useState(null);
 
  const [newBlockedDate, setNewBlockedDate] = useState("");
  const [newBlockedReason, setNewBlockedReason] = useState("");
  const [savingBlocked, setSavingBlocked] = useState(false);
  const [removingBlockedId, setRemovingBlockedId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
 
  async function loadAvailability() {
    const res = await fetch("/api/admin/availability").then((r) => r.json());
    setAvailability(res.availability || []);
  }
 
  async function loadBlocked() {
    const res = await fetch(`/api/admin/blocked-dates?from=${todayISO()}`).then((r) => r.json());
    setBlocked(res.blocked || []);
  }
 
  async function loadAppointments() {
    const res = await fetch(`/api/admin/appointments?from=${todayISO()}`).then((r) => r.json());
    setAppointments(res.appointments || []);
  }
 
  async function loadAll() {
    await Promise.all([loadAvailability(), loadBlocked(), loadAppointments()]);
  }
 
  useEffect(() => {
    if (authed) loadAll();
  }, [authed]);
 
  // Al cargar (o recargar) la página, preguntamos si la cookie que ya
  // está guardada en el navegador sigue siendo válida, en vez de asumir
  // que no hay sesión y pedir la contraseña de nuevo.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/session")
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data.authed) setAuthed(true);
      })
      .finally(() => {
        if (!cancelled) setCheckingSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);
 
  async function handleLogin(e) {
    e.preventDefault();
    setLoginError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      setLoginError("Contraseña incorrecta");
      return;
    }
    setAuthed(true);
  }
 
  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    try {
      localStorage.removeItem(ACTIVITY_KEY);
    } catch {}
    setAuthed(false);
  }
 
  // Cierre automático por inactividad. En vez de confiar en que un
  // setTimeout siga corriendo (se congela si la compu se duerme),
  // guardamos la hora real de la última actividad y comparamos contra
  // el reloj: al volver a la pestaña (visibilitychange) o cada un
  // minuto mientras sigue abierta, si pasó demasiado tiempo, cerramos.
  useEffect(() => {
    if (!authed) return;
 
    let lastWrite = 0;
    function markActivity() {
      const now = Date.now();
      if (now - lastWrite < 5000) return;
      lastWrite = now;
      try {
        localStorage.setItem(ACTIVITY_KEY, String(now));
      } catch {}
    }
 
    function checkInactivity() {
      let last = null;
      try {
        last = Number(localStorage.getItem(ACTIVITY_KEY)) || null;
      } catch {}
      if (!last) {
        markActivity();
        return;
      }
      if (Date.now() - last >= INACTIVITY_LIMIT_MINUTES * 60 * 1000) {
        handleLogout();
      }
    }
 
    markActivity();
    checkInactivity();
 
    const events = ["mousemove", "mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((ev) => window.addEventListener(ev, markActivity));
    document.addEventListener("visibilitychange", checkInactivity);
    const interval = setInterval(checkInactivity, 60 * 1000);
 
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActivity));
      document.removeEventListener("visibilitychange", checkInactivity);
      clearInterval(interval);
    };
  }, [authed]);
 
  function openAddRange(day) {
    setAddingDay(day);
    setRangeStart("09:00");
    setRangeEnd("18:00");
  }
 
  async function confirmAddRange(day) {
    setSavingRange(true);
    try {
      await fetch("/api/admin/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ day_of_week: day, start_time: rangeStart, end_time: rangeEnd }),
      });
      setAddingDay(null);
      await loadAvailability();
    } finally {
      setSavingRange(false);
    }
  }
 
  async function removeAvailability(id) {
    setRemovingRangeId(id);
    try {
      await fetch("/api/admin/availability", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      await loadAvailability();
    } finally {
      setRemovingRangeId(null);
    }
  }
 
  async function addBlockedDate() {
    if (!newBlockedDate) return;
    setSavingBlocked(true);
    try {
      await fetch("/api/admin/blocked-dates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: newBlockedDate, reason: newBlockedReason }),
      });
      setNewBlockedDate("");
      setNewBlockedReason("");
      await loadBlocked();
    } finally {
      setSavingBlocked(false);
    }
  }
 
  async function removeBlockedDate(id) {
    setRemovingBlockedId(id);
    try {
      await fetch("/api/admin/blocked-dates", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      await loadBlocked();
    } finally {
      setRemovingBlockedId(null);
    }
  }
 
  async function cancelAppointment(id) {
    setCancellingId(id);
    try {
      await fetch("/api/admin/appointments", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      await loadAppointments();
    } finally {
      setCancellingId(null);
    }
  }
 
  if (checkingSession) {
    return (
      <main
        style={{
          minHeight: "100dvh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <p className="msg-muted">Cargando...</p>
      </main>
    );
  }
 
  if (!authed) {
    return (
      <main
        style={{
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          padding: 24,
        }}
      >
        <div style={{ width: "100%", maxWidth: 320 }}>
          <p className="eyebrow">Sistema de turnos</p>
          <h1 className="title" style={{ fontSize: 24 }}>
            Panel de administración
          </h1>
          <form onSubmit={handleLogin}>
            <input
              type="password"
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ width: "100%", marginBottom: 12 }}
              autoFocus
            />
            <button type="submit" className="btn-primary">
              Entrar
            </button>
          </form>
          {loginError && (
            <p className="msg-error" style={{ marginTop: 12 }}>
              {loginError}
            </p>
          )}
        </div>
      </main>
    );
  }
 
  return (
    <main className="page" style={{ maxWidth: 640 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <p className="eyebrow">Hoy es {formatLongDateEs(todayISO())}</p>
          <h1 className="title" style={{ marginBottom: 36 }}>
            Panel de administración
          </h1>
        </div>
        <button className="btn-link" onClick={handleLogout}>
          Salir
        </button>
      </div>
 
      <section className="panel admin-panel">
        <h2 className="section-title">Horarios de trabajo</h2>
        <p className="section-desc">
          Los días y horas en los que trabajás. Los clientes solo pueden reservar dentro de estos
          rangos.
        </p>
 
        <div className="week-schedule">
          {DAY_ORDER.map((day) => {
            const ranges = availability.filter((a) => a.day_of_week === day);
            return (
              <div className="day-row" key={day}>
                <span className="day-label">{DIAS[day]}</span>
                <div className="day-content">
                  <div className="range-list">
                    {ranges.map((r) => (
                      <span
                        className="range-chip"
                        key={r.id}
                        style={{ opacity: removingRangeId === r.id ? 0.5 : 1 }}
                      >
                        {r.start_time.slice(0, 5)} – {r.end_time.slice(0, 5)}
                        <button
                          onClick={() => removeAvailability(r.id)}
                          aria-label="Eliminar horario"
                          disabled={removingRangeId === r.id}
                        >
                          ×
                        </button>
                      </span>
                    ))}
 
                    {ranges.length === 0 && addingDay !== day && (
                      <span className="day-closed">Cerrado</span>
                    )}
 
                    {addingDay !== day && (
                      <button className="add-range-toggle" onClick={() => openAddRange(day)}>
                        + Agregar horario
                      </button>
                    )}
                  </div>
 
                  {addingDay === day && (
                    <div className="add-range-form">
                      <input type="time" value={rangeStart} onChange={(e) => setRangeStart(e.target.value)} />
                      <input type="time" value={rangeEnd} onChange={(e) => setRangeEnd(e.target.value)} />
                      <button className="btn-primary" onClick={() => confirmAddRange(day)} disabled={savingRange}>
                        {savingRange ? "Guardando…" : "Guardar"}
                      </button>
                      <button className="btn-link" onClick={() => setAddingDay(null)} disabled={savingRange}>
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
 
        {availability.length === 0 && (
          <p className="msg-muted" style={{ marginTop: 16 }}>
            Todavía no cargaste ningún horario — los clientes no van a poder reservar hasta que
            agregues al menos uno.
          </p>
        )}
      </section>
 
      <section className="panel admin-panel">
        <h2 className="section-title">Días bloqueados</h2>
        <p className="section-desc">
          Feriados, vacaciones o cualquier día puntual en el que no trabajás, aunque caiga dentro
          de tu horario habitual.
        </p>
 
        {blocked.length === 0 && <p className="msg-muted">No hay días bloqueados por ahora.</p>}
 
        {blocked.map((b) => (
          <div className="list-row" key={b.id} style={{ opacity: removingBlockedId === b.id ? 0.5 : 1 }}>
            <span className="list-row-title">
              {formatLongDateEs(b.date)}
              {b.reason && <span className="list-row-sub">{b.reason}</span>}
            </span>
            <button
              className="btn-link-danger"
              onClick={() => removeBlockedDate(b.id)}
              disabled={removingBlockedId === b.id}
            >
              Eliminar
            </button>
          </div>
        ))}
 
        <div className="inline-form">
          <input
            type="date"
            value={newBlockedDate}
            min={todayISO()}
            onChange={(e) => setNewBlockedDate(e.target.value)}
          />
          <input
            type="text"
            placeholder="Motivo (opcional)"
            value={newBlockedReason}
            onChange={(e) => setNewBlockedReason(e.target.value)}
          />
          <button className="btn-primary" onClick={addBlockedDate} disabled={savingBlocked}>
            {savingBlocked ? "Bloqueando…" : "Bloquear"}
          </button>
        </div>
      </section>
 
      <section className="panel admin-panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <h2 className="section-title" style={{ margin: 0 }}>
            Próximos turnos
          </h2>
          <div style={{ display: "flex", gap: 10 }}>
            {process.env.NEXT_PUBLIC_GOOGLE_SHEET_URL && (
              <a
                href={process.env.NEXT_PUBLIC_GOOGLE_SHEET_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline"
              >
                Ver en Sheets
              </a>
            )}
            <a href="/api/admin/appointments/export" className="btn-outline">
              Exportar CSV
            </a>
          </div>
        </div>
        <p className="section-desc">Los turnos confirmados de hoy en adelante, del más próximo al más lejano.</p>
 
        {appointments.length === 0 && (
          <p className="msg-muted" style={{ marginTop: 16 }}>
            No hay turnos reservados por ahora.
          </p>
        )}
 
        {groupByDate(appointments).map((group) => (
          <div key={group.date} style={{ marginTop: 20 }}>
            <p className="day-group-heading">{formatLongDateEs(group.date)}</p>
            {group.items.map((a) => (
              <div className="list-row" key={a.id} style={{ opacity: cancellingId === a.id ? 0.5 : 1 }}>
                <span className="list-row-title">
                  {a.start_time.slice(0, 5)}hs
                  <span className="list-row-sub" style={{ textTransform: "none" }}>
                    {a.client_name} — {a.client_phone}
                  </span>
                </span>
                <div style={{ display: "flex", gap: 10, flexShrink: 0 }}>
                  <a
                    href={buildGoogleCalendarUrl({
                      date: a.date,
                      start: a.start_time.slice(0, 5),
                      end: a.end_time.slice(0, 5),
                      title: `Turno - ${a.client_name}`,
                      details: `Tel: ${a.client_phone}`,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-link"
                  >
                    Calendar
                  </a>
                  <button
                    className="btn-link-danger"
                    onClick={() => cancelAppointment(a.id)}
                    disabled={cancellingId === a.id}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </section>
    </main>
  );
}