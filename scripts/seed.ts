import mongoose from "mongoose";
import { connectToDatabase } from "../data/db";
import {
  Highlight,
  Insight,
  Participant,
  Project,
  ResearchItem,
  Tag,
  Theme,
} from "../data/models";

const projects = [
  {
    key: "onboarding",
    name: "First week, made simple",
    description: "How new customers find their footing in the first week.",
    color: "violet",
    status: "active",
  },
  {
    key: "mobile-banking",
    name: "Everyday money moments",
    description: "A look at confidence and clarity in daily money tasks.",
    color: "peach",
    status: "active",
  },
  {
    key: "voice-of-customer",
    name: "Voice of customer",
    description: "A small collection of synthetic feedback notes.",
    color: "mint",
    status: "active",
  },
];

const participants = [
  {
    key: "participant-01",
    projectKey: "onboarding",
    label: "Participant 01",
    segment: "New customer",
    role: "Independent maker",
    region: "North America",
    attributes: { device: "Mobile", experience: "First-time" },
  },
  {
    key: "participant-02",
    projectKey: "onboarding",
    label: "Participant 02",
    segment: "New customer",
    role: "Small team lead",
    region: "Europe",
    attributes: { device: "Desktop", experience: "First-time" },
  },
  {
    key: "participant-03",
    projectKey: "mobile-banking",
    label: "Participant 03",
    segment: "Returning customer",
    role: "Everyday user",
    region: "North America",
    attributes: { device: "Mobile", experience: "Returning" },
  },
];

const items = [
  {
    key: "interview-01",
    projectKey: "onboarding",
    kind: "interview",
    title: "Getting started without a guide",
    source: "Synthetic interview",
    occurredAt: "2025-03-18",
    participantKey: "participant-01",
    content:
      "I usually know what I want to do, but the first screen gave me three different places to begin. I picked the one that looked most familiar and hoped it was the right one.\n\nWhen I saw a small example already in the workspace, that helped more than the checklist. I could change it and understand what the product was for without reading a long explanation.\n\nI came back the next day because I had saved a note for myself. I would have forgotten otherwise. The reminder was useful, but it was a little hard to tell whether I had finished setup or just hidden the prompt.",
  },
  {
    key: "interview-02",
    projectKey: "onboarding",
    kind: "interview",
    title: "A calmer first session",
    source: "Synthetic interview",
    occurredAt: "2025-03-20",
    participantKey: "participant-02",
    content:
      "The welcome page looked friendly, but I was not sure how much time I needed. I started a project because it felt like the smallest step.\n\nInviting my teammate was the moment I felt we were actually set up. Before that, the empty screen made me wonder if I had missed something.\n\nI like seeing a clear next step. I do not need a tour of every feature; I just want to know what is useful right now.",
  },
  {
    key: "interview-03",
    projectKey: "mobile-banking",
    kind: "interview",
    title: "Checking in between errands",
    source: "Synthetic interview",
    occurredAt: "2025-03-24",
    participantKey: "participant-03",
    content:
      "I open the app for a quick check, usually while I am doing something else. A short summary is more helpful than a long list of numbers.\n\nIf something changed, I want to understand why before I decide what to do. A plain explanation makes me feel more confident than a bright alert by itself.",
  },
  {
    key: "note-01",
    projectKey: "voice-of-customer",
    kind: "note",
    title: "Feedback desk — week 12",
    source: "Synthetic research note",
    occurredAt: "2025-03-26",
    participantKey: null,
    content:
      "Several fictional feedback snippets mentioned uncertainty about what to do next. These notes are generated for this demo and do not represent real customer statements.\n\nOpportunity: make progress visible, use examples to explain the value of a first action, and keep setup guidance contextual.",
  },
];

const tags = [
  { key: "tag-first-impression", projectKey: "onboarding", label: "first impression", color: "lavender" },
  { key: "tag-guidance", projectKey: "onboarding", label: "guidance", color: "peach" },
  { key: "tag-progress", projectKey: "onboarding", label: "progress cues", color: "mint" },
  { key: "tag-confidence", projectKey: "onboarding", label: "confidence", color: "blue" },
  { key: "tag-quick-check", projectKey: "mobile-banking", label: "quick check-in", color: "peach" },
  { key: "tag-clarity", projectKey: "mobile-banking", label: "clarity", color: "lavender" },
];

