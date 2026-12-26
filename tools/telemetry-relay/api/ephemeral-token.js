/**
 * Vercel Serverless Function (`/api/ephemeral-token`) — Tape Gemini Live Ephemeral Token Minter.
 *
 * Mints short-lived single-use Gemini Live `auth_tokens/...` session tokens using server-side
 * `process.env.GEMINI_API_KEY` so public Tablets, Android TV Boxes, and Head Units never store raw API keys.
 */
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

  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) {
    return res.status(500).json({ ok: false, error: "GEMINI_API_KEY environment variable is missing" });
  }

  const expireTime = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  const upstream = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/auth_tokens?key=${encodeURIComponent(geminiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        uses: 1,
        expireTime,
        bidiGenerateContentSetup: {
          model: "models/gemini-live-1",
          generationConfig: {
            responseModalities: ["AUDIO"],
          },
        },
      }),
    }
  );

  if (!upstream.ok) {
    return res.status(502).json({ ok: false, error: `Gemini auth_tokens HTTP ${upstream.status}` });
  }

  const data = await upstream.json();
  return res.status(200).json({
    ok: true,
    token: data.name || data.token || "",
    expireTime,
  });
};
