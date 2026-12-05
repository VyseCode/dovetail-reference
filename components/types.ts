export type ProjectRecord = {
  key: string;
  name: string;
  description: string;
  color: string;
  status: "active" | "archived";
};

export type ParticipantRecord = {
  key: string;
  projectKey: string;
  label: string;
  segment: string;
  role: string;
  region: string;
  attributes: Record<string, string>;
};

export type ItemRecord = {
  key: string;
  projectKey: string;
  kind: "interview" | "note";
  title: string;
  source: string;
  occurredAt: string;
  participantKey: string | null;
  content: string;
};

export type HighlightRecord = {
  key: string;
  projectKey: string;
  itemKey: string;
  text: string;
  color: "gold" | "violet" | "mint" | "rose";
  tagKeys: string[];
  themeKeys: string[];
};

export type TagRecord = {
  key: string;
  projectKey: string;
  label: string;
  color: string;
};

export type ThemeRecord = {
  key: string;
  projectKey: string;
  name: string;
  description: string;
  color: string;
  highlightKeys: string[];
};

export type InsightRecord = {
  key: string;
  projectKey: string;
  title: string;
  body: string;
  status: "draft" | "ready";
  sourceKeys: string[];
};

export type WorkspaceData = {
  projects: ProjectRecord[];
  participants: ParticipantRecord[];
  items: ItemRecord[];
  highlights: HighlightRecord[];
  tags: TagRecord[];
  themes: ThemeRecord[];
  insights: InsightRecord[];
};

export type Section =
  | "overview"
  | "interviews"
  | "highlights"
  | "themes"
  | "evidence"
  | "reports";
