# TaskFlow demo

**Live:** https://taskflowsc.vercel.app

An independently deployed demonstration of [TaskFlow](https://github.com/Abnemili/ft_transcendence), the team's 42 ft_transcendence project. The original frontend is preserved: landing page, account screens, signed-in pages, navigation, mascot, fonts, layout and styles. The earlier custom showcase landing and floating demo toolbar have been removed.

The original repository is read-only. This repository contains a copied frontend plus a browser-local replacement for its server connection. No original Docker services, database, secrets or environment settings are used.

## Try it

- `/`: the original landing page.
- `/signup` and `/login`: the original account forms and validation. These are simulations: use sample details, not real passwords. Nothing is sent to the original server, and passwords are never stored.
- `/#/team`: open the seeded workspace directly without creating an account.
- `/#/projects`, `/#/analytics`, `/#/goals`, `/#/chat`: original product screens backed by local sample data.
- `/#/assistant`: the original assistant UI with scripted example replies and sources.

Edits persist only in this browser. There is no live multi-user synchronization, real OAuth exchange, real API-token authorization, invitation delivery, AI inference, or infrastructure monitoring. The status response is a local demo fixture; it does not report the original application's health. The original legal and explanatory pages describe the full application, rather than a production backend running on Vercel.

Clear this site's browser storage to reset sample content. For technical inspection, `window.__taskflowDemo.reset()` also restores fixtures; reload afterward. No extra controls or banners are added to the original interface.

## Development

Node.js 24 is the deployment target.

```sh
npm ci
npm run dev
npm run check
npm run preview
```

The functional tests cover local editing, persistence, analytics filters, CSV escaping, chat acknowledgements and assistant examples. Use a production preview to verify the original landing and authentication entries as well as the app screens.

## What is adapted

- `src/main.jsx`: installs the local API adapter before the original bootstrap.
- `src/demo/runtime.js`: handles browser-local requests and simulated chat.
- `src/demo/data.js`: fictional sample data, report calculation and scripted answers.
- `src/app/session.js`: preserves local avatar data URLs when the original app applies cache busting.
- `vite.config.js` and `vercel.json`: standalone build, asset paths and SPA routing.

All visual components and source styles are copied unchanged from the original source commit recorded in `source-provenance.json`. The five user-supplied gallery screenshots remain available under `public/gallery/`; they do not replace any original page.

## Deploy

Vercel project: `abdelmoula/taskflowsc`. Vite build: `npm run build`; output: `dist`. No backend credentials or runtime environment variables are needed.

```sh
npx vercel --prod
```

The site is deployed through the CLI. Automatic deployment on future pushes requires granting the Vercel GitHub app access and connecting `Abnemili/TaskflowSC` in Vercel's Git settings.

## Credits

Abdelmoula (abnemili): product, DevOps and visual design. Mohamed (moel-mes): accounts, workspaces and public API. Amine (mel-ouaj): realtime, analytics and local RAG. Youssef (yomoumen): frontend and security. Font license files are retained alongside the copied assets.
