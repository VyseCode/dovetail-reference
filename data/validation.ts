import { z } from "zod";

const key = z.string().min(2).max(100).regex(/^[a-z0-9][a-z0-9-]*$/);
const shortText = z.string().trim().min(1).max(140);

export const ActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("project.create"),
    name: shortText,
    description: z.string().trim().max(500).default(""),
  }),
  z.object({
    type: z.literal("project.update"),
    key,
    name: shortText,
    description: z.string().trim().max(500).default(""),
  }),
  z.object({ type: z.literal("project.archive"), key }),
  z.object({
    type: z.literal("item.create"),
    projectKey: key,
    kind: z.enum(["interview", "note"]),
    title: shortText,
    content: z.string().trim().min(1).max(30000),
  }),
  z.object({
    type: z.literal("highlight.create"),
    projectKey: key,
    itemKey: key,
    text: z.string().trim().min(3).max(1200),
    color: z.enum(["gold", "violet", "mint", "rose"]).default("gold"),
  }),
  z.object({
    type: z.literal("highlight.tag"),
    highlightKey: key,
    tagKey: key,
  }),
  z.object({
    type: z.literal("tag.create"),
    projectKey: key,
    label: z.string().trim().min(1).max(48),
  }),
  z.object({
    type: z.literal("theme.create"),
    projectKey: key,
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(500).default(""),
  }),
  z.object({
    type: z.literal("theme.attach"),
    themeKey: key,
    highlightKey: key,
  }),
  z.object({
    type: z.literal("insight.create"),
    projectKey: key,
    title: z.string().trim().min(2).max(120),
    body: z.string().trim().max(2000).default(""),
    sourceKeys: z.array(key).max(30).default([]),
  }),
  z.object({
    type: z.literal("participant.update"),
    key,
    segment: z.string().trim().max(80),
    role: z.string().trim().max(100),
    region: z.string().trim().max(80),
  }),
]);

export type WorkspaceAction = z.infer<typeof ActionSchema>;
