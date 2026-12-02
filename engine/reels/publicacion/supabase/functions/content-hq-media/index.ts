// Supabase Edge Function: content-hq-media
// Única tarea: dar enlaces firmados (temporales) para SUBIR y LEER archivos del bucket privado
// "content-hq-media". No lista, no borra, no sobrescribe y no toca otras tablas, buckets,
// usuarios ni archivos.
// Autenticación obligatoria: encabezado "x-content-hq-key" igual al secreto CONTENT_HQ_KEY.
// La llave service_role la pone Supabase dentro de la función y nunca se devuelve.
import { createClient } from "jsr:@supabase/supabase-js@2";

const BUCKET = "content-hq-media";
// Rutas permitidas: minúsculas, números, punto, guion, guion bajo y "/";
// deben terminar en .mp4, .jpg, .jpeg o .png.
const ALLOWED_PATH = /^[a-z0-9][a-z0-9._\/-]{0,180}\.(mp4|jpg|jpeg|png)$/;
const MIN_SECONDS = 300; // 5 minutos
const MAX_SECONDS = 86400; // 24 horas
const DEFAULT_SECONDS = 7200; // 2 horas

type Payload = { action?: unknown; path?: unknown; expiresIn?: unknown };

const encoder = new TextEncoder();

async function sha256(text: string): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(text));
  return new Uint8Array(digest);
}

// Comparación en tiempo constante (no revela cuántos caracteres coinciden).
function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function text(message: string, status: number): Response {
  return new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") return text("Método no permitido", 405);

  // 1) Clave obligatoria. Si el secreto no existe o es corto, se rechaza todo.
  const expected = Deno.env.get("CONTENT_HQ_KEY") ?? "";
  const received = req.headers.get("x-content-hq-key") ?? "";
  if (expected.length < 32 || received.length === 0) return text("No autorizado", 401);
  if (!sameBytes(await sha256(received), await sha256(expected))) return text("No autorizado", 401);

  // 2) Solicitud válida.
  let payload: Payload;
  try {
    payload = (await req.json()) as Payload;
  } catch {
    return text("JSON inválido", 400);
  }
  const action = payload?.action;
  const path = payload?.path;
  if (typeof path !== "string" || path.includes("..") || path.includes("//") || !ALLOWED_PATH.test(path)) {
    return text("Ruta no permitida", 400);
  }
  if (action !== "upload" && action !== "read") return text("Acción no permitida", 400);

  // 3) Cliente interno, fijo al bucket content-hq-media.
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return text("Configuración incompleta de la función", 500);
  const storage = createClient(url, serviceKey, { auth: { persistSession: false } }).storage.from(BUCKET);

  if (action === "upload") {
    // upsert: false => nunca sobrescribe un archivo existente.
    const { data, error } = await storage.createSignedUploadUrl(path, { upsert: false });
    if (error || !data) return Response.json({ error: error?.message ?? "No se pudo crear el enlace" }, { status: 400 });
    return Response.json({ signedUrl: data.signedUrl, path: data.path });
  }

  // action === "read"
  const requested = Number(payload?.expiresIn);
  const seconds = Number.isFinite(requested) && requested > 0
    ? Math.min(Math.max(Math.round(requested), MIN_SECONDS), MAX_SECONDS)
    : DEFAULT_SECONDS;
  const { data, error } = await storage.createSignedUrl(path, seconds);
  if (error || !data) return Response.json({ error: error?.message ?? "No se pudo crear el enlace" }, { status: 400 });
  return Response.json({ signedUrl: data.signedUrl, expiresIn: seconds });
});
