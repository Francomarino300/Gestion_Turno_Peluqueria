import Link from "next/link";

export default function Home() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        padding: 24,
      }}
    >
      <p
        style={{
          fontSize: 13,
          letterSpacing: "0.06em",
          color: "var(--ink-muted)",
          marginBottom: 12,
        }}
      >
        Sistema de turnos
      </p>
      <h1
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 600,
          fontSize: "clamp(32px, 6vw, 48px)",
          margin: 0,
          maxWidth: 480,
          lineHeight: 1.15,
        }}
      >
        Reservá tu turno en un par de clics
      </h1>
      <Link
        href="/reservar"
        style={{
          marginTop: 32,
          display: "inline-block",
          padding: "14px 32px",
          background: "var(--brass)",
          color: "var(--bg)",
          borderRadius: 3,
          textDecoration: "none",
          fontWeight: 600,
          letterSpacing: "0.01em",
        }}
      >
        Reservar turno
      </Link>
    </main>
  );
}
