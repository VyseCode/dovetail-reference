import assert from "node:assert/strict";
import mongoose from "mongoose";
import { chromium } from "playwright";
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

const baseUrl = process.env.SMOKE_URL ?? "http://127.0.0.1:4039";
const stamp = Date.now();
const projectName = `Browser smoke ${stamp}`;
const noteTitle = `Synthetic passage ${stamp}`;
const noteBody = `Synthetic QA phrase ${stamp}: a clear first step makes the workspace easier to understand.`;

async function removeSmokeProject() {
  await connectToDatabase();
  const project = await Project.findOne({ name: projectName }).lean();
  if (!project) return;
  const projectKey = project.key;
  await Promise.all([
    Participant.deleteMany({ projectKey }),
    ResearchItem.deleteMany({ projectKey }),
    Highlight.deleteMany({ projectKey }),
    Tag.deleteMany({ projectKey }),
    Theme.deleteMany({ projectKey }),
    Insight.deleteMany({ projectKey }),
  ]);
  await Project.deleteOne({ key: projectKey });
}

async function main() {
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    browser = await chromium.launch({
      headless: true,
      executablePath: process.env.CHROME_BIN ?? "/usr/bin/google-chrome",
      args: ["--no-sandbox", "--disable-dev-shm-usage"],
    });
    const page = await browser.newPage({ acceptDownloads: true });
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    const response = await page.goto(baseUrl, { waitUntil: "networkidle" });
    assert.equal(response?.status(), 200, "workspace page should return HTTP 200");
    await page.getByRole("heading", { name: "Getting started without a guide" }).waitFor();

    await page.getByRole("button", { name: "New project" }).click();
    await page.getByLabel("Project name").fill(projectName);
    await page.getByLabel("Description").fill("Automated browser smoke data; synthetic and temporary.");
    await page.locator(".modal-card").getByRole("button", { name: "Create project", exact: true }).click();
    await page.getByRole("heading", { name: projectName }).waitFor();

    await page.locator(".source-add-button").click();
    await page.getByLabel("Title").fill(noteTitle);
    await page.getByLabel("Notes or transcript").fill(noteBody);
    await page.getByRole("button", { name: "Add to library" }).click();
    await page.getByRole("heading", { name: noteTitle }).waitFor();

    await page.getByRole("button", { name: "Capture a passage" }).click();
    await page.getByRole("button", { name: "Save highlight" }).click();
    await page.getByText(noteBody, { exact: false }).waitFor();

    await page.getByRole("button", { name: "Create tag" }).click();
    const tagName = `smoke-tag-${stamp}`;
    await page.getByLabel("Tag name").fill(tagName);
    await page.locator(".modal-card").getByRole("button", { name: "Create tag", exact: true }).click();
    await page.locator(".selected-highlight-tools .tag-chip").filter({ hasText: tagName }).waitFor();

    await page.getByRole("button", { name: "Create a theme" }).click();
    const themeName = `Clear first step ${stamp}`;
    await page.getByLabel("Theme name").fill(themeName);
    await page.getByLabel("What does this pattern mean?").fill("A useful orientation should make progress feel clear.");
    await page.getByRole("button", { name: "Create theme", exact: true }).click();
    await page.getByRole("button", { name: themeName }).waitFor();

    const search = page.getByRole("textbox", { name: "Search all research" });
    await search.fill(`Synthetic QA phrase ${stamp}`);
    const searchResult = page.locator(".search-results .search-result").first();
    await searchResult.waitFor();
    await searchResult.click();
    await page.getByRole("heading", { name: noteTitle }).waitFor();

    await page.locator(".section-tabs").getByRole("button", { name: "Reports" }).click();
    const downloadReady = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export summary" }).click();
    const download = await downloadReady;
    assert.match(download.suggestedFilename(), /research-summary\.md$/);

    await page.reload({ waitUntil: "networkidle" });
    await page.getByRole("heading", { name: projectName }).waitFor();
    await page.getByRole("heading", { name: noteTitle }).waitFor();
    await page.locator(".selected-highlight-tools .tag-chip").filter({ hasText: tagName }).waitFor();
    assert.deepEqual(pageErrors, [], `browser should not report runtime errors: ${pageErrors.join("; ")}`);

    console.log("Browser smoke passed: project, note, highlight, tag, theme, global search, Markdown export, reload.");
  } finally {
    await browser?.close();
    await removeSmokeProject();
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Browser smoke failed:", error);
  process.exitCode = 1;
});
