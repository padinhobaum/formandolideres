// Sends one queued notification (a row of push_dispatches) to the phones: iPhone through Apple, Android through Firebase.
import { apnsPayload, fcmMessage, pickRecipients, type PushDevice, type PushDispatch } from "@/lib/push-recipients";
import { createAdminClient } from "@/lib/server-supabase";

const BUNDLE_ID = "app.formandolideres.x9t5qb";
const FCM_URL = "https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send";
// The server allows a limited number of outside calls per request, so a long list goes out in steps.
const STEP = 30;
const PARALLEL = 5;

type Outcome = { ok: true } | { ok: false; reason: string; dead: boolean };
interface Summary {
  ios: { sent: number; failed: number };
  android: { sent: number; failed: number };
  removed: number;
  reasons: Record<string, number>;
}

function b64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const encode = (value: unknown) => b64url(new TextEncoder().encode(JSON.stringify(value)));

// Apple accepts a provider token for an hour and rejects ones renewed too often. Filled inside a request only.
let cachedJwt: { value: string; at: number } | null = null;
async function apnsJwt(): Promise<string | null> {
  const keyId = process.env["APNS_KEY_ID"]?.trim();
  const teamId = process.env["APNS_TEAM_ID"]?.trim();
  const p8 = process.env["APNS_KEY_P8"];
  if (!keyId || !teamId || !p8) return null;
  if (cachedJwt && Date.now() - cachedJwt.at < 45 * 60_000) return cachedJwt.value;
  const pem = p8.replace(/-----[^-]+-----/g, "").replace(/\\n/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der as unknown as BufferSource, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = `${encode({ alg: "ES256", kid: keyId })}.${encode({ iss: teamId, iat: Math.floor(Date.now() / 1000) })}`;
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(head));
  cachedJwt = { value: `${head}.${b64url(new Uint8Array(signature))}`, at: Date.now() };
  return cachedJwt.value;
}

async function apnsPost(host: string, jwt: string, token: string, payload: string) {
  const res = await fetch(`https://${host}/3/device/${token}`, {
    method: "POST",
    headers: {
      authorization: `bearer ${jwt}`,
      "apns-topic": BUNDLE_ID,
      "apns-push-type": "alert",
      "apns-priority": "10",
      "apns-expiration": String(Math.floor(Date.now() / 1000) + 86_400),
      "content-type": "application/json",
    },
    body: payload,
  });
  const text = await res.text();
  if (res.ok) return { status: 200, reason: "" };
  let reason = String(res.status);
  try {
    reason = String((JSON.parse(text) as { reason?: string }).reason ?? res.status);
  } catch {
    // Apple always answers JSON; anything else keeps the status as the reason.
  }
  return { status: res.status, reason };
}

async function sendIos(dispatch: PushDispatch, token: string): Promise<Outcome> {
  const jwt = await apnsJwt().catch((error: unknown) => {
    console.error("APNs key could not be read", error);
    return null;
  });
  if (!jwt) return { ok: false, reason: "apns_not_configured", dead: false };
  const payload = JSON.stringify(apnsPayload(dispatch));
  let res = await apnsPost("api.push.apple.com", jwt, token, payload);
  // A build installed for development registers with Apple's test service.
  if (res.status === 400 && res.reason === "BadDeviceToken") res = await apnsPost("api.sandbox.push.apple.com", jwt, token, payload);
  if (res.status === 200) return { ok: true };
  if (res.status !== 400 && res.status !== 410) console.error(`APNs send failed [${res.status}]: ${res.reason}`);
  const dead = res.status === 410 || res.reason === "BadDeviceToken" || res.reason === "DeviceTokenNotForTopic";
  return { ok: false, reason: `apns_${res.reason}`, dead };
}

async function sendAndroid(dispatch: PushDispatch, token: string): Promise<Outcome> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["FIREBASE_MESSAGING_API_KEY"];
  if (!lovableKey || !connectionKey) return { ok: false, reason: "fcm_not_configured", dead: false };
  const res = await fetch(FCM_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": connectionKey, "Content-Type": "application/json" },
    body: JSON.stringify(fcmMessage(dispatch, token)),
  });
  const body = await res.text();
  if (res.ok) return { ok: true };
  const status = /"status":\s*"([A-Z_]+)"/.exec(body)?.[1] ?? String(res.status);
  console.error(`FCM send failed [${res.status}]: ${body.slice(0, 400)}`);
  // Only a token Firebase itself calls gone or malformed is removed; a rejected message keeps the phone.
  const dead = status === "UNREGISTERED" || (status === "INVALID_ARGUMENT" && /registration token/i.test(body));
  return { ok: false, reason: `fcm_${status}`, dead };
}

