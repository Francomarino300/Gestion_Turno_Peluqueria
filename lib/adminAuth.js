import { cookies } from "next/headers";
import crypto from "crypto";

export const COOKIE_NAME = "admin_session";

export function checkAdminPassword(password) {
  return Boolean(password) && password === process.env.ADMIN_PASSWORD;
}

// Token derivado de la contraseña: no hay que guardar sesiones en ningún lado,
// simplemente comparamos que la cookie coincida con este hash.
export function createSessionToken() {
  return crypto
    .createHmac("sha256", process.env.ADMIN_PASSWORD || "fallback")
    .update("admin-session")
    .digest("hex");
}

export function isAdminAuthenticated() {
  const token = cookies().get(COOKIE_NAME)?.value;
  return Boolean(token) && token === createSessionToken();
}
