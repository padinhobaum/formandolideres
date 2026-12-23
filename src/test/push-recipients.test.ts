import { describe, expect, it } from "vitest";

import { apnsPayload, fcmMessage, pickRecipients, type PushDevice, type PushDispatch } from "@/lib/push-recipients";

const devices: PushDevice[] = [
  { token: "a-ios", platform: "ios", user_id: "author" },
  { token: "b-ios", platform: "ios", user_id: "leader-1" },
  { token: "c-android", platform: "android", user_id: "leader-2" },
  { token: "d-android", platform: "android", user_id: "admin-1" },
];
const context = { adminIds: new Set(["admin-1", "author"]), blockerIds: new Set<string>() };
const tokens = (list: PushDevice[]) => list.map((device) => device.token);

describe("pickRecipients", () => {
  it("sends a publication to everyone except the person who published it", () => {
    const got = pickRecipients(devices, { audience: "all", target_user_ids: null, exclude_user_id: "author" }, context);
    expect(tokens(got)).toEqual(["b-ios", "c-android", "d-android"]);
  });

  it("sends a targeted notice only to the people it was addressed to", () => {
    const got = pickRecipients(devices, { audience: "users", target_user_ids: ["leader-2"], exclude_user_id: "author" }, context);
    expect(tokens(got)).toEqual(["c-android"]);
  });

  it("separates leaders from the coordination", () => {
    const base = { target_user_ids: null, exclude_user_id: null };
    expect(tokens(pickRecipients(devices, { ...base, audience: "leaders" }, context))).toEqual(["b-ios", "c-android"]);
    expect(tokens(pickRecipients(devices, { ...base, audience: "admins" }, context))).toEqual(["a-ios", "d-android"]);
  });

  it("tells nothing to someone who blocked the author", () => {
    const got = pickRecipients(
      devices,
      { audience: "all", target_user_ids: null, exclude_user_id: "author" },
      { ...context, blockerIds: new Set(["leader-1"]) },
    );
    expect(tokens(got)).toEqual(["c-android", "d-android"]);
  });
});

describe("notification payloads", () => {
  const dispatch: PushDispatch = {
    id: "d1", kind: "notice", ref_id: "n1", title: "Novo aviso", body: "Reunião sexta", path: null,
    audience: "all", target_user_ids: null, exclude_user_id: null,
  };

  it("carries the kind and the item to open on both platforms", () => {
    expect(apnsPayload(dispatch).body).toEqual({ id: "n1", path: "", lov: { kind: "notice", id: "n1" } });
    const android = fcmMessage(dispatch, "tok").message;
    expect(JSON.parse(android.data.body)).toEqual({ id: "n1", path: "", lov: { kind: "notice", id: "n1" } });
    expect(android.android.notification.channel_id).toBe("notice");
  });
});
