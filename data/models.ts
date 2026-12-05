import mongoose, { Schema } from "mongoose";

const common = { timestamps: true, versionKey: false as const };

const ProjectSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 90 },
    description: { type: String, default: "", maxlength: 500 },
    color: { type: String, default: "violet" },
    status: { type: String, enum: ["active", "archived"], default: "active" },
  },
  common,
);

const ParticipantSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    projectKey: { type: String, required: true, index: true },
    label: { type: String, required: true, maxlength: 80 },
    segment: { type: String, default: "Unassigned", maxlength: 80 },
    role: { type: String, default: "", maxlength: 100 },
    region: { type: String, default: "", maxlength: 80 },
    attributes: { type: Map, of: String, default: {} },
  },
  common,
);

const ResearchItemSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    projectKey: { type: String, required: true, index: true },
    kind: { type: String, enum: ["interview", "note"], required: true },
    title: { type: String, required: true, maxlength: 140 },
    source: { type: String, default: "Local demo", maxlength: 80 },
    occurredAt: { type: String, default: "" },
    participantKey: { type: String, default: null },
    content: { type: String, required: true, maxlength: 30000 },
  },
  common,
);

const HighlightSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    projectKey: { type: String, required: true, index: true },
    itemKey: { type: String, required: true, index: true },
    text: { type: String, required: true, maxlength: 1200 },
    color: { type: String, enum: ["gold", "violet", "mint", "rose"], default: "gold" },
    tagKeys: { type: [String], default: [] },
    themeKeys: { type: [String], default: [] },
  },
  common,
);

const TagSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    projectKey: { type: String, required: true, index: true },
    label: { type: String, required: true, maxlength: 48 },
    color: { type: String, default: "lavender", maxlength: 24 },
  },
  common,
);

const ThemeSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    projectKey: { type: String, required: true, index: true },
    name: { type: String, required: true, maxlength: 100 },
    description: { type: String, default: "", maxlength: 500 },
    color: { type: String, default: "violet" },
    highlightKeys: { type: [String], default: [] },
  },
  common,
);

const InsightSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    projectKey: { type: String, required: true, index: true },
    title: { type: String, required: true, maxlength: 120 },
    body: { type: String, default: "", maxlength: 2000 },
    status: { type: String, enum: ["draft", "ready"], default: "draft" },
    sourceKeys: { type: [String], default: [] },
  },
  common,
);

export const Project = mongoose.models.Project ?? mongoose.model("Project", ProjectSchema);
export const Participant =
  mongoose.models.Participant ?? mongoose.model("Participant", ParticipantSchema);
export const ResearchItem =
  mongoose.models.ResearchItem ?? mongoose.model("ResearchItem", ResearchItemSchema);
export const Highlight =
  mongoose.models.Highlight ?? mongoose.model("Highlight", HighlightSchema);
export const Tag = mongoose.models.Tag ?? mongoose.model("Tag", TagSchema);
export const Theme = mongoose.models.Theme ?? mongoose.model("Theme", ThemeSchema);
export const Insight = mongoose.models.Insight ?? mongoose.model("Insight", InsightSchema);
