/**
 * Vercel Serverless Function (`/api/report`) — Tape Telemetry & Issue Relay.
 *
 * Alternative to Cloudflare Worker (`worker.js`): deploy this folder to Vercel and set
 * `GITHUB_PAT` (Issues Read/Write on `destro006/teyp-guncelleme`) in Vercel Environment Variables.
 */

const ALLOWED_KINDS = new Set(["user-report", "eq-diagnostic", "auto-telemetry"]);

function clean(val, max, def = "") {
  if (typeof val !== "string") return def;
  const t = val.trim();
  return t.length > max ? t.slice(0, max) : (t || def);
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Tape-Client");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method Not Allowed" });
  }

  const token = process.env.GITHUB_PAT;
  const repo = process.env.GITHUB_REPO || "destro006/teyp-guncelleme";
  if (!token) {
    return res.status(500).json({ ok: false, error: "GITHUB_PAT environment variable is missing" });
  }

  const payload = typeof req.body === "object" && req.body !== null ? req.body : {};
  const kind = ALLOWED_KINDS.has(payload.kind) ? payload.kind : "user-report";
  const formFactor = clean(payload.formFactor, 48, "UNKNOWN_DEVICE");
  const eqCode = clean(payload.eqErrorCode, 48, "EQ_OK");
  const summary = clean(payload.summary, 140, "Tape Device Telemetry Report");
  const title = clean(payload.title, 220, `[${kind}][${formFactor}][${eqCode}] ${summary}`);
  const body = clean(
    payload.body,
    60000,
    `\`\`\`json\n${clean(payload.diagnosticsJson, 14000, "{}")}\n\`\`\``
  );
  const labels = Array.isArray(payload.labels)
    ? payload.labels.filter((x) => typeof x === "string" && x.length <= 50).slice(0, 6)
    : [kind, "tape-telemetry"];

  const ghResp = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json; charset=utf-8",
      "User-Agent": "Tape-Telemetry-Vercel-Relay",
    },
    body: JSON.stringify({ title, body, labels }),
  });

  if (!ghResp.ok) {
    return res.status(502).json({ ok: false, error: `GitHub upstream HTTP ${ghResp.status}` });
  }

  const created = await ghResp.json();
  return res.status(201).json({
    ok: true,
    issueNumber: created.number,
    issueUrl: created.html_url,
  });
};
