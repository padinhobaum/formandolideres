// Who receives a notification and what each phone is sent. Pure, so the tests cover the same code the sender runs.

export type PushPlatform = "ios" | "android";
export type PushKind = "notice" | "article" | "video" | "live" | "forum" | "manual";
export type PushAudience = "all" | "leaders" | "admins" | "users";

export interface PushDevice {
  token: string;
  platform: PushPlatform;
  user_id: string;
}

export interface PushDispatch {
  id: string;
  kind: PushKind;
  ref_id: string | null;
  title: string;
  body: string;
  path: string | null;
  audience: PushAudience;
  target_user_ids: string[] | null;
  exclude_user_id: string | null;
}

export interface RecipientContext {
  /** Accounts of the coordination. */
  adminIds: ReadonlySet<string>;
  /** People who blocked the author: they hear nothing about that author's posts. */
  blockerIds: ReadonlySet<string>;
}

export function pickRecipients(
  devices: readonly PushDevice[],
  dispatch: Pick<PushDispatch, "audience" | "target_user_ids" | "exclude_user_id">,
  context: RecipientContext,
): PushDevice[] {
  const targets = new Set(dispatch.target_user_ids ?? []);
  const seen = new Set<string>();
  return devices.filter((device) => {
    if (seen.has(device.token)) return false;
    if (device.user_id === dispatch.exclude_user_id) return false;
    if (context.blockerIds.has(device.user_id)) return false;
    if (dispatch.audience === "users" && !targets.has(device.user_id)) return false;
    if (dispatch.audience === "leaders" && context.adminIds.has(device.user_id)) return false;
    if (dispatch.audience === "admins" && !context.adminIds.has(device.user_id)) return false;
    seen.add(device.token);
    return true;
  });
}

/** What the app reads when the notification is tapped. */
function tapData(dispatch: PushDispatch) {
  const id = dispatch.ref_id ?? dispatch.id;
  return { id, path: dispatch.path ?? "", lov: { kind: dispatch.kind, id } };
}

/** iPhone: the app reads its data from the top-level `body` key. */
export function apnsPayload(dispatch: PushDispatch) {
  return {
    aps: { alert: { title: dispatch.title, body: dispatch.body }, sound: "default", "thread-id": dispatch.kind },
    body: tapData(dispatch),
  };
}

/** Android: data values are strings, and the app reads its data from `data.body` as JSON. */
export function fcmMessage(dispatch: PushDispatch, token: string) {
  return {
    message: {
      token,
      notification: { title: dispatch.title, body: dispatch.body },
      data: { body: JSON.stringify(tapData(dispatch)) },
      android: { priority: "HIGH", notification: { channel_id: dispatch.kind, sound: "default" } },
    },
  };
}
