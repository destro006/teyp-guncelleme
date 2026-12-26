# Tape Serverless GitHub Telemetry Relay

Forwards `[user-report]`, `[eq-diagnostic]`, and `[auto-telemetry]` packets from any Tape device (Car Head Unit, Android TV, Box, Tablet, Phone) into `destro006/teyp-guncelleme` GitHub Issues **without exposing any GitHub PAT inside the APK**.

## Option A — Cloudflare Worker
```bash
cd tools/telemetry-relay
npx wrangler secret put GITHUB_PAT
npx wrangler deploy
```
Enter the deployed URL (e.g. `https://tape-telemetry-relay.<subdomain>.workers.dev`) in **Tape -> Sorun Bildir -> Serverless GitHub Relay**.

## Option B — Vercel Serverless Function
```bash
cd tools/telemetry-relay
vercel env add GITHUB_PAT production
vercel --prod
```
Enter `https://<your-vercel-project>.vercel.app/api/report` in **Tape -> Sorun Bildir -> Serverless GitHub Relay**.
