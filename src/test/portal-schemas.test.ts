import { describe, expect, it } from "vitest";

import { bannerColor, excerptOf, summarize } from "@/lib/api-schemas/portal";

describe("excerptOf", () => {
  it("drops marks and pictures", () => {
    expect(excerptOf("**Olá, Líderes!**\n![foto](https://x/y.png)\nVeja o *procedimento*.")).toBe(
      "Olá, Líderes! Veja o procedimento.",
    );
  });

  it("cuts long text at a word and marks the cut", () => {
    const cut = excerptOf("palavra ".repeat(60), 40);
    expect(cut).toBe("palavra palavra palavra palavra palavra…");
  });
});

describe("summarize", () => {
  const row = (general: number, communication: number, yes: boolean, comments: string | null) => ({
    score_general: general,
    score_communication: communication,
    contributes_environment: yes,
    keeps_informed: yes,
    opens_space: !yes,
    comments,
  });

  it("averages grades to one decimal and counts yes answers as a share", () => {
    const result = summarize([row(8, 7, true, " Ótimo líder "), row(9, 6, true, null), row(6, 10, false, "")]);
    expect(result).toEqual({
      responses: 3,
      avgGeneral: 7.7,
      avgCommunication: 7.7,
      pctEnvironment: 67,
      pctInformed: 67,
      pctSpace: 33,
      comments: ["Ótimo líder"],
    });
  });

  it("is all zeros for a survey nobody answered", () => {
    expect(summarize([])).toMatchObject({ responses: 0, avgGeneral: 0, pctSpace: 0, comments: [] });
  });
});

describe("bannerColor", () => {
  it("keeps a banner's own color and falls back to the portal's blue", () => {
    expect(bannerColor("#258019")).toBe("#258019");
    expect(bannerColor(null)).toBe("#004f82");
    expect(bannerColor("red")).toBe("#004f82");
  });
});
