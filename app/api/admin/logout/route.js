import { NextResponse } from "next/server";
import { COOKIE_NAME } from "@/lib/adminAuth";
 
// Usado tanto por el botón de salir (si lo agregás) como por el
// cierre automático por inactividad del panel.
export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return res;
}
 