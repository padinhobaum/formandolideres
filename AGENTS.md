# Architecture rules

- Keep `auth-email-hook` as the fixed managed authentication-email entrypoint; renaming it breaks delivery.
- Send recurring Climate reminders through the linked Brevo connection; send individual submission confirmations through Lovable Emails.- The web app runs on TanStack Start (file routes in `src/routes/`, SSR); a phone app can only be added beside this stack.
- Protected pages wrap their page component in `ProtectedRoute` inside the route file; keep the guard on every signed-in route so access rules stay in one place.
- App-internal server logic lives in `src/lib/*.functions.ts` (or `src/routes/api/*` for streams); functions with a fixed URL (scheduled reminders, auth-email hook, email sending) stay in `supabase/functions/` so their callers keep working.
- Server code verifies the caller's token and admin role through `src/lib/server-supabase.ts` before any privileged work; never trust role data sent by the browser.
- The phone app lives in `expo/` and shares the web app's accounts and data; it reads and writes only through zod-declared operations under `src/routes/api/public/` (generated client `expo/lib/api.gen.ts`), so installed builds keep working when tables change.
- New AI calls go through `@lovable.dev/ai-gateway` on the server (types in `src/generated/ai-gateway`); the LíderAI prompt and model live in `src/lib/lider-ai-prompt.ts` so the site and the phone app answer alike.
- Closing an account anonymizes and bans it (`src/lib/account-deletion.server.ts`) instead of deleting the auth user: deleting would cascade away history the coordination keeps.
- Phone notifications are queued as rows of `push_dispatches` (database triggers for publications, a server function for the coordination) and sent by `src/routes/api/public/push-send.ts` in steps: the Worker caps outside calls per request, and new Edge Functions cannot be created here.
