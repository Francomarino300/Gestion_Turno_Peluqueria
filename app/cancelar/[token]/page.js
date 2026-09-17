"use client";

import { useEffect, useState } from "react";
import { formatLongDateEs } from "@/lib/dates";

export default function CancelarPage({ params }) {
  const { token } = params;

  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelled, setCancelled] = useState(false);

  useEffect(() => {
    fetch(`/api/cancel/${token}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No encontramos ese turno");
        setAppointment(data.appointment);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleCancel() {
    setCancelling(true);
    setError("");
    try {
      const res = await fetch(`/api/cancel/${token}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo cancelar el turno");
      setCancelled(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setCancelling(false);
    }
  }

  return (
    <main className="page">
      <div className="stripe" />
      <p className="eyebrow">Sistema de turnos</p>
      <h1 className="title">Tu turno</h1>

      <div className="panel">
        {loading && <p className="msg-muted">Buscando tu turno…</p>}

        {!loading && error && <p className="msg-error">{error}</p>}

        {!loading && !error && appointment && (
          <>
            <p style={{ margin: "0 0 4px" }}>
              <span className="date-heading">{formatLongDateEs(appointment.date)}</span>
            </p>
            <p className="msg-muted" style={{ marginBottom: 20 }}>
              {appointment.start_time.slice(0, 5)} a {appointment.end_time.slice(0, 5)}hs
            </p>

            {appointment.status === "cancelled" || cancelled ? (
              <p className="msg-muted">Este turno ya está cancelado.</p>
            ) : (
              <>
                <p className="msg-muted" style={{ marginBottom: 16 }}>
                  Si ya no podés venir, cancelalo acá para liberar el horario.
                </p>
                <button
                  className="btn-link-danger"
                  style={{
                    border: "1px solid var(--rust)",
                    borderRadius: 4,
                    padding: "10px 20px",
                    minHeight: 44,
                  }}
                  onClick={handleCancel}
                  disabled={cancelling}
                >
                  {cancelling ? "Cancelando…" : "Cancelar turno"}
                </button>
              </>
            )}
          </>
        )}

        {cancelled && (
          <p className="divider msg-success">Listo, cancelamos tu turno.</p>
        )}
      </div>
    </main>
  );
}
