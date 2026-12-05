import { randomUUID } from "node:crypto";
import { connectToDatabase } from "./db";
import {
  Highlight,
  Insight,
  Participant,
  Project,
  ResearchItem,
  Tag,
  Theme,
} from "./models";
import type { WorkspaceAction } from "./validation";

type PlainRecord = Record<string, unknown>;

function clean<T>(rows: T[]) {
  return rows.map((value) => {
    const row = value as PlainRecord;
    const { _id: _ignoredId, __v: _ignoredVersion, ...rest } = row;
    if (rest.attributes instanceof Map) {
      rest.attributes = Object.fromEntries(rest.attributes);
    }
    return rest;
  });
}

export async function getWorkspace() {
  await connectToDatabase();
  const [projects, participants, items, tags, themes, highlights, insights] =
    await Promise.all([
      Project.find().sort({ createdAt: 1 }).lean(),
      Participant.find().sort({ label: 1 }).lean(),
      ResearchItem.find().sort({ occurredAt: -1 }).lean(),
      Tag.find().sort({ label: 1 }).lean(),
      Theme.find().sort({ createdAt: 1 }).lean(),
      Highlight.find().sort({ createdAt: -1 }).lean(),
      Insight.find().sort({ createdAt: -1 }).lean(),
    ]);

  return {
    projects: clean(projects),
    participants: clean(participants),
    items: clean(items),
    tags: clean(tags),
    themes: clean(themes),
    highlights: clean(highlights),
    insights: clean(insights),
  };
}

function newKey(prefix: string) {
  return `${prefix}-${randomUUID().slice(0, 8)}`;
}

export async function performAction(action: WorkspaceAction) {
  await connectToDatabase();
  switch (action.type) {
    case "project.create":
      return Project.create({
        key: newKey("project"),
        name: action.name,
        description: action.description,
        color: "violet",
      });
    case "project.update":
      return Project.findOneAndUpdate(
        { key: action.key },
        { name: action.name, description: action.description },
        { new: true, runValidators: true },
      );
    case "project.archive":
      return Project.findOneAndUpdate(
        { key: action.key },
        { status: "archived" },
        { new: true, runValidators: true },
      );
    case "item.create":
      return ResearchItem.create({
        key: newKey(action.kind),
        projectKey: action.projectKey,
        kind: action.kind,
        title: action.title,
        content: action.content,
        source: "Local note",
        occurredAt: new Date().toISOString().slice(0, 10),
        participantKey: null,
      });
    case "highlight.create": {
      const item = await ResearchItem.findOne({
        key: action.itemKey,
        projectKey: action.projectKey,
      }).lean();
      if (!item) throw new Error("Choose a source in this project before saving a highlight.");
      return Highlight.create({
        key: newKey("highlight"),
        projectKey: action.projectKey,
        itemKey: action.itemKey,
        text: action.text,
        color: action.color,
      });
    }
    case "highlight.tag": {
      const [highlight, tag] = await Promise.all([
        Highlight.findOne({ key: action.highlightKey }).lean(),
        Tag.findOne({ key: action.tagKey }).lean(),
      ]);
      if (!highlight || !tag || highlight.projectKey !== tag.projectKey) {
        throw new Error("That tag is not available in this project's library.");
      }
      return Highlight.findOneAndUpdate(
        { key: action.highlightKey },
        { $addToSet: { tagKeys: action.tagKey } },
        { new: true },
      );
    }
    case "tag.create":
      return Tag.create({
        key: newKey("tag"),
        projectKey: action.projectKey,
        label: action.label,
        color: "lavender",
      });
    case "theme.create":
      return Theme.create({
        key: newKey("theme"),
        projectKey: action.projectKey,
        name: action.name,
        description: action.description,
        color: "violet",
      });
    case "theme.attach": {
      const [theme, highlight] = await Promise.all([
        Theme.findOne({ key: action.themeKey }).lean(),
        Highlight.findOne({ key: action.highlightKey }).lean(),
      ]);
      if (!theme || !highlight || theme.projectKey !== highlight.projectKey) {
        throw new Error("Choose evidence from the same project as this theme.");
      }
      await Promise.all([
        Theme.updateOne(
          { key: action.themeKey },
          { $addToSet: { highlightKeys: action.highlightKey } },
        ),
        Highlight.updateOne(
          { key: action.highlightKey },
          { $addToSet: { themeKeys: action.themeKey } },
        ),
      ]);
      return Theme.findOne({ key: action.themeKey }).lean();
    }
    case "insight.create": {
      const sourceCount = await Highlight.countDocuments({
        key: { $in: action.sourceKeys },
        projectKey: action.projectKey,
      });
      if (sourceCount !== action.sourceKeys.length) {
        throw new Error("Every linked source must be a highlight from this project.");
      }
      return Insight.create({
        key: newKey("insight"),
        projectKey: action.projectKey,
        title: action.title,
        body: action.body,
        sourceKeys: action.sourceKeys,
        status: "draft",
      });
    }
    case "participant.update":
      return Participant.findOneAndUpdate(
        { key: action.key },
        { segment: action.segment, role: action.role, region: action.region },
        { new: true, runValidators: true },
      );
  }
}
