// Le pega a un Google Apps Script Web App que vos armás en tu Google Sheet.
// Si la variable de entorno no está configurada, no hace nada (no rompe
// el flujo de reserva/cancelación aunque la planilla no esté conectada).
export async function notifyGoogleSheet(payload) {
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (!url) return;

  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "follow",
    });
  } catch (err) {
    // Nunca dejamos que un problema con la planilla rompa la reserva real
    console.error("No se pudo notificar a Google Sheets:", err.message);
  }
}
