// Recibe las solicitudes del formulario de raquelrodriguez.es.
// Es la única ruta pública del panel (ver src/proxy.ts): no necesita sesión, pero solo acepta
// peticiones de los orígenes permitidos, filtra robots y limita los envíos por IP.
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  CONSENT_TEXT,
  allowedOrigins,
  hashIp,
  leadInputSchema,
  normalizeProfile,
  rateLimited,
} from "@/lib/leads";

const MAX_BODY = 16 * 1024;

function cors(origin: string | null) {
  const headers: Record<string, string> = { Vary: "Origin" };
  if (origin && allowedOrigins().has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return headers;
}

const json = (body: unknown, status: number, origin: string | null) =>
  NextResponse.json(body, { status, headers: cors(origin) });

export async function OPTIONS(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !allowedOrigins().has(origin)) return new NextResponse(null, { status: 403 });
  return new NextResponse(null, { status: 204, headers: cors(origin) });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !allowedOrigins().has(origin)) {
    return json({ ok: false, error: "Origen no permitido" }, 403, origin);
  }

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY) return json({ ok: false, error: "Mensaje demasiado largo" }, 413, origin);

  // Admite JSON (fetch) y formulario clásico (sin JavaScript).
  const type = request.headers.get("content-type") ?? "";
  let raw: Record<string, unknown>;
  try {
    if (type.includes("application/json")) {
      const text = await request.text();
      if (text.length > MAX_BODY) return json({ ok: false, error: "Mensaje demasiado largo" }, 413, origin);
      raw = JSON.parse(text);
    } else {
      const form = await request.formData();
      raw = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
    }
  } catch {
    return json({ ok: false, error: "No se pudo leer el formulario" }, 400, origin);
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return json({ ok: false, error: "No se pudo leer el formulario" }, 400, origin);
  }

  // Robot: rellenó el campo oculto. Respondemos "ok" para no darle pistas.
  if (typeof raw.web === "string" && raw.web.trim() !== "") return json({ ok: true }, 200, origin);

  const parsed = leadInputSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return json({ ok: false, error: first?.message ?? "Revisa los datos", field: first?.path[0] }, 422, origin);
  }
  const d = parsed.data;

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip");
  const ipHash = await hashIp(ip);
  if (rateLimited(ipHash)) {
    return json({ ok: false, error: "Has enviado varias solicitudes seguidas. Prueba en unos minutos." }, 429, origin);
  }

  // Negocio al que se asignan los leads de la web (opcional).
  const businessId = process.env.LEADS_BUSINESS_ID || null;
  const business = businessId ? await db.business.findUnique({ where: { id: businessId }, select: { id: true } }) : null;

  const lead = await db.lead.create({
    data: {
      name: d.nombre,
      phone: d.telefono,
      email: d.email ?? null,
      profile: normalizeProfile(d.perfil),
      project: d.viviendas ?? null,
      message: d.mensaje ?? null,
      source: new URL(origin).hostname.replace(/^www\./, ""),
      page: d.pagina ?? null,
      utmSource: d.utm_source ?? null,
      utmMedium: d.utm_medium ?? null,
      utmCampaign: d.utm_campaign ?? null,
      consentAt: new Date(),
      consentText: CONSENT_TEXT,
      ipHash,
      userAgent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
      businessId: business?.id ?? null,
    },
  });

  // Tarea para no olvidar llamar: mañana, prioridad alta.
  const due = new Date();
  due.setDate(due.getDate() + 1);
  due.setHours(12, 0, 0, 0);
  await db.task.create({
    data: {
      title: `Llamar a ${lead.name} (lead de la web${lead.profile ? ` · ${lead.profile.toLowerCase()}` : ""})`,
      priority: "alta",
      dueDate: due,
      businessId: business?.id ?? null,
    },
  });

  return json({ ok: true }, 201, origin);
}
