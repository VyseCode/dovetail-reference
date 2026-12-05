"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Button, Icon, Modal, TagChip } from "@/components/ui";
import type {
  HighlightRecord,
  InsightRecord,
  ItemRecord,
  ParticipantRecord,
  ProjectRecord,
  Section,
  TagRecord,
  ThemeRecord,
  WorkspaceData,
} from "@/components/types";

type ModalName = "project" | "edit-project" | "note" | "tag" | "theme" | "insight" | "participant";
type SearchHit = { label: string; detail: string; projectKey: string; itemKey?: string };

const emptyWorkspace: WorkspaceData = {
  projects: [],
  participants: [],
  items: [],
  highlights: [],
  tags: [],
  themes: [],
  insights: [],
};

const sections: { key: Section; label: string; icon: "home" | "folder" | "quote" | "spark" | "board" | "report" }[] = [
  { key: "overview", label: "Overview", icon: "home" },
  { key: "interviews", label: "Interviews & notes", icon: "folder" },
  { key: "highlights", label: "Highlights", icon: "quote" },
  { key: "themes", label: "Themes", icon: "spark" },
  { key: "evidence", label: "Evidence board", icon: "board" },
  { key: "reports", label: "Reports", icon: "report" },
];

const colors = ["gold", "violet", "mint", "rose"] as const;

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function relativeDate(value: string) {
  if (!value) return "Recently added";
  return new Date(`${value}T12:00:00`).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function highlightColor(color: string) {
  return `highlight ${color === "gold" ? "" : color}`.trim();
}

function savedSelection(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  try {
    return window.localStorage.getItem(name) ?? fallback;
  } catch {
    return fallback;
  }
}

function markTranscript(text: string, marks: HighlightRecord[]) {
  const found = marks
    .map((mark) => ({ ...mark, index: text.toLowerCase().indexOf(mark.text.toLowerCase()) }))
    .filter((mark) => mark.index >= 0)
    .sort((a, b) => a.index - b.index || b.text.length - a.text.length);
  if (found.length === 0) return text;
  const chunks: React.ReactNode[] = [];
  let cursor = 0;
  for (const mark of found) {
    if (mark.index < cursor) continue;
    if (mark.index > cursor) chunks.push(text.slice(cursor, mark.index));
    chunks.push(
      <mark className={highlightColor(mark.color)} key={`${mark.key}-${mark.index}`}>
        {text.slice(mark.index, mark.index + mark.text.length)}
      </mark>,
    );
    cursor = mark.index + mark.text.length;
  }
  if (cursor < text.length) chunks.push(text.slice(cursor));
  return chunks;
}

export function WorkspaceApp() {
  const [data, setData] = useState<WorkspaceData>(emptyWorkspace);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [projectKey, setProjectKey] = useState(() => savedSelection("dovetail-project", "onboarding"));
  const [itemKey, setItemKey] = useState(() => savedSelection("dovetail-item", "interview-01"));
  const [section, setSection] = useState<Section>("interviews");
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [highlightTagFilter, setHighlightTagFilter] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedHighlightKey, setSelectedHighlightKey] = useState("");
  const [selectedPassage, setSelectedPassage] = useState("");
  const [selectedThemeKey, setSelectedThemeKey] = useState("");
  const [modal, setModal] = useState<ModalName | null>(null);
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const reload = useCallback(async () => {
    try {
      const response = await fetch("/api/workspace", { cache: "no-store" });
      const payload = (await response.json()) as WorkspaceData & { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Could not load the research library.");
      setLoadError("");
      setData(payload);
      setProjectKey((current) =>
        payload.projects.some((project) => project.key === current) ? current : payload.projects[0]?.key ?? "",
      );
      setItemKey((current) =>
        payload.items.some((item) => item.key === current) ? current : payload.items[0]?.key ?? "",
      );
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "The library is unavailable.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/workspace", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json()) as WorkspaceData & { error?: string };
        if (!response.ok) throw new Error(payload.error ?? "Could not load the research library.");
        return payload;
      })
      .then((payload) => {
        if (cancelled) return;
        setLoadError("");
        setData(payload);
        setProjectKey((current) =>
          payload.projects.some((record) => record.key === current) ? current : payload.projects[0]?.key ?? "",
        );
        setItemKey((current) =>
          payload.items.some((record) => record.key === current) ? current : payload.items[0]?.key ?? "",
        );
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : "The library is unavailable.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      if (projectKey) window.localStorage.setItem("dovetail-project", projectKey);
      if (itemKey) window.localStorage.setItem("dovetail-item", itemKey);
    } catch {
      // Remembering the current selection is optional when browser storage is disabled.
    }
  }, [projectKey, itemKey]);

  useEffect(() => {
    function handleSearchShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
      if (event.key === "Escape") setSearchOpen(false);
    }
    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, []);

  const project = data.projects.find((record) => record.key === projectKey);
  const activeItems = useMemo(
    () => data.items.filter((item) => item.projectKey === projectKey),
    [data.items, projectKey],
  );
  const filteredItems = activeItems.filter((item) =>
    `${item.title} ${item.kind} ${item.content}`.toLowerCase().includes(sourceFilter.trim().toLowerCase()),
  );
  const activeItem = activeItems.find((item) => item.key === itemKey) ?? activeItems[0];
  const activeParticipant = data.participants.find(
    (person) => person.key === activeItem?.participantKey,
  );
  const projectHighlights = data.highlights.filter((highlight) => highlight.projectKey === projectKey);
  const visibleHighlights = projectHighlights.filter(
    (highlight) => !highlightTagFilter || highlight.tagKeys.includes(highlightTagFilter),
  );
  const activeItemHighlights = projectHighlights.filter((highlight) => highlight.itemKey === activeItem?.key);
  const projectTags = data.tags.filter((tag) => tag.projectKey === projectKey);
  const projectThemes = data.themes.filter((theme) => theme.projectKey === projectKey);
  const projectInsights = data.insights.filter((insight) => insight.projectKey === projectKey);
  const activeHighlight =
    projectHighlights.find((highlight) => highlight.key === selectedHighlightKey) ?? projectHighlights[0];
  const activeTheme =
    projectThemes.find((theme) => theme.key === selectedThemeKey) ?? projectThemes[0];
  const activeProjects = data.projects.filter((record) => record.status === "active");

  const searchHits = useMemo<SearchHit[]>(() => {
    const needle = query.trim().toLowerCase();
    if (needle.length < 2) return [];
    const hits: SearchHit[] = [];
    for (const item of data.items) {
      if (`${item.title} ${item.content}`.toLowerCase().includes(needle)) {
        hits.push({
          label: item.title,
          detail: `${item.kind === "interview" ? "Interview" : "Note"} · ${data.projects.find((p) => p.key === item.projectKey)?.name ?? "Project"}`,
          projectKey: item.projectKey,
          itemKey: item.key,
        });
      }
    }
    for (const highlight of data.highlights) {
      if (highlight.text.toLowerCase().includes(needle)) {
        const source = data.items.find((item) => item.key === highlight.itemKey);
        hits.push({
          label: `“${highlight.text}”`,
          detail: `Highlight · ${source?.title ?? "Source"}`,
          projectKey: highlight.projectKey,
          itemKey: highlight.itemKey,
        });
      }
    }
    for (const theme of data.themes) {
      if (`${theme.name} ${theme.description}`.toLowerCase().includes(needle)) {
        hits.push({ label: theme.name, detail: "Theme", projectKey: theme.projectKey });
      }
    }
    for (const insight of data.insights) {
      if (`${insight.title} ${insight.body}`.toLowerCase().includes(needle)) {
        hits.push({ label: insight.title, detail: "Insight", projectKey: insight.projectKey });
      }
    }
    return hits.slice(0, 7);
  }, [data, query]);

  async function runAction(action: Record<string, unknown>, message = "Saved to this workspace.") {
    setBusy(true);
    setFeedback("");
    try {
      const response = await fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action),
      });
      const payload = (await response.json()) as { ok?: boolean; result?: Record<string, unknown>; error?: string };
      if (!response.ok) throw new Error(payload.error ?? "That change could not be saved.");
      await reload();
      setFeedback(message);
      return payload.result ?? null;
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "That change could not be saved.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  function chooseProject(key: string) {
    setProjectKey(key);
    setHighlightTagFilter("");
    const nextItem = data.items.find((item) => item.projectKey === key);
    setItemKey(nextItem?.key ?? "");
    setSection("interviews");
    setFeedback("");
  }

  function submitForm(event: FormEvent<HTMLFormElement>, callback: (form: FormData) => void) {
    event.preventDefault();
    callback(new FormData(event.currentTarget));
  }

  async function saveHighlight(text = selectedPassage) {
    if (!activeItem || !project || text.trim().length < 3) return;
    const result = await runAction(
      {
        type: "highlight.create",
        projectKey: project.key,
        itemKey: activeItem.key,
        text: text.trim().slice(0, 1200),
        color: colors[projectHighlights.length % colors.length],
      },
      "Passage saved as a highlight.",
    );
    if (result?.key) setSelectedHighlightKey(String(result.key));
    setSelectedPassage("");
  }

  function openInsightModal(sourceKey?: string) {
    setSelectedSources(sourceKey ? [sourceKey] : []);
    setModal("insight");
  }

  function exportSummary() {
    if (!project) return;
    const rows = [
      `# ${project.name} — research summary`,
      "",
      `> Local demo export · Synthetic study material only · ${new Date().toLocaleDateString()}`,
      "",
      project.description,
      "",
      `## Library (${activeItems.length} sources)`,
      ...activeItems.map((item) => `- **${item.title}** (${item.kind}; ${relativeDate(item.occurredAt)})`),
      "",
      `## Themes (${projectThemes.length})`,
      ...projectThemes.map(
        (theme) =>
          `- **${theme.name}** — ${theme.description} (${theme.highlightKeys.length} evidence passages)`,
      ),
      "",
      `## Insights (${projectInsights.length})`,
      ...projectInsights.map(
        (insight) =>
          `- **${insight.title}** — ${insight.body || "No summary yet"} (${insight.sourceKeys.length} linked passages)`,
      ),
      "",
      `## Highlights (${projectHighlights.length})`,
      ...projectHighlights.map((highlight) => {
        const source = data.items.find((item) => item.key === highlight.itemKey);
        return `- “${highlight.text}” — ${source?.title ?? "Research source"}`;
      }),
      "",
      "This local summary contains only the synthetic sample study and notes created in this reference app.",
    ];
    const file = new Blob([rows.join("\n")], { type: "text/markdown;charset=utf-8" });
    const href = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = href;
    link.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-research-summary.md`;
    link.click();
    URL.revokeObjectURL(href);
    setFeedback("Local summary exported.");
  }

  if (loading) {
    return (
      <main className="loading-screen">
        <div className="loading-mark">d</div>
        <div className="loading-copy">
          <strong>Opening your research space</strong>
          <span>Loading the local library…</span>
          <div className="loading-track"><i /></div>
        </div>
      </main>
    );
  }

  if (loadError && data.projects.length === 0) {
    return (
      <main className="error-screen">
        <div className="empty-icon"><Icon name="folder" size={24} /></div>
        <span className="eyebrow">LOCAL WORKSPACE</span>
        <h1>Your library is taking a moment</h1>
        <p>{loadError}</p>
        <Button variant="primary" onClick={() => { setLoading(true); void reload(); }}>Try again</Button>
        <small>Check that MongoDB is running at 127.0.0.1:27017 and run <code>npm run seed</code>.</small>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-row">
          <div className="brand-mark">d</div>
          <span>dovetail</span>
          <button className="icon-button brand-menu" aria-label="Workspace menu"><Icon name="chevron" size={15} /></button>
        </div>
        <button className="workspace-switch">
          <span className="workspace-avatar">S</span>
          <span><strong>Studio North</strong><small>Research workspace</small></span>
          <Icon name="chevron" size={14} />
        </button>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Workspace navigation">
          {sections.map((entry) => (
            <button
              aria-current={section === entry.key ? "page" : undefined}
              className={`nav-item ${section === entry.key ? "selected" : ""}`}
              key={entry.key}
              onClick={() => setSection(entry.key)}
            >
              <Icon name={entry.icon} size={17} />
              <span>{entry.label}</span>
              {entry.key === "highlights" && <span className="nav-count">{projectHighlights.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-projects-head">
          <span className="sidebar-label">PROJECTS</span>
          <button className="icon-button small-icon" aria-label="Create project" onClick={() => setModal("project")}>
            <Icon name="plus" size={16} />
          </button>
        </div>
        <div className="project-nav">
          {activeProjects.map((record) => (
            <button
              className={`project-nav-item ${projectKey === record.key ? "selected" : ""}`}
              key={record.key}
              onClick={() => chooseProject(record.key)}
            >
              <span className={`project-dot dot-${record.color}`} />
              <span>{record.name}</span>
              {projectKey === record.key && <span className="project-active-dot" />}
            </button>
          ))}
          {activeProjects.length === 0 && <span className="sidebar-empty">No active projects yet</span>}
        </div>
        <button className="new-project-link" onClick={() => setModal("project")}>
          <Icon name="plus" size={15} /> New project
        </button>
        <div className="sidebar-footer">
          <div className="local-note">
            <span className="local-note-icon">✳</span>
            <span><strong>Just for your team</strong><small>Demo data · stored locally</small></span>
          </div>
          <div className="account-row">
            <span className="account-avatar">M</span>
            <span><strong>Morgan Lee</strong><small>Workspace admin</small></span>
            <Icon name="more" size={16} />
          </div>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="topbar">
          <div className="mobile-brand"><div className="brand-mark">d</div><span>dovetail</span></div>
          <div className="breadcrumbs">
            <span>Studio North</span><span className="breadcrumb-slash">/</span>
            <strong>{project?.name ?? "Research library"}</strong>
          </div>
          <div className="topbar-actions">
            <div className="global-search">
              <Icon name="search" size={16} />
              <input
                aria-label="Search all research"
                placeholder="Search anything"
                ref={searchInputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setSearchOpen(false);
                  if (event.key === "Enter" && searchHits[0]) {
                    setProjectKey(searchHits[0].projectKey);
                    if (searchHits[0].itemKey) setItemKey(searchHits[0].itemKey);
                    setSection(searchHits[0].itemKey ? "interviews" : "evidence");
                    setSearchOpen(false);
                  }
                }}
              />
              <kbd>⌘ K</kbd>
              {searchOpen && query.trim().length >= 2 && (
                <div className="search-results">
                  <div className="search-results-label">SEARCH RESULTS · {searchHits.length}</div>
                  {searchHits.length ? searchHits.map((hit, index) => (
                    <button
                      className="search-result"
                      key={`${hit.label}-${index}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setProjectKey(hit.projectKey);
                        if (hit.itemKey) setItemKey(hit.itemKey);
                        setSection(hit.itemKey ? "interviews" : "evidence");
                        setSearchOpen(false);
                      }}
                    >
                      <Icon name="search" size={15} />
                      <span><strong>{hit.label}</strong><small>{hit.detail}</small></span>
                    </button>
                  )) : <div className="search-no-results">No matches in this local library.</div>}
                </div>
              )}
            </div>
            <span className="local-pill"><i /> LOCAL DEMO</span>
          </div>
        </header>

        <main className="page-content" onClick={() => searchOpen && setSearchOpen(false)}>
          <div className="page-heading">
            <div>
              <div className="eyebrow">{section === "interviews" ? "RESEARCH LIBRARY" : section.toUpperCase()}</div>
              <h1>{section === "overview" ? "Your research, in one place" : project?.name ?? "Research library"}</h1>
              <p>{project?.description ?? "Browse synthetic studies, notes and evidence from your workspace."}</p>
            </div>
            <div className="heading-actions">
              {project && <span className="status-pill"><i /> {project.status === "active" ? "Active project" : "Archived"}</span>}
              <Button onClick={() => setModal("edit-project")} disabled={!project}><Icon name="edit" size={15} /> Edit project</Button>
              <button
                aria-label="Archive project"
                className="icon-button bordered-icon"
                disabled={!project || project.status === "archived"}
                onClick={async () => {
                  if (!project || !window.confirm(`Archive “${project.name}”? It will remain available in the library.`)) return;
                  await runAction({ type: "project.archive", key: project.key }, "Project archived.");
                  const nextProject = activeProjects.find((entry) => entry.key !== project.key);
                  if (nextProject) chooseProject(nextProject.key);
                }}
              ><Icon name="archive" size={16} /></button>
            </div>
          </div>

          <nav className="section-tabs" aria-label="Project views">
            {sections.map((entry) => (
              <button
                className={section === entry.key ? "active" : ""}
                key={entry.key}
                onClick={() => setSection(entry.key)}
              >
                <Icon name={entry.icon} size={15} />{entry.label}
              </button>
            ))}
            <div className="section-tabs-spacer" />
            <span className="source-count"><Icon name="folder" size={14} /> {activeItems.length} sources</span>
          </nav>

          {feedback && (
            <div className={`feedback-banner ${feedback.toLowerCase().includes("could not") || feedback.toLowerCase().includes("project") && feedback.toLowerCase().includes("not") ? "feedback-error" : ""}`} role="status">
              <span>{feedback.toLowerCase().includes("could not") ? "!" : "✓"}</span>{feedback}
              <button aria-label="Dismiss message" onClick={() => setFeedback("")}><Icon name="close" size={14} /></button>
            </div>
          )}
          {loadError && <div className="inline-error" role="alert">{loadError} <button onClick={() => void reload()}>Retry</button></div>}

          {section === "interviews" && (
            <div className="research-layout">
              <aside className="source-list">
                <div className="source-list-head">
                  <div><strong>Sources</strong><span>{activeItems.length} in project</span></div>
                  <button className="icon-button small-icon" aria-label="Add research note" onClick={() => setModal("note")}><Icon name="plus" size={16} /></button>
                </div>
              <div className="source-filter"><Icon name="search" size={14} /><input aria-label="Filter sources" onChange={(event) => setSourceFilter(event.target.value)} placeholder="Filter sources" value={sourceFilter} /></div>
                <div className="source-list-body scrollbar-thin">
                  {filteredItems.map((item) => (
                    <button
                      className={`source-row ${item.key === activeItem?.key ? "active" : ""}`}
                      key={item.key}
                      onClick={() => setItemKey(item.key)}
                    >
                      <span className={`source-type ${item.kind}`}><Icon name={item.kind === "interview" ? "people" : "report"} size={15} /></span>
                      <span className="source-row-copy">
                        <strong>{item.title}</strong>
                        <small>{item.kind === "interview" ? "Interview" : "Research note"} · {relativeDate(item.occurredAt)}</small>
                      </span>
                      {data.highlights.filter((highlight) => highlight.itemKey === item.key).length > 0 && (
                        <span className="source-quote-count">{data.highlights.filter((highlight) => highlight.itemKey === item.key).length}</span>
                      )}
                    </button>
                  ))}
                  {activeItems.length === 0 && (
                    <div className="source-empty">
                      <span>Nothing here just yet</span>
                      <button onClick={() => setModal("note")}>Add your first note</button>
                    </div>
                  )}
                  {activeItems.length > 0 && filteredItems.length === 0 && <div className="source-empty"><span>No sources match that filter.</span><button onClick={() => setSourceFilter("")}>Clear filter</button></div>}
                </div>
                <button className="source-add-button" onClick={() => setModal("note")}><Icon name="plus" size={15} /> Add research note</button>
              </aside>

              <section className="transcript-panel">
                {activeItem ? (
                  <>
                    <div className="transcript-head">
                      <div className="transcript-kind"><span className={`source-type ${activeItem.kind}`}><Icon name={activeItem.kind === "interview" ? "people" : "report"} size={14} /></span>{activeItem.source}<span className="meta-divider">·</span>{relativeDate(activeItem.occurredAt)}</div>
                      <button className="icon-button small-icon" aria-label="More source actions"><Icon name="more" size={18} /></button>
                    </div>
                    <div className="transcript-title-row">
                      <h2>{activeItem.title}</h2>
                      <span className="synthetic-stamp">SYNTHETIC</span>
                    </div>
                    {selectedPassage && (
                      <div className="selection-bar">
                        <span><Icon name="quote" size={16} /> Passage selected</span>
                        <button onClick={() => void saveHighlight()}>Save highlight <Icon name="arrow" size={14} /></button>
                        <button className="selection-clear" aria-label="Clear selected passage" onClick={() => setSelectedPassage("")}><Icon name="close" size={14} /></button>
                      </div>
                    )}
                    <article
                      className="transcript-copy scrollbar-thin"
                      onMouseUp={() => {
                        const selection = window.getSelection()?.toString().trim();
                        if (selection && selection.length >= 3) setSelectedPassage(selection.slice(0, 1200));
                      }}
                    >
                      {activeItem.content.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => (
                        <p key={`${activeItem.key}-${index}`}>
                          {markTranscript(paragraph, activeItemHighlights)}
                        </p>
                      ))}
                    </article>
                    <div className="transcript-footer">
                      <span><Icon name="quote" size={15} /> {activeItemHighlights.length} highlights in this source</span>
                      <button onClick={() => setSelectedPassage(activeItem.content.split(/\n{2,}/)[0] ?? "")}>
                        <Icon name="plus" size={14} /> Capture a passage
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="panel-empty">
                    <div className="empty-icon"><Icon name="folder" size={22} /></div>
                    <h2>No sources in this project</h2>
                    <p>Add a local research note to start collecting evidence.</p>
                    <Button variant="primary" onClick={() => setModal("note")}><Icon name="plus" size={15} /> Add a note</Button>
                  </div>
                )}
              </section>

              <aside className="context-rail">
                <div className="rail-section participant-section">
                  <div className="rail-title-row"><h3>Participant</h3><button className="icon-button small-icon" aria-label="Edit participant metadata" disabled={!activeParticipant} onClick={() => setModal("participant")}><Icon name="edit" size={14} /></button></div>
                  {activeParticipant ? (
                    <>
                      <div className="participant-card">
                        <span className="participant-avatar">{initials(activeParticipant.label)}</span>
                        <div><strong>{activeParticipant.label}</strong><small>{activeParticipant.segment}</small></div>
                      </div>
                      <div className="metadata-list">
                        <div><span>Role</span><strong>{activeParticipant.role || "Not set"}</strong></div>
                        <div><span>Region</span><strong>{activeParticipant.region || "Not set"}</strong></div>
                        {Object.entries(activeParticipant.attributes ?? {}).slice(0, 2).map(([label, value]) => (
                          <div key={label}><span>{label}</span><strong>{value}</strong></div>
                        ))}
                      </div>
                      <p className="privacy-caption">Non-identifying demo metadata only</p>
                    </>
                  ) : (
                    <p className="rail-muted">No participant details for this source.</p>
                  )}
                </div>
                <div className="rail-section highlight-rail">
                  <div className="rail-title-row"><h3>Highlights <span className="count-badge">{projectHighlights.length}</span></h3><button className="icon-button small-icon" aria-label="Create tag" onClick={() => setModal("tag")}><Icon name="tag" size={15} /></button></div>
                  <p className="rail-subtitle">Useful moments from this project</p>
                  <div className="mini-highlight-list">
                    {projectHighlights.slice(0, 4).map((highlight) => {
                      const source = data.items.find((item) => item.key === highlight.itemKey);
                      return (
                        <button
                          className={`mini-highlight ${selectedHighlightKey === highlight.key ? "chosen" : ""}`}
                          key={highlight.key}
                          onClick={() => {
                            setSelectedHighlightKey(highlight.key);
                            if (source) setItemKey(source.key);
                          }}
                        >
                          <span className={`mini-highlight-bar ${highlight.color}`} />
                          <span><strong>“{highlight.text}”</strong><small>{source?.title ?? "Research source"}</small></span>
                        </button>
                      );
                    })}
                    {projectHighlights.length === 0 && <div className="rail-empty">Capture a passage to start a highlight collection.</div>}
                  </div>
                  {activeHighlight && (
                    <div className="selected-highlight-tools">
                      <div className="mini-tag-row">
                        {activeHighlight.tagKeys.map((key) => data.tags.find((tag) => tag.key === key)).filter((tag): tag is TagRecord => Boolean(tag)).map((tag) => (
                          <TagChip color={tag.color} key={tag.key}>{tag.label}</TagChip>
                        ))}
                        <button className="add-tag-chip" onClick={() => setModal("tag")}><Icon name="plus" size={12} /> Add tag</button>
                      </div>
                      <label className="rail-select-label" htmlFor="tag-select">Apply existing tag</label>
                      <select
                        id="tag-select"
                        aria-label="Apply a tag to selected highlight"
                        defaultValue=""
                        onChange={(event) => {
                          if (event.target.value) void runAction({ type: "highlight.tag", highlightKey: activeHighlight.key, tagKey: event.target.value }, "Tag applied.");
                          event.target.value = "";
                        }}
                      >
                        <option value="" disabled>Choose a project tag…</option>
                        {projectTags.map((tag) => <option key={tag.key} value={tag.key}>{tag.label}</option>)}
                      </select>
                    </div>
                  )}
                </div>
                <div className="rail-section linked-theme">
                  <div className="rail-title-row"><h3>Linked themes</h3><button className="text-action" onClick={() => setSection("themes")}>View all</button></div>
                  {activeHighlight?.themeKeys.length ? activeHighlight.themeKeys.map((key) => data.themes.find((theme) => theme.key === key)).filter((theme): theme is ThemeRecord => Boolean(theme)).map((theme) => (
                    <button className="linked-theme-row" key={theme.key} onClick={() => { setSelectedThemeKey(theme.key); setSection("themes"); }}>
                      <span className={`theme-icon theme-${theme.color}`}><Icon name="spark" size={14} /></span>
                      <span><strong>{theme.name}</strong><small>{theme.highlightKeys.length} evidence passages</small></span>
                    </button>
                  )) : (
                    <div className="link-theme-empty">
                      <span>No theme linked yet</span>
                      <button onClick={() => setModal("theme")}>Create a theme</button>
                    </div>
                  )}
                </div>
              </aside>
            </div>
          )}

          {section === "overview" && (
            <section className="overview-view">
              <div className="overview-welcome">
                <div><span className="eyebrow">A THOUGHTFUL PLACE TO START</span><h2>Make sense of what people say.</h2><p>Bring interviews, notes and observations together. This workspace is filled with synthetic study material to explore locally.</p></div>
                <div className="welcome-orbit"><div className="orbit-center"><Icon name="spark" size={25} /></div><i /><i /><i /></div>
              </div>
              <div className="stat-grid">
                <div className="stat-card"><span>Sources</span><strong>{activeItems.length}</strong><small>Interviews & notes</small></div>
                <div className="stat-card"><span>Highlights</span><strong>{projectHighlights.length}</strong><small>Saved moments</small></div>
                <div className="stat-card"><span>Themes</span><strong>{projectThemes.length}</strong><small>Emerging patterns</small></div>
                <div className="stat-card"><span>Insights</span><strong>{projectInsights.length}</strong><small>Evidence-backed ideas</small></div>
              </div>
              <div className="overview-columns">
                <div className="content-card">
                  <div className="card-header"><div><h2>Recently added</h2><p>Research from this project</p></div><button className="text-action" onClick={() => setSection("interviews")}>Browse library <Icon name="arrow" size={14} /></button></div>
                  {activeItems.slice(0, 4).map((item) => <button className="overview-source" key={item.key} onClick={() => { setItemKey(item.key); setSection("interviews"); }}><span className={`source-type ${item.kind}`}><Icon name={item.kind === "interview" ? "people" : "report"} size={15} /></span><span><strong>{item.title}</strong><small>{item.kind} · {relativeDate(item.occurredAt)}</small></span><Icon name="arrow" size={15} /></button>)}
                  {activeItems.length === 0 && <div className="card-empty">No sources yet. Add a research note to get started.</div>}
                </div>
                <div className="content-card">
                  <div className="card-header"><div><h2>Patterns taking shape</h2><p>Ideas supported by evidence</p></div><button className="text-action" onClick={() => setSection("themes")}>Open themes <Icon name="arrow" size={14} /></button></div>
                  {projectThemes.slice(0, 3).map((theme) => <button className="overview-theme" key={theme.key} onClick={() => { setSelectedThemeKey(theme.key); setSection("themes"); }}><span className={`theme-icon theme-${theme.color}`}><Icon name="spark" size={15} /></span><span><strong>{theme.name}</strong><small>{theme.highlightKeys.length} linked evidence passages</small></span></button>)}
                  {projectThemes.length === 0 && <div className="card-empty">Themes appear here when you group related highlights.</div>}
                </div>
              </div>
            </section>
          )}

          {section === "highlights" && (
            <section className="collection-view">
              <div className="collection-toolbar"><div><h2>Saved moments</h2><p>Short passages worth coming back to.</p></div><div className="highlight-toolbar-actions"><select aria-label="Filter highlights by tag" onChange={(event) => setHighlightTagFilter(event.target.value)} value={highlightTagFilter}><option value="">All tags · {projectHighlights.length}</option>{projectTags.map((tag) => <option key={tag.key} value={tag.key}>{tag.label} · {projectHighlights.filter((highlight) => highlight.tagKeys.includes(tag.key)).length}</option>)}</select><Button variant="primary" onClick={() => setSection("interviews")}><Icon name="plus" size={15} /> Capture from a source</Button></div></div>
              <div className="highlight-grid">
                {visibleHighlights.map((highlight) => {
                  const source = data.items.find((item) => item.key === highlight.itemKey);
                  const tags = highlight.tagKeys.map((key) => data.tags.find((tag) => tag.key === key)).filter((tag): tag is TagRecord => Boolean(tag));
                  return <article className={`highlight-card ${selectedHighlightKey === highlight.key ? "selected" : ""}`} key={highlight.key} onClick={() => setSelectedHighlightKey(highlight.key)}>
                    <div className={`highlight-card-mark ${highlight.color}`}><Icon name="quote" size={17} /></div>
                    <p>“{highlight.text}”</p>
                    <button className="source-reference" onClick={(event) => { event.stopPropagation(); if (source) { setItemKey(source.key); setSection("interviews"); } }}><Icon name="folder" size={14} /> {source?.title ?? "Research source"}</button>
                    <div className="mini-tag-row">{tags.map((tag) => <TagChip color={tag.color} key={tag.key}>{tag.label}</TagChip>)}</div>
                    <div className="highlight-card-footer"><span>{highlight.themeKeys.length} linked {highlight.themeKeys.length === 1 ? "theme" : "themes"}</span><button className="text-action" onClick={(event) => { event.stopPropagation(); openInsightModal(highlight.key); }}>Use in insight</button></div>
                  </article>;
                })}
                {visibleHighlights.length === 0 && <div className="collection-empty"><Icon name="quote" size={22} /><h3>{projectHighlights.length ? "No highlights with this tag" : "No highlights yet"}</h3><p>{projectHighlights.length ? "Choose another tag or clear the filter." : "Open an interview and capture a meaningful passage."}</p><Button onClick={() => projectHighlights.length ? setHighlightTagFilter("") : setSection("interviews")}>{projectHighlights.length ? "Clear tag filter" : "Browse interviews"}</Button></div>}
              </div>
            </section>
          )}

          {section === "themes" && (
            <section className="themes-view">
              <div className="collection-toolbar"><div><h2>Patterns & themes</h2><p>Bring related moments together and see what they might mean.</p></div><Button variant="primary" onClick={() => setModal("theme")}><Icon name="plus" size={15} /> New theme</Button></div>
              <div className="theme-board">
                {projectThemes.map((theme) => {
                  const evidence = theme.highlightKeys.map((key) => projectHighlights.find((highlight) => highlight.key === key)).filter((highlight): highlight is HighlightRecord => Boolean(highlight));
                  return <article className={`theme-card ${selectedThemeKey === theme.key ? "selected" : ""}`} key={theme.key}>
                    <div className={`theme-card-top theme-wash-${theme.color}`}><div className={`theme-icon theme-${theme.color}`}><Icon name="spark" size={17} /></div><span className="evidence-count">{evidence.length} passages</span></div>
                    <div className="theme-card-content">
                      <h3>{theme.name}</h3><p>{theme.description}</p>
                      <div className="theme-evidence-list">{evidence.slice(0, 2).map((highlight) => <button className="theme-evidence" key={highlight.key} onClick={() => { setSelectedHighlightKey(highlight.key); setItemKey(highlight.itemKey); setSection("interviews"); }}><span className={`mini-highlight-bar ${highlight.color}`} /><span>“{highlight.text}”</span></button>)}
                        {evidence.length === 0 && <div className="theme-no-evidence">Add a saved highlight to build this theme.</div>}
                      </div>
                      <div className="theme-card-foot"><span>{evidence.length} evidence links</span><Button variant="quiet" onClick={() => { setSelectedThemeKey(theme.key); setSection("evidence"); }}>Open board <Icon name="arrow" size={14} /></Button></div>
                    </div>
                  </article>;
                })}
                {projectThemes.length === 0 && <div className="collection-empty"><Icon name="spark" size={22} /><h3>Your themes start with a pattern</h3><p>Create a theme, then attach related highlight passages.</p><Button variant="primary" onClick={() => setModal("theme")}>Create a theme</Button></div>}
              </div>
              {activeTheme && (
                <div className="attach-highlight-card">
                  <div><span className="eyebrow">ADD EVIDENCE TO A THEME</span><h3>{activeTheme.name}</h3><p>Choose an existing highlight from this project.</p></div>
                  <select aria-label="Choose highlight to attach to theme" defaultValue="" onChange={(event) => { if (event.target.value) void runAction({ type: "theme.attach", themeKey: activeTheme.key, highlightKey: event.target.value }, "Evidence added to theme."); event.target.value = ""; }}>
                    <option value="" disabled>Select a highlight…</option>
                    {projectHighlights.filter((highlight) => !activeTheme.highlightKeys.includes(highlight.key)).map((highlight) => <option key={highlight.key} value={highlight.key}>{highlight.text.slice(0, 75)}</option>)}
                  </select>
                </div>
              )}
            </section>
          )}

          {section === "evidence" && (
            <section className="evidence-view">
              <div className="collection-toolbar"><div><h2>Evidence board</h2><p>Follow the trail from a theme to the original source.</p></div><Button variant="primary" onClick={() => openInsightModal()}><Icon name="plus" size={15} /> Draft an insight</Button></div>
              <div className="evidence-board-grid">
                <div className="evidence-theme-column">
                  <div className="board-column-head"><span className="board-column-dot violet-dot" /> THEMES <span>{projectThemes.length}</span></div>
                  {projectThemes.map((theme) => <button className={`board-theme ${activeTheme?.key === theme.key ? "active" : ""}`} key={theme.key} onClick={() => setSelectedThemeKey(theme.key)}><span className={`theme-icon theme-${theme.color}`}><Icon name="spark" size={14} /></span><span><strong>{theme.name}</strong><small>{theme.highlightKeys.length} source passages</small></span></button>)}
                  <button className="board-add" onClick={() => setModal("theme")}><Icon name="plus" size={14} /> Add a theme</button>
                </div>
                <div className="evidence-passage-column">
                  <div className="board-column-head"><span className="board-column-dot gold-dot" /> LINKED EVIDENCE <span>{activeTheme?.highlightKeys.length ?? 0}</span></div>
                  {activeTheme ? activeTheme.highlightKeys.map((key) => projectHighlights.find((highlight) => highlight.key === key)).filter((highlight): highlight is HighlightRecord => Boolean(highlight)).map((highlight) => {
                    const source = data.items.find((item) => item.key === highlight.itemKey);
                    return <article className="evidence-quote-card" key={highlight.key}><div className={`highlight-card-mark ${highlight.color}`}><Icon name="quote" size={15} /></div><p>“{highlight.text}”</p><button className="source-reference" onClick={() => { setItemKey(highlight.itemKey); setSection("interviews"); }}><Icon name="folder" size={14} /> {source?.title ?? "Research source"} <Icon name="arrow" size={13} /></button></article>;
                  }) : <div className="board-empty">Select a theme to see its linked source passages.</div>}
                  {activeTheme?.highlightKeys.length === 0 && <div className="board-empty">No evidence linked yet. Add a passage from the theme board.</div>}
                </div>
                <div className="evidence-insight-column">
                  <div className="board-column-head"><span className="board-column-dot mint-dot" /> INSIGHTS <span>{projectInsights.length}</span></div>
                  {projectInsights.map((insight) => <InsightCard data={data} insight={insight} key={insight.key} />)}
                  <button className="board-add" onClick={() => openInsightModal(activeTheme?.highlightKeys[0])}><Icon name="plus" size={14} /> Draft an insight</button>
                  {projectInsights.length === 0 && <div className="board-empty">Turn linked evidence into a concise research insight.</div>}
                </div>
              </div>
            </section>
          )}

          {section === "reports" && (
            <section className="reports-view">
              <div className="report-welcome"><div className="report-icon"><Icon name="report" size={23} /></div><span className="eyebrow">PROJECT SUMMARY</span><h2>Share what the research is telling you.</h2><p>Build a portable, local summary of this project’s sources, evidence and emerging themes.</p><Button variant="primary" onClick={exportSummary}><Icon name="download" size={15} /> Export summary</Button><small>Downloads a Markdown file to this device. Nothing is sent to a service.</small></div>
              <div className="report-preview">
                <div className="report-preview-head"><span>PREVIEW · {project?.name.toUpperCase()}</span><span className="report-preview-badge">LOCAL ONLY</span></div>
                <h3>{project?.name}</h3><p>{project?.description}</p>
                <div className="report-metrics"><span><strong>{activeItems.length}</strong> sources</span><span><strong>{projectHighlights.length}</strong> highlights</span><span><strong>{projectThemes.length}</strong> themes</span><span><strong>{projectInsights.length}</strong> insights</span></div>
                <div className="report-preview-section"><h4>Emerging themes</h4>{projectThemes.slice(0, 3).map((theme) => <div className="preview-theme" key={theme.key}><span className={`theme-icon theme-${theme.color}`}><Icon name="spark" size={13} /></span><span><strong>{theme.name}</strong><small>{theme.highlightKeys.length} linked passages</small></span></div>)}{projectThemes.length === 0 && <p className="rail-muted">No themes to include yet.</p>}</div>
                <div className="report-preview-section"><h4>Evidence-backed insights</h4>{projectInsights.slice(0, 2).map((insight) => <div className="preview-insight" key={insight.key}><strong>{insight.title}</strong><p>{insight.body || "No summary yet."}</p></div>)}{projectInsights.length === 0 && <p className="rail-muted">No insights to include yet.</p>}</div>
                <div className="synthetic-note">Synthetic sample content · Local summary only</div>
              </div>
            </section>
          )}
        </main>
      </div>

      {modal && (
        <Modal
          title={{
            project: "Create a project",
            "edit-project": "Edit project details",
            note: "Add a research note",
            tag: "Create a tag",
            theme: "Create a theme",
            insight: "Draft an insight",
            participant: "Edit participant details",
          }[modal]}
          onClose={() => setModal(null)}
        >
          {(modal === "project" || modal === "edit-project") && (
            <form className="modal-form" onSubmit={(event) => submitForm(event, async (form) => {
              const isEdit = modal === "edit-project";
              const result = await runAction({
                type: isEdit ? "project.update" : "project.create",
                ...(isEdit ? { key: project?.key ?? "" } : {}),
                name: String(form.get("name") ?? ""),
                description: String(form.get("description") ?? ""),
              }, isEdit ? "Project details updated." : "Project created.");
              if (result) {
                if (!isEdit && typeof result.key === "string") setProjectKey(result.key);
                setModal(null);
              }
            })}>
              <label>Project name<input autoFocus defaultValue={modal === "edit-project" ? project?.name ?? "" : ""} maxLength={90} name="name" placeholder="e.g. Finding the first moment of value" required /></label>
              <label>Description<textarea defaultValue={modal === "edit-project" ? project?.description ?? "" : ""} maxLength={500} name="description" placeholder="What are you hoping to understand?" rows={3} /></label>
              <div className="form-note"><span>✳</span> Keep project notes synthetic and non-identifying in this local demo.</div>
              <div className="modal-actions"><Button onClick={() => setModal(null)}>Cancel</Button><Button disabled={busy} type="submit" variant="primary">{busy ? "Saving…" : modal === "edit-project" ? "Save changes" : "Create project"}</Button></div>
            </form>
          )}
          {modal === "note" && project && (
            <form className="modal-form" onSubmit={(event) => submitForm(event, async (form) => {
              const result = await runAction({
                type: "item.create",
                projectKey: project.key,
                kind: String(form.get("kind") ?? "note"),
                title: String(form.get("title") ?? ""),
                content: String(form.get("content") ?? ""),
              }, "Research source added.");
              if (result) {
                if (typeof result.key === "string") setItemKey(result.key);
                setSection("interviews");
                setModal(null);
              }
            })}>
              <label>Source type<select name="kind"><option value="note">Research note</option><option value="interview">Interview transcript</option></select></label>
              <label>Title<input autoFocus maxLength={140} name="title" placeholder="Give this source a clear name" required /></label>
              <label>Notes or transcript<textarea maxLength={30000} minLength={1} name="content" placeholder="Add synthetic research material…" required rows={7} /></label>
              <div className="form-note"><span>✳</span> Do not add real recordings, personal data or confidential research.</div>
              <div className="modal-actions"><Button onClick={() => setModal(null)}>Cancel</Button><Button disabled={busy} type="submit" variant="primary">{busy ? "Saving…" : "Add to library"}</Button></div>
            </form>
          )}
          {modal === "tag" && project && (
            <form className="modal-form" onSubmit={(event) => submitForm(event, async (form) => {
              const result = await runAction({ type: "tag.create", projectKey: project.key, label: String(form.get("label") ?? "") }, "Tag created.");
              if (result) {
                if (activeHighlight && typeof result.key === "string") {
                  await runAction({ type: "highlight.tag", highlightKey: activeHighlight.key, tagKey: result.key }, "Tag created and applied.");
                }
                setModal(null);
              }
            })}>
              <p className="modal-intro">{activeHighlight ? "Create a label and apply it to the selected highlight." : "Tags help organize related moments across this project."}</p>
              <label>Tag name<input autoFocus maxLength={48} name="label" placeholder="e.g. moment of confusion" required /></label>
              <div className="form-note"><span>✳</span> Tags are visible only in this project’s local library.</div>
              <div className="modal-actions"><Button onClick={() => setModal(null)}>Cancel</Button><Button disabled={busy} type="submit" variant="primary">{busy ? "Saving…" : "Create tag"}</Button></div>
            </form>
          )}
          {modal === "theme" && project && (
            <form className="modal-form" onSubmit={(event) => submitForm(event, async (form) => {
              const result = await runAction({
                type: "theme.create",
                projectKey: project.key,
                name: String(form.get("name") ?? ""),
                description: String(form.get("description") ?? ""),
              }, "Theme created.");
              if (result) {
                if (activeHighlight && typeof result.key === "string") {
                  await runAction({ type: "theme.attach", themeKey: result.key, highlightKey: activeHighlight.key }, "Theme created and evidence linked.");
                }
                setModal(null);
              }
            })}>
              <p className="modal-intro">{activeHighlight ? "A theme will be created and the selected passage linked to it." : "Name a pattern you are seeing across the research."}</p>
              <label>Theme name<input autoFocus maxLength={100} name="name" placeholder="e.g. Progress needs to feel visible" required /></label>
              <label>What does this pattern mean?<textarea maxLength={500} name="description" placeholder="Add a short working description…" rows={3} /></label>
              <div className="modal-actions"><Button onClick={() => setModal(null)}>Cancel</Button><Button disabled={busy} type="submit" variant="primary">{busy ? "Saving…" : "Create theme"}</Button></div>
            </form>
          )}
          {modal === "insight" && project && (
            <form className="modal-form insight-form" onSubmit={(event) => submitForm(event, async (form) => {
              const sources = form.getAll("sourceKeys").map(String);
              const result = await runAction({
                type: "insight.create",
                projectKey: project.key,
                title: String(form.get("title") ?? ""),
                body: String(form.get("body") ?? ""),
                sourceKeys: sources,
              }, "Insight saved with linked evidence.");
              if (result) setModal(null);
            })}>
              <label>Insight statement<input autoFocus maxLength={120} name="title" placeholder="What is the research suggesting?" required /></label>
              <label>Supporting detail<textarea maxLength={2000} name="body" placeholder="Add the nuance behind this idea…" rows={3} /></label>
              <fieldset className="source-picker"><legend>Link highlight evidence <span>(optional)</span></legend>
                {projectHighlights.length ? projectHighlights.map((highlight) => <label className="source-picker-row" key={highlight.key}><input checked={selectedSources.includes(highlight.key)} name="sourceKeys" onChange={(event) => setSelectedSources((current) => event.target.checked ? [...current, highlight.key] : current.filter((key) => key !== highlight.key))} type="checkbox" value={highlight.key} /><span>“{highlight.text}”</span></label>) : <p className="rail-muted">Capture a highlight before linking evidence.</p>}
              </fieldset>
              <div className="modal-actions"><Button onClick={() => setModal(null)}>Cancel</Button><Button disabled={busy} type="submit" variant="primary">{busy ? "Saving…" : "Save insight"}</Button></div>
            </form>
          )}
          {modal === "participant" && activeParticipant && (
            <form className="modal-form" onSubmit={(event) => submitForm(event, async (form) => {
              const result = await runAction({
                type: "participant.update",
                key: activeParticipant.key,
                segment: String(form.get("segment") ?? ""),
                role: String(form.get("role") ?? ""),
                region: String(form.get("region") ?? ""),
              }, "Participant metadata updated.");
              if (result) setModal(null);
            })}>
              <div className="form-note"><span>✳</span> Use non-identifying metadata only. Do not enter names, contact details or sensitive attributes.</div>
              <label>Participant label<input disabled value={activeParticipant.label} /></label>
              <label>Segment<input maxLength={80} name="segment" defaultValue={activeParticipant.segment} placeholder="e.g. New customer" /></label>
              <label>Role<input maxLength={100} name="role" defaultValue={activeParticipant.role} placeholder="Broad role only" /></label>
              <label>Region<input maxLength={80} name="region" defaultValue={activeParticipant.region} placeholder="Broad region only" /></label>
              <div className="modal-actions"><Button onClick={() => setModal(null)}>Cancel</Button><Button disabled={busy} type="submit" variant="primary">{busy ? "Saving…" : "Save metadata"}</Button></div>
            </form>
          )}
        </Modal>
      )}
      {busy && <div className="save-indicator"><span className="save-spinner" /> Saving locally</div>}
    </div>
  );
}

function InsightCard({ data, insight }: { data: WorkspaceData; insight: InsightRecord }) {
  const sources = insight.sourceKeys
    .map((key) => data.highlights.find((highlight) => highlight.key === key))
    .filter((highlight): highlight is HighlightRecord => Boolean(highlight));
  return (
    <article className="insight-card">
      <div className="insight-card-kicker"><span className={`insight-status ${insight.status}`} />{insight.status === "ready" ? "READY TO SHARE" : "WORKING INSIGHT"}</div>
      <h3>{insight.title}</h3>
      {insight.body && <p>{insight.body}</p>}
      <div className="insight-source-list">
        {sources.slice(0, 2).map((highlight) => <div className="insight-source" key={highlight.key}><Icon name="quote" size={13} /><span>“{highlight.text}”</span></div>)}
        {sources.length === 0 && <span className="no-linked-evidence">No linked passages yet</span>}
      </div>
      <div className="insight-card-foot"><span>{sources.length} linked sources</span><span className="insight-mini-badge">LOCAL</span></div>
    </article>
  );
}