const emptySummary = (): Summary => ({ ios: { sent: 0, failed: 0 }, android: { sent: 0, failed: 0 }, removed: 0, reasons: {} });

/**
 * Sends the next step of a queued notification. The row is claimed first, so a repeated call sends nothing twice,
 * and `ringToken` is the secret the database stored with the row.
 */
export async function sendDispatchStep(id: string, ringToken: string): Promise<{ status: "skipped" | "more" | "sent" }> {
  const admin = createAdminClient();
  const claim = await admin
    .from("push_dispatches")
    .update({ status: "sending" })
    .eq("id", id)
    .eq("ring_token", ringToken)
    .eq("status", "pending")
    .select()
    .maybeSingle();
  if (claim.error) throw claim.error;
  if (!claim.data) return { status: "skipped" };
  const row = claim.data as PushDispatch & { cursor: string | null; result: Summary | null };

  try {
    let query = admin.from("push_devices").select("token, platform, user_id").order("token").limit(1000);
    if (row.cursor) query = query.gt("token", row.cursor);
    if (row.audience === "users") query = query.in("user_id", row.target_user_ids ?? []);
    const [devices, admins, blockers] = await Promise.all([
      query,
      admin.from("user_roles").select("user_id").eq("role", "admin"),
      row.exclude_user_id
        ? admin.from("user_blocks").select("blocker_id").eq("blocked_id", row.exclude_user_id)
        : Promise.resolve({ data: [] as { blocker_id: string }[], error: null }),
    ]);
    if (devices.error) throw devices.error;
    if (admins.error) throw admins.error;
    if (blockers.error) throw blockers.error;
    const recipients = pickRecipients(devices.data as PushDevice[], row, {
      adminIds: new Set(admins.data.map((item) => item.user_id as string)),
      blockerIds: new Set((blockers.data ?? []).map((item) => item.blocker_id as string)),
    });
    const step = recipients.slice(0, STEP);
    const more = recipients.length > STEP || devices.data.length === 1000;

    const summary: Summary = row.result && "ios" in row.result ? row.result : emptySummary();
    const dead: string[] = [];
    for (let i = 0; i < step.length; i += PARALLEL) {
      await Promise.all(
        step.slice(i, i + PARALLEL).map(async (device) => {
          const outcome: Outcome = await (device.platform === "ios" ? sendIos(row, device.token) : sendAndroid(row, device.token)).catch(
            (): Outcome => ({ ok: false, reason: "network", dead: false }),
          );
          const side = device.platform === "ios" ? summary.ios : summary.android;
          if (outcome.ok) side.sent += 1;
          else {
            side.failed += 1;
            summary.reasons[outcome.reason] = (summary.reasons[outcome.reason] ?? 0) + 1;
            if (outcome.dead) dead.push(device.token);
          }
        }),
      );
    }
    if (dead.length > 0) {
      const removed = await admin.from("push_devices").delete().in("token", dead);
      if (!removed.error) summary.removed += dead.length;
    }
    const totals = {
      devices_sent: summary.ios.sent + summary.android.sent,
      devices_failed: summary.ios.failed + summary.android.failed,
      result: summary,
    };
    const last = step[step.length - 1]?.token ?? devices.data[devices.data.length - 1]?.token;
    const next = more && last
      ? { ...totals, status: "pending", cursor: last } // the database rings again for the next step
      : { ...totals, status: "sent", sent_at: new Date().toISOString() };
    const saved = await admin.from("push_dispatches").update(next).eq("id", id);
    if (saved.error) throw saved.error;
    return { status: more && last ? "more" : "sent" };
  } catch (error) {
    console.error("push send failed", error);
    await admin
      .from("push_dispatches")
      .update({ status: "failed", result: { error: error instanceof Error ? error.message : String(error) }, sent_at: new Date().toISOString() })
      .eq("id", id);
    throw error;
  }
}
