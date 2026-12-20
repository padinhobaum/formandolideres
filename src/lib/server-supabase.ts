// Server-side Supabase helpers for server functions and server routes.
// Clients are built per request so the caller's token is always the current one.
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

function requireEnv(value: string | undefined, name: string): string {
  if (!value) throw new Error(`${name} não configurado no servidor`);
  return value;
}

function supabaseUrl(): string {
  return requireEnv(process.env["SUPABASE_URL"] ?? import.meta.env.VITE_SUPABASE_URL, "SUPABASE_URL");
}

function publishableKey(): string {
  return requireEnv(
    process.env["SUPABASE_PUBLISHABLE_KEY"] ??
      process.env["SUPABASE_ANON_KEY"] ??
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    "SUPABASE_PUBLISHABLE_KEY",
  );
}

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

/** Client that acts as the caller (row-level security applies). */
export function createCallerClient(authHeader: string): SupabaseClient {
  return createClient(supabaseUrl(), publishableKey(), {
    ...noSession,
    global: { headers: { Authorization: authHeader } },
  });
}

/** Service-role client. Server only; never return it or its key to the browser. */
export function createAdminClient(): SupabaseClient {
  return createClient(
    supabaseUrl(),
    requireEnv(process.env["SUPABASE_SERVICE_ROLE_KEY"], "SUPABASE_SERVICE_ROLE_KEY"),
    noSession,
  );
}

/** Resolves the signed-in user from an Authorization header, or null. */
export async function getCaller(authHeader: string | null | undefined): Promise<User | null> {
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) return null;
  const { data } = await createCallerClient(authHeader).auth.getUser(token);
  return data.user ?? null;
}

/** Throws unless the caller is a signed-in admin; returns the user and an admin client. */
export async function requireAdmin(authHeader: string | null | undefined) {
  const user = await getCaller(authHeader);
  if (!user) throw new Error("Não autenticado");
  const admin = createAdminClient();
  const { data: roles } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin");
  if (!roles || roles.length === 0) throw new Error("Acesso restrito a administradores");
  return { user, admin };
}
