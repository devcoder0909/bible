# QuietLamp Worker (`bible` on Cloudflare Workers Free Tier)

TypeScript Cloudflare Worker serving language-specific bedtime episode catalogs and HTTP Range-capable audio streams.

## Storage: Workers Static Assets (Default, No Credit Card Required)

Cloudflare R2 requires a payment method on file even on the free tier (`code: 10042`). To stay 100% free with **no credit card required**, this Worker bundles `worker/seed/` via **Workers Static Assets** (`assets.binding = "ASSETS"`, `run_worker_first = true`):

- Up to **25 MiB per file** and **20,000 files** on the free plan.
- No manual R2 upload commands needed — files in `worker/seed/` deploy automatically with `wrangler deploy` or GitHub auto-deploy.
- `storage.ts` still supports optional `AUDIO_BUCKET` (R2) automatically if you ever add an R2 binding later.

## Endpoints

- `GET /health` — Returns `{ status: "ok", storage: "assets" | "r2", supportedLangs: [...] }`
- `GET /v1/episodes?lang=ta|ml` — Serves `seed/episodes/{lang}.json`
- `GET /v1/audio/{lang}/{file}` (and `HEAD`) — Streams `seed/audio/{lang}/{file}` with `Accept-Ranges: bytes`, `206 Partial Content`, `416 Range Not Satisfiable`, and `ETag`/`304`

## Local Development & Deploy

```powershell
Set-Location worker

# 1. Regenerate placeholder WAVs if needed
node scripts/generate-sample-audio.mjs

# 2. Generate Wrangler types, typecheck, and run Workers runtime tests
npm run cf-typegen
npm run typecheck
npm test

# 3. Run locally at http://127.0.0.1:8787
npm run dev

# 4. Deploy directly to Cloudflare Worker `bible` (free tier, no credit card)
npx wrangler deploy
```
