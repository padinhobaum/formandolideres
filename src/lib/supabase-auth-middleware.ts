import { createMiddleware } from "@tanstack/react-start";

// Sends the signed-in user's token with every server-function call, as
// supabase.functions.invoke did. The client is imported inside the handler so
// nothing is constructed at module scope in src/start.ts.
export const attachSupabaseAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return next(token ? { headers: { Authorization: `Bearer ${token}` } } : {});
});
