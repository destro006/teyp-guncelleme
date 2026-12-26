/**
 * Cloudflare Worker — Tape Telemetry & Issue Relay (`destro006/teyp-guncelleme`).
 *
 * Safely forwards validated `[user-report]`, `[eq-diagnostic]`, and `[auto-telemetry]`
 * payloads from user Android devices (Car Head Units, Android TVs, Boxes, Tablets, Phones)
 * into GitHub Issues WITHOUT embedding any GitHub token inside the distributed APK.
 *
 * Required Worker Secret (configure via `wrangler secret put GITHUB_PAT`):
 *   - GITHUB_PAT: Fine-grained GitHub token with `Issues: Read & Write` on `destro006/teyp-guncelleme`.
 * Optional Environment Variable:
 *   - GITHUB_REPO: Defaults to `destro006/teyp-guncelleme`.
 */

const ALLOWED_KINDS = new Set(["user-report", "eq-diagnostic", "auto-telemetry"]);
const MAX_PAYLOAD_BYTES = 180_000;

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Tape-Client",
    "Content-Type": "application/json; charset=utf-8",
  };
}

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: corsHeaders(),
  });
}

function sanitizeText(input, maxLen, fallback = "") {
  if (typeof input !== "string") return fallback;
  const trimmed = input.trim();
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : (trimmed || fallback);
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    if (request.method !== "POST") {
      return jsonResponse(405, { ok: false, error: "Method Not Allowed" });
    }

    const url = new URL(request.url);
    if (url.pathname.endsWith("/ephemeral-token")) {
      return handleEphemeralGeminiToken(request, env);
    }

    const token = env.GITHUB_PAT;
    const repo = env.GITHUB_REPO || "destro006/teyp-guncelleme";
    if (!token) {
      return jsonResponse(500, { ok: false, error: "Relay GITHUB_PAT secret is not configured" });
    }

    const rawText = await request.text();
    if (!rawText || rawText.length > MAX_PAYLOAD_BYTES) {
      return jsonResponse(413, { ok: false, error: "Payload missing or exceeds size limit" });
    }

    let payload;
    try {
      payload = JSON.parse(rawText);
    } catch {
      return jsonResponse(400, { ok: false, error: "Invalid JSON payload" });
    }

    const kind = ALLOWED_KINDS.has(payload.kind) ? payload.kind : "user-report";
    const formFactor = sanitizeText(payload.formFactor, 48, "UNKNOWN_DEVICE");
    const eqCode = sanitizeText(payload.eqErrorCode, 48, "EQ_OK");
    const summary = sanitizeText(payload.summary, 140, "Tape Device Telemetry Report");
    const fingerprint = sanitizeText(payload.fingerprint, 64, "");

    const title = sanitizeText(
      payload.title,
      220,
      `[${kind}][${formFactor}][${eqCode}] ${summary}`
    );
    const body = sanitizeText(
      payload.body,
      60_000,
      `Fingerprint: \`${fingerprint}\`\n\n\`\`\`json\n${sanitizeText(payload.diagnosticsJson, 14_000, "{}")}\n\`\`\``
    );

    const labels = Array.isArray(payload.labels)
      ? payload.labels
          .filter((x) => typeof x === "string" && x.length <= 50)
          .slice(0, 6)
      : [kind, "tape-telemetry"];

    // Optional duplicate check for identical open automated fingerprint
    if (fingerprint && kind !== "user-report") {
      const searchUrl =
        `https://api.github.com/search/issues?q=` +
        encodeURIComponent(`repo:${repo} is:issue is:open "${fingerprint}" in:body`);
      const dupResp = await fetch(searchUrl, {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "User-Agent": "Tape-Telemetry-Cloudflare-Relay",
        },
      });
      if (dupResp.ok) {
        const dupData = await dupResp.json();
        if (dupData && Array.isArray(dupData.items) && dupData.items.length > 0) {
          return jsonResponse(200, {
            ok: true,
            deduplicated: true,
            issueNumber: dupData.items[0].number,
          });
        }
      }
    }

    const ghResp = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=utf-8",
        "User-Agent": "Tape-Telemetry-Cloudflare-Relay",
      },
      body: JSON.stringify({ title, body, labels }),
    });

    if (!ghResp.ok) {
      return jsonResponse(502, {
        ok: false,
        error: `GitHub upstream returned HTTP ${ghResp.status}`,
      });
    }

    const created = await ghResp.json();
    return jsonResponse(201, {
      ok: true,
      issueNumber: created.number,
      issueUrl: created.html_url,
    });
  },
};

/**
 * Mints a short-lived single-use Gemini Multimodal Live ephemeral token (`auth_tokens/...`)
 * for public Tablet, Android TV Box, and Head-Unit deployments so `GEMINI_API_KEY` never leaves the worker.
 */
async function handleEphemeralGeminiToken(request, env) {
  const geminiKey = env.GEMINI_API_KEY;
  if (!geminiKey) {
    return jsonResponse(500, { ok: false, error: "Worker GEMINI_API_KEY secret is not configured" });
  }
  const expireDate = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  const mintResp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/auth_tokens?key=${encodeURIComponent(geminiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        uses: 1,
        expireTime: expireDate,
        bidiGenerateContentSetup: {
          model: "models/gemini-live-1",
          generationConfig: {
            responseModalities: ["AUDIO"],
          },
        },
      }),
    }
  );
  if (!mintResp.ok) {
    return jsonResponse(502, {
      ok: false,
      error: `Gemini auth_tokens upstream returned HTTP ${mintResp.status}`,
    });
  }
  const data = await mintResp.json();
  return jsonResponse(200, {
    ok: true,
    token: data.name || data.token || "",
    expireTime: expireDate,
  });
}