const highlights = [
  {
    key: "highlight-01",
    projectKey: "onboarding",
    itemKey: "interview-01",
    text: "the first screen gave me three different places to begin",
    color: "gold",
    tagKeys: ["tag-first-impression"],
    themeKeys: ["theme-guided-start"],
  },
  {
    key: "highlight-02",
    projectKey: "onboarding",
    itemKey: "interview-01",
    text: "a small example already in the workspace, that helped more than the checklist",
    color: "violet",
    tagKeys: ["tag-guidance"],
    themeKeys: ["theme-guided-start"],
  },
  {
    key: "highlight-03",
    projectKey: "onboarding",
    itemKey: "interview-02",
    text: "I do not need a tour of every feature; I just want to know what is useful right now",
    color: "mint",
    tagKeys: ["tag-guidance", "tag-confidence"],
    themeKeys: ["theme-guided-start"],
  },
  {
    key: "highlight-04",
    projectKey: "onboarding",
    itemKey: "interview-02",
    text: "the empty screen made me wonder if I had missed something",
    color: "rose",
    tagKeys: ["tag-progress"],
    themeKeys: ["theme-visible-progress"],
  },
  {
    key: "highlight-05",
    projectKey: "mobile-banking",
    itemKey: "interview-03",
    text: "A short summary is more helpful than a long list of numbers",
    color: "gold",
    tagKeys: ["tag-quick-check"],
    themeKeys: ["theme-clear-check-ins"],
  },
  {
    key: "highlight-06",
    projectKey: "mobile-banking",
    itemKey: "interview-03",
    text: "I want to understand why before I decide what to do",
    color: "violet",
    tagKeys: ["tag-clarity"],
    themeKeys: ["theme-clear-check-ins"],
  },
];

const themes = [
  {
    key: "theme-guided-start",
    projectKey: "onboarding",
    name: "A guided start, not a feature tour",
    description: "People want one useful next step and an example they can explore.",
    color: "violet",
    highlightKeys: ["highlight-01", "highlight-02", "highlight-03"],
  },
  {
    key: "theme-visible-progress",
    projectKey: "onboarding",
    name: "Make progress feel visible",
    description: "Clear setup states can replace guesswork on an empty screen.",
    color: "peach",
    highlightKeys: ["highlight-04"],
  },
  {
    key: "theme-clear-check-ins",
    projectKey: "mobile-banking",
    name: "Quick check-ins need context",
    description: "A concise summary and a plain-language why help people feel informed.",
    color: "mint",
    highlightKeys: ["highlight-05", "highlight-06"],
  },
];

const insights = [
  {
    key: "insight-first-action",
    projectKey: "onboarding",
    title: "A useful example beats a broad tour",
    body: "Participants described examples and one timely next step as more helpful than seeing every feature upfront.",
    status: "ready",
    sourceKeys: ["highlight-01", "highlight-02", "highlight-03"],
  },
  {
    key: "insight-setup-state",
    projectKey: "onboarding",
    title: "Show whether setup is complete",
    body: "Ambiguous prompts and empty states leave people unsure whether they have made progress.",
    status: "draft",
    sourceKeys: ["highlight-04"],
  },
  {
    key: "insight-brief-context",
    projectKey: "mobile-banking",
    title: "Keep quick summaries explainable",
    body: "Short check-ins work best when changes include a simple explanation.",
    status: "ready",
    sourceKeys: ["highlight-05", "highlight-06"],
  },
];

async function seedCollection(model: typeof Project, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  await model.bulkWrite(
    rows.map((row) => ({
      updateOne: {
        filter: { key: row.key },
        update: { $setOnInsert: row },
        upsert: true,
      },
    })),
  );
}

async function main() {
  await connectToDatabase();
  await seedCollection(Project, projects);
  await seedCollection(Participant, participants);
  await seedCollection(ResearchItem, items);
  await seedCollection(Tag, tags);
  await seedCollection(Theme, themes);
  await seedCollection(Highlight, highlights);
  await seedCollection(Insight, insights);
  const counts = await Promise.all(
    [Project, Participant, ResearchItem, Tag, Theme, Highlight, Insight].map((model) =>
      model.countDocuments(),
    ),
  );
  const [projectCount, participantCount, itemCount, tagCount, themeCount, highlightCount, insightCount] =
    counts;
  console.log(
    `Seed complete (safe upsert): ${projectCount} projects, ${participantCount} participants, ${itemCount} items, ${tagCount} tags, ${themeCount} themes, ${highlightCount} highlights, ${insightCount} insights.`,
  );
  await mongoose.disconnect();
}

main().catch((error: unknown) => {
  console.error("Seed failed:", error);
  process.exitCode = 1;
});
