// Arma un link de wa.me para que el CLIENTE le avise al peluquero por WhatsApp
// que acaba de reservar. No manda nada automático: abre WhatsApp con el
// mensaje ya escrito, y el cliente lo confirma y lo envía él mismo.
export function buildBarberWhatsAppUrl({ date, start, clientName, longDate }) {
  const phone = (process.env.NEXT_PUBLIC_BARBER_PHONE || "").replace(/[^0-9]/g, "");

  if (!phone) return null;

  const message = `Hola! Soy ${clientName}, quería avisarte que reservé un turno para el ${longDate} a las ${start}hs. ¡Gracias!`;

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
