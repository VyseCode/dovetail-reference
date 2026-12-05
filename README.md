# Dovetail Reference

A Dovetail-inspired, local-first user research workspace for organizing synthetic interviews, notes, highlights, tags, themes, and evidence-backed insights.

## Stack

Next.js 16.4.6, React 19.3.0, TypeScript, Tailwind CSS 4.3.0, Mongoose 9.13.0, and Zod 4.6.0.

## What is included

- Research projects with edit and archive actions.
- A searchable library of synthetic interview transcripts and research notes.
- Selectable transcript passages, saved highlights, project tags, and tag filtering.
- Theme boards that group highlights with their source references.
- Insight drafts linked to selected evidence passages.
- Editable, non-identifying participant labels and metadata.
- A project report preview and a Markdown summary export generated in the browser.
- Loading, empty, validation, and database-error states.

The sample studies are fictional and created for this demo. All records and exports are local to this app.

## Run locally

Requirements: Node.js 22+, npm, and MongoDB running on the same machine.

```bash
npm install
cp .env.example .env.local
npm run seed
npm run dev
```

Open [http://127.0.0.1:4039](http://127.0.0.1:4039). The default MongoDB database is `dovetail_ref` at `mongodb://127.0.0.1:27017/dovetail_ref`. Set `MONGODB_URI` in `.env.local` to use another local MongoDB URI.

`npm run seed` uses stable keys and `$setOnInsert` upserts. Running it repeatedly does not clear collections or overwrite records that already exist.

## Development checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run smoke
```

`npm run smoke` assumes the production server is already running on port `4039` and Google Chrome is installed (or set `CHROME_BIN`). It creates a uniquely named temporary project, exercises the main workflows in a browser, then removes only that temporary project and its related records.

## Data model

Mongoose models are separated by resource: `Project`, `ResearchItem`, `Participant`, `Highlight`, `Tag`, `Theme`, and `Insight`. The API validates write actions with Zod before calling the service layer. Research references use stable string keys, and actions enforce project-scoped links between sources, highlights, tags, themes, and insights.

## Privacy and scope

- This is a local reference app, not an authenticated or production research repository.
- The server binds to `127.0.0.1:4039`; keep it on loopback.
- Do not upload real recordings or enter personal data, sensitive participant details, or confidential research. Participant fields are intended for broad, non-identifying metadata only.
- Do not expose the unauthenticated API to a network or deploy it with real research data.
- There are no external integrations, recording uploads, cloud services, third-party analytics, or AI analysis.
- The report export is created locally in the browser and saved as a Markdown file on this device.
