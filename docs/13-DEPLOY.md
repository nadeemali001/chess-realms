# Deploying the web build to Vercel (ADR-032)

The web app is a static export (`output: 'export'`), so Vercel serves it as plain files: no server, no database.
Config: `apps/web/vercel.json`. It installs only the web app and its packages (it skips Electron) and builds with
`pnpm run build`. That build also copies Stockfish into `/engine`.

## One-time project setup
1. Push the repo to GitHub (Vercel deploys from a Git repo; the default branch here is `master`).
2. On vercel.com, choose **Add New → Project** and import the repo.
3. Set **Root Directory** to `apps/web`. Framework Next.js is detected; leave the build and output settings at their defaults
   (`vercel.json` sets them).
4. Under **Environment Variables**, add `ENABLE_EXPERIMENTAL_COREPACK` = `1`. Vercel then uses the repo's pinned pnpm
   (`packageManager: pnpm@12.3.4`).
5. Under **Settings → General → Node.js Version**, choose the newest offered (22 or later).
6. Deploy. Every push to `master` redeploys; pushes to other branches get preview URLs.

Alternative without GitHub: `npm i -g vercel`, then `vercel` from the repo root, and answer the prompts. Set the root
directory to `apps/web`.

## Notes
- Stockfish (GPL-3.0) is shipped unmodified with its licence (`/engine/COPYING.txt`) (ADR-021).
- Saves live in each player's browser (localStorage).
- Add `?stats` to the URL to show the performance meter.
- Before a public launch, confirm the AI model tool's commercial-use terms (assets/LICENSES.md).

## Current deployment (2026-11-27)
- Production: https://chess-realms-flame.vercel.app (Vercel project `chess-realms`, account nadeemali001).
- GitHub: https://github.com/nadeemali001/chess-realms (private), branch `master`.
- The project was created by API with root `apps/web`, Node 26.x, and Corepack on; this folder is linked (`.vercel/`, git-ignored).
- Redeploy from the repo root: `npx vercel@latest deploy --prod`. `.vercelignore` keeps raw models, desktop builds and caches
  out of the upload (Vercel limits each file to 100 MB).
- Git auto-deploy on push came back as disabled in the project's settings (`createDeployments: disabled`). Use the CLI, or
  turn it on in Project → Settings → Git.
