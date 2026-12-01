# TaskFlow Showcase

**Live showcase:** https://taskflowsc.vercel.app

A standalone, interactive showcase of [TaskFlow](https://github.com/Abnemili/ft_transcendence), the team's 42 ft_transcendence project.

This repository is independent from the original application. It reuses the product's React screens, palette, fonts, illustrations and UI components, then adds a portfolio-style landing page, the supplied product gallery, and a browser-local demo adapter. No original project files, Docker services or database data are modified by this showcase.

## Explore

- Project story, engineering overview and team credits.
- Five actual screenshots, with a keyboard-accessible fullscreen gallery.
- Seeded workspace with projects, editable tasks, board/list views and calendar.
- Personal goals, members, roles, profile, notifications and token examples.
- Analytics calculated from the same local tasks, with date/project filters and CSV export.
- Local chat simulation and scripted assistant examples with source details.
- Guided tour and a reset button that restores sample content.

## Demo boundaries

All changes remain in the visitor's browser storage. The demo does not connect to the original backend. Chat is not shared between visitors. Authentication, invitations, API credentials, authorization and AI responses are simulated. Illustrative tokens cannot authorize requests to a real service. Infrastructure descriptions refer to the original project's implementation; no production monitoring or database is exposed here. The privacy and about pages describe this deployment specifically.

Avoid entering sensitive information in a public demo. Reset demo restores the fixtures; clearing site storage removes local edits. Storage-disabled sessions still work in memory, but changes cannot persist after reload.

## Run and verify

Node.js 24 is the deployment target.

```sh
npm ci
npm run dev
npm run check
npm run preview
```

`npm run check` runs 11 functional tests for the demo adapter and a Vite production build. Browser QA covers 26 routes at desktop and phone widths, plus gallery, editing/persistence, filters/export and tour/reset flows.

## Deploy to Vercel

Import `Abnemili/TaskflowSC` into Vercel using the Vite preset. The root is this repository, build command is `npm run build`, and output is `dist`. `vercel.json` supplies routing and response headers. No environment variables or backend secrets are required.

The current deployment was published through the CLI. Automatic deployments on GitHub pushes still require connecting this repository in Vercel’s Git settings and granting the Vercel GitHub app access.

For an authenticated CLI deployment:

```sh
npx vercel --prod
```

## Structure

- `src/demo/Showcase.jsx`: showcase narrative, gallery and engineering panels.
- `src/demo/data.js`: sample content and analytics aggregation.
- `src/demo/runtime.js`: local API adapter and simulated chat protocol.
- `src/demo/DemoBar.jsx`: guided tour and reset controls.
- `src/screens`, `src/shell`, `src/app`: reused TaskFlow product UI.
- `public/gallery`: optimized copies of the five user-supplied screenshots.
- `public/preview`: original design system styles plus `showcase.css`.
- `tests/demo.test.js`: demo-specific functional tests.
- `source-provenance.json`: original source commit used for this snapshot.

## Team and assets

Abdelmoula (abnemili): product, DevOps and visual design. Mohamed (moel-mes): accounts, workspaces and public API. Amine (mel-ouaj): realtime, analytics and local RAG. Youssef (yomoumen): frontend and security.

The TaskFlow mascot Brainy, frontend and screenshot gallery are reused from the team's project and supplied assets. Font license files are retained alongside the fonts.
