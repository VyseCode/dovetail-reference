import { describe, expect, it } from "vitest";
import { ActionSchema } from "./validation";

describe("research workspace action validation", () => {
  it("trims a tag label before it is saved", () => {
    const parsed = ActionSchema.safeParse({
      type: "tag.create",
      projectKey: "onboarding",
      label: "  first impression  ",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success && parsed.data.type === "tag.create") {
      expect(parsed.data.label).toBe("first impression");
    }
  });

  it("rejects malformed record keys and undersized highlights", () => {
    const badKey = ActionSchema.safeParse({
      type: "theme.create",
      projectKey: "../other-project",
      name: "Useful pattern",
      description: "",
    });
    const shortHighlight = ActionSchema.safeParse({
      type: "highlight.create",
      projectKey: "onboarding",
      itemKey: "interview-01",
      text: "ok",
    });

    expect(badKey.success).toBe(false);
    expect(shortHighlight.success).toBe(false);
  });

  it("limits insight sources and rejects unknown action kinds", () => {
    const tooManySources = ActionSchema.safeParse({
      type: "insight.create",
      projectKey: "onboarding",
      title: "A useful insight",
      sourceKeys: Array.from({ length: 31 }, (_, index) => `highlight-${index}`),
    });
    const unknownAction = ActionSchema.safeParse({
      type: "record.delete",
      key: "highlight-01",
    });

    expect(tooManySources.success).toBe(false);
    expect(unknownAction.success).toBe(false);
  });

  it("defaults new insights to a draft with no linked evidence", () => {
    const parsed = ActionSchema.safeParse({
      type: "insight.create",
      projectKey: "onboarding",
      title: "Progress should be easier to see",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success && parsed.data.type === "insight.create") {
      expect(parsed.data.sourceKeys).toEqual([]);
      expect(parsed.data.body).toBe("");
    }
  });
});
