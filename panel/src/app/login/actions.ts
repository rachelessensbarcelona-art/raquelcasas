"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSessionToken, safeEqual, SESSION_COOKIE, sessionMaxAge } from "@/lib/auth";

// Bloqueo sencillo: 5 intentos fallidos cada 15 minutos por IP.
const FAILS = new Map<string, number[]>();
const WINDOW = 15 * 60 * 1000;

export async function login(_prev: string | null, formData: FormData) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const now = Date.now();
  const recent = (FAILS.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (recent.length >= 5) return "Demasiados intentos. Espera 15 minutos y vuelve a probar.";

  const password = formData.get("password");
  const expected = process.env.APP_PASSWORD;
  const secret = process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32)) {
    return "El acceso no está configurado: falta SESSION_SECRET (mínimo 32 caracteres).";
  }
  if (process.env.NODE_ENV === "production" && (!expected || expected.length < 12)) {
    return "El acceso no está configurado: falta una contraseña de administración segura (mínimo 12 caracteres).";
  }
  if (!expected || typeof password !== "string" || !safeEqual(password, expected)) {
    recent.push(now);
    FAILS.set(ip, recent);
    return "Contraseña incorrecta";
  }
  FAILS.delete(ip);
  const store = await cookies();
  store.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: sessionMaxAge,
    path: "/",
  });
  redirect("/");
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
