import { describe, expect, it } from "vitest";

import { conversationTitle } from "@/lib/lider-ai-history";

describe("conversationTitle", () => {
  it("uses the first question on one line", () => {
    expect(conversationTitle("  Como resolver\num conflito?  ")).toBe("Como resolver um conflito?");
  });
  it("cuts a long question at 60 characters", () => {
    const title = conversationTitle("a".repeat(200));
    expect(title).toHaveLength(60);
    expect(title.endsWith("…")).toBe(true);
  });
  it("falls back when the question is blank", () => {
    expect(conversationTitle("   ")).toBe("Nova conversa");
  });
});
