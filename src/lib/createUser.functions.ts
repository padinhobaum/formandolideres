import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/server-supabase";

const InputSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(6).max(128),
  full_name: z.string().trim().max(200).optional(),
  role: z.string().trim().max(50).optional(),
  class_name: z.string().trim().max(100).optional(),
  avatar_url: z.string().url().max(2000).nullable().optional(),
});

export const createUser = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }) => {
    const { admin } = await requireAdmin(getRequestHeader("Authorization"));
    const { email, password, full_name, role, class_name, avatar_url } = data;

    const { data: newUser, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, class_name, avatar_url },
    });
    if (createError || !newUser.user) {
      throw new Error(createError?.message || "Failed to create user");
    }

    const { error: roleError } = await admin.from("user_roles").insert({
      user_id: newUser.user.id,
      role: role || "leader",
    });
    if (roleError) {
      throw new Error("User created but role assignment failed: " + roleError.message);
    }

    // Upsert profile with class_name and avatar_url (trigger may have already created it)
    const profileData: { user_id: string; full_name: string; class_name?: string; avatar_url?: string } = {
      user_id: newUser.user.id,
      full_name: full_name || email,
    };
    if (class_name) profileData.class_name = class_name;
    if (avatar_url) profileData.avatar_url = avatar_url;
    await admin.from("profiles").upsert(profileData, { onConflict: "user_id" });

    return { success: true as const, user_id: newUser.user.id };
  });
