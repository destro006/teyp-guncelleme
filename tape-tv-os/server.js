'use strict';
/**
 * Tape TV OS — Railway Pro Standalone Server + Real-Time WebSocket State Broker
 * - Serves ultra-compact gzipped/brotli Philips TPM196E Web TV App at `/` and `/tv`
 * - Persists user profiles, custom portals, docks, and paired room states in `/data/tape-tv`
 * - Provides `/ws/tv` + `/api/state` + `/api/control` + `/pair/:pin` for bidirectional Android Tape sync
 * - Provides SSRF-guarded `/api/stream` CORS audio proxy so WebAudio 5-Band EQ works on live radio streams
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const zlib = require('zlib');
const { URL } = require('url');
const { WebSocketServer } = require('ws');
const { generateQrSvg } = require('./src/qr-svg');

const PORT = Number(process.env.PORT) || 8080;
const DIST_DIR = path.join(__dirname, 'dist');

function resolveStorageDir() {
  if (process.env.TAPE_TV_DATA_DIR) {
    try {
      fs.mkdirSync(process.env.TAPE_TV_DATA_DIR, { recursive: true });
      return process.env.TAPE_TV_DATA_DIR;
    } catch (err) {
      // Fallback gracefully if local dev lacks /data permission
    }
  }
  if (fs.existsSync('/data')) {
    try {
      const p = '/data/tape-tv';
      fs.mkdirSync(p, { recursive: true });
      return p;
    } catch (err) {}
  }
  const localDir = path.join(__dirname, 'data');
  fs.mkdirSync(localDir, { recursive: true });
  return localDir;
}

const DATA_DIR = resolveStorageDir();
const PROFILES_FILE = path.join(DATA_DIR, 'profile.json');
const STATES_FILE = path.join(DATA_DIR, 'state.json');

function readJsonSafe(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    return fallback;
  }
}

function writeJsonAtomic(filePath, data) {
  try {
    const tmp = filePath + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  } catch (err) {}
}

const profilesByPin = readJsonSafe(PROFILES_FILE, {});
const statesByPin = readJsonSafe(STATES_FILE, {});
let persistTimer = null;

function schedulePersist() {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    writeJsonAtomic(PROFILES_FILE, profilesByPin);
    writeJsonAtomic(STATES_FILE, statesByPin);
  }, 450);
}

function sanitizePin(raw) {
  const s = String(raw || '').trim().replace(/[^0-9]/g, '');
  return s.length >= 4 && s.length <= 8 ? s : '0000';
}

// --- IN-MEMORY PRE-COMPRESSED STATIC ASSET CACHE ---
const assetCache = new Map();

function loadDistAssets() {
  assetCache.clear();
  if (!fs.existsSync(DIST_DIR)) return;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else {
        const rel = '/' + path.relative(DIST_DIR, full).replace(/\\/g, '/');
        const raw = fs.readFileSync(full);
        const ext = path.extname(entry.name).toLowerCase();
        const mime = ext === '.html' ? 'text/html; charset=utf-8'
          : ext === '.js' ? 'application/javascript; charset=utf-8'
          : ext === '.css' ? 'text/css; charset=utf-8'
          : ext === '.svg' ? 'image/svg+xml'
          : ext === '.json' ? 'application/json; charset=utf-8'
          : 'application/octet-stream';
        assetCache.set(rel, {
          raw,
          gzip: zlib.gzipSync(raw, { level: 9 }),
          br: zlib.brotliCompressSync(raw, {
            params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 }
          }),
          mime,
          immutable: rel.startsWith('/assets/')
        });
      }
    }
  };
  walk(DIST_DIR);
}
loadDistAssets();

function sendCompressedAsset(req, res, assetKey) {
  const entry = assetCache.get(assetKey);
  if (!entry) return false;
  const ae = String(req.headers['accept-encoding'] || '');
  const headers = {
    'Content-Type': entry.mime,
    'Vary': 'Accept-Encoding',
    'X-Content-Type-Options': 'nosniff',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': entry.immutable
      ? 'public, max-age=31536000, immutable'
      : 'no-cache, no-store, must-revalidate'
  };
  if (ae.includes('br')) {
    headers['Content-Encoding'] = 'br';
    headers['Content-Length'] = entry.br.length;
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    return res.end(entry.br);
  }
  if (ae.includes('gzip')) {
    headers['Content-Encoding'] = 'gzip';
    headers['Content-Length'] = entry.gzip.length;
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    return res.end(entry.gzip);
  }
  headers['Content-Length'] = entry.raw.length;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') return res.end();
  return res.end(entry.raw);
}

function sendJson(res, status, obj) {
  const body = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 131072) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > maxBytes) {
        req.destroy();
        reject(new Error('Payload too large'));
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

// --- SSRF-SAFE AUDIO STREAM CORS PROXY (Enables real 5-Band WebAudio EQ on Philips Saphi TV) ---
function isSafePublicStreamUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const h = u.hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return false;
    if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(h)) return false;
    if (h === '[::1]' || h.startsWith('[')) return false;
    return true;
  } catch (err) {
    return false;
  }
}

function proxyAudioStream(req, res, targetUrl, redirectsLeft = 3) {
  if (!isSafePublicStreamUrl(targetUrl) || redirectsLeft < 0) {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    return res.end('Invalid stream URL');
  }
  const u = new URL(targetUrl);
  const client = u.protocol === 'https:' ? https : http;
  const upstreamReq = client.get(
    u,
    {
      headers: {
        'User-Agent': 'Tape-TV-OS/12.3 (Philips-Saphi-Audio-Bridge)',
        'Icy-MetaData': '0',
        'Accept': '*/*'
      },
      timeout: 12000
    },
    (upRes) => {
      if ([301, 302, 303, 307, 308].includes(upRes.statusCode) && upRes.headers.location) {
        upRes.resume();
        const nextUrl = new URL(upRes.headers.location, u).toString();
        return proxyAudioStream(req, res, nextUrl, redirectsLeft - 1);
      }
      res.writeHead(upRes.statusCode || 200, {
        'Content-Type': upRes.headers['content-type'] || 'audio/mpeg',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-cache, no-store',
        'Connection': 'keep-alive'
      });
      upRes.pipe(res);
      req.on('close', () => {
        try { upRes.destroy(); } catch (err) {}
      });
    }
  );
  upstreamReq.on('error', () => {
    if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end();
  });
}

// --- MOBILE / PHONE QUICK PAIR REMOTE HTML ---
function renderMobileRemoteHtml(pin) {
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><title>Tape TV Kumanda (${pin})</title>
<style>body{margin:0;padding:20px;background:#070B16;color:#F8FAFC;font-family:system-ui,sans-serif}h1{font-size:20px;margin:0 0 6px}p{color:#94A3B8;font-size:13px;margin:0 0 16px}.card{background:#11192E;border:1px solid rgba(56,189,248,.35);border-radius:18px;padding:16px;margin-bottom:14px}.row{display:flex;gap:10px;margin-top:10px}button{flex:1;height:52px;border-radius:13px;border:1px solid rgba(148,163,184,.3);background:#1E2945;color:#fff;font-size:15px;font-weight:700;cursor:pointer}button.pri{background:#0284C7;border-color:#7DD3FC}input{width:100%;box-sizing:border-box;height:46px;border-radius:12px;border:1px solid #334155;background:#060912;color:#fff;padding:0 12px;font-size:15px;margin-top:8px}</style></head>
<body><h1>📺 Tape TV Kumandası · Kod ${pin}</h1><p id="st">Philips Web TV ile canlı senkron hazır</p>
<div class="card"><b>Medya &amp; Sıralı Kuyruk</b><div class="row"><button onclick="cmd('prev')">|◀ Önceki</button><button class="pri" onclick="cmd('play_pause')">▶ / ⏸</button><button onclick="cmd('next')">▶| Sonraki</button></div>
<div class="row"><button onclick="cmd('vol_down')">🔉 Ses −</button><button onclick="cmd('vol_up')">🔊 Ses +</button></div></div>
<div class="card"><b>5-Bant DSP Ekolayzır</b><div class="row"><button onclick="eq('studio')">Stüdyo</button><button onclick="eq('bass')">Bas</button><button onclick="eq('vocal')">Vokal</button><button onclick="eq('cinema')">Sinema</button></div></div>
<div class="card"><b>TV'ye YouTube veya Web Adresi Gönder</b><input id="u" placeholder="YouTube linki veya https://..."><div class="row"><button class="pri" onclick="beam()">TV'de Aç / Oynat</button></div></div>
<script>
var pin=${JSON.stringify(pin)};
function send(body){fetch('/api/control',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(){document.getElementById('st').textContent='Komut gönderildi ✓';});}
function cmd(c){send({pin:pin,target:'tv',command:c});}
function eq(p){send({pin:pin,target:'tv',command:'eq_preset',extra:{preset:p}});}
function beam(){var v=document.getElementById('u').value.trim();if(v)send({pin:pin,target:'tv',command:'open_url',extra:{url:v}});}
</script></body></html>`;
}

// --- WEBSOCKET ROOMS BROKER (`pin` -> Set of clients) ---
const rooms = new Map();

function getRoom(pin) {
  let r = rooms.get(pin);
  if (!r) {
    r = new Set();
    rooms.set(pin, r);
  }
  return r;
}

function broadcastToRoom(pin, senderWs, payloadObj, targetRole) {
  const r = rooms.get(pin);
  if (!r) return 0;
  const raw = JSON.stringify(payloadObj);
  let sent = 0;
  for (const client of r) {
    if (client !== senderWs && client.readyState === 1) {
      if (!targetRole || client.tapeRole === targetRole) {
        client.send(raw);
        sent++;
      }
    }
  }
  return sent;
}

function notifyPeerPresence(pin) {
  const r = rooms.get(pin);
  if (!r) return;
  let androidOnline = false;
  let tvOnline = false;
  let deviceName = '';
  for (const c of r) {
    if (c.readyState !== 1) continue;
    if (c.tapeRole === 'android') {
      androidOnline = true;
      if (c.deviceName) deviceName = c.deviceName;
    } else if (c.tapeRole === 'tv') {
      tvOnline = true;
    }
  }
  broadcastToRoom(pin, null, {
    type: 'peer_status',
    pin,
    androidOnline,
    tvOnline,
    deviceName
  });
}

// --- HTTP SERVER ---
const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    return res.end();
  }

  const parsed = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsed.pathname;

  if (pathname === '/health') {
    const idxEntry = assetCache.get('/index.html');
    let totalGzip = idxEntry ? idxEntry.gzip.length : 0;
    for (const [k, v] of assetCache.entries()) {
      if (k.startsWith('/assets/')) totalGzip += v.gzip.length;
    }
    return sendJson(res, 200, {
      status: 'ok',
      service: 'tape-tv-os',
      version: '12.3.0',
      storageDir: DATA_DIR,
      bundleGzipBytes: totalGzip,
      bundleGzipKB: Number((totalGzip / 1024).toFixed(2)),
      activeRooms: rooms.size,
      uptimeSec: Math.round(process.uptime())
    });
  }

  if (pathname === '/' || pathname === '/tv' || pathname === '/index.html') {
    if (sendCompressedAsset(req, res, '/index.html')) return;
  }

  if (pathname.startsWith('/assets/')) {
    if (sendCompressedAsset(req, res, pathname)) return;
  }

  if (pathname === '/api/qr.svg') {
    const text = parsed.searchParams.get('text') || 'https://railway.app';
    const svg = Buffer.from(generateQrSvg(text), 'utf8');
    res.writeHead(200, {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Content-Length': svg.length,
      'Cache-Control': 'public, max-age=3600'
    });
    return res.end(svg);
  }

  if (pathname === '/api/stream') {
    const streamUrl = parsed.searchParams.get('url') || '';
    return proxyAudioStream(req, res, streamUrl);
  }

  if (pathname.startsWith('/pair/')) {
    const pin = sanitizePin(pathname.slice('/pair/'.length));
    const html = Buffer.from(renderMobileRemoteHtml(pin), 'utf8');
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': html.length,
      'Cache-Control': 'no-store'
    });
    return res.end(html);
  }

  if (pathname === '/api/profile') {
    if (req.method === 'GET') {
      const pin = sanitizePin(parsed.searchParams.get('pin'));
      return sendJson(res, 200, { ok: true, pin, profile: profilesByPin[pin] || null });
    }
    if (req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const pin = sanitizePin(body.pin);
        profilesByPin[pin] = {
          theme: body.theme || 'theme-obsidian',
          cards: Array.isArray(body.cards) ? body.cards.slice(0, 30) : undefined,
          dock: Array.isArray(body.dock) ? body.dock.slice(0, 5) : undefined,
          customStreams: Array.isArray(body.customStreams) ? body.customStreams.slice(0, 40) : undefined,
          eqPreset: body.eqPreset || 'studio',
          eqGains: Array.isArray(body.eqGains) ? body.eqGains.slice(0, 5) : [3, 1, 0, 2, 3],
          updatedAt: Date.now()
        };
        schedulePersist();
        return sendJson(res, 200, { ok: true, pin });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }
  }

  if (pathname === '/api/state') {
    if (req.method === 'GET') {
      const pin = sanitizePin(parsed.searchParams.get('pin'));
      return sendJson(res, 200, { ok: true, pin, state: statesByPin[pin] || null });
    }
    if (req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const pin = sanitizePin(body.pin);
        const role = body.role === 'android' ? 'android' : 'tv';
        const prev = statesByPin[pin] || {};
        statesByPin[pin] = { ...prev, [role]: body.state || body, updatedAt: Date.now() };
        schedulePersist();
        if (role === 'android') {
          broadcastToRoom(pin, null, { type: 'android_state', pin, state: body.state || body }, 'tv');
          if (body.notification) {
            broadcastToRoom(pin, null, { type: 'notification', pin, notification: body.notification }, 'tv');
          }
        } else {
          broadcastToRoom(pin, null, { type: 'tv_state', pin, state: body.state || body }, 'android');
        }
        return sendJson(res, 200, { ok: true, pin });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }
  }

  if (pathname === '/api/control' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const pin = sanitizePin(body.pin);
      const target = body.target === 'android' ? 'android' : 'tv';
      const delivered = broadcastToRoom(
        pin,
        null,
        {
          type: target === 'tv' ? 'remote_control' : 'tv_command',
          pin,
          command: body.command,
          extra: body.extra || {}
        },
        target
      );
      return sendJson(res, 200, { ok: true, pin, delivered });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Tape TV OS — Sayfa Bulunamadı');
});

const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  const parsed = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (parsed.pathname !== '/ws/tv') {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    ws.tapePin = sanitizePin(parsed.searchParams.get('pin'));
    ws.tapeRole = parsed.searchParams.get('role') === 'android' ? 'android' : 'tv';
    ws.deviceName = parsed.searchParams.get('device') || '';
    wss.emit('connection', ws, req);
  });
});

wss.on('connection', (ws) => {
  const pin = ws.tapePin;
  const room = getRoom(pin);
  room.add(ws);
  notifyPeerPresence(pin);

  // Send last cached counterpart state on connect
  const saved = statesByPin[pin];
  if (saved) {
    if (ws.tapeRole === 'tv' && saved.android) {
      ws.send(JSON.stringify({ type: 'android_state', pin, state: saved.android }));
    } else if (ws.tapeRole === 'android' && saved.tv) {
      ws.send(JSON.stringify({ type: 'tv_state', pin, state: saved.tv }));
    }
  }

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(String(raw));
      if (msg.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', ts: msg.ts || Date.now() }));
        return;
      }
      if (msg.type === 'hello' && msg.deviceName) {
        ws.deviceName = String(msg.deviceName).slice(0, 48);
        notifyPeerPresence(pin);
        return;
      }
      if (msg.type === 'tv_state') {
        statesByPin[pin] = { ...(statesByPin[pin] || {}), tv: msg.state, updatedAt: Date.now() };
        schedulePersist();
        broadcastToRoom(pin, ws, { type: 'tv_state', pin, state: msg.state }, 'android');
        return;
      }
      if (msg.type === 'android_state') {
        if (msg.state && msg.state.deviceName) ws.deviceName = msg.state.deviceName;
        statesByPin[pin] = { ...(statesByPin[pin] || {}), android: msg.state, updatedAt: Date.now() };
        schedulePersist();
        broadcastToRoom(pin, ws, { type: 'android_state', pin, state: msg.state }, 'tv');
        notifyPeerPresence(pin);
        return;
      }
      if (msg.type === 'notification') {
        broadcastToRoom(pin, ws, { type: 'notification', pin, notification: msg.notification }, 'tv');
        return;
      }
      if (msg.type === 'tv_command') {
        broadcastToRoom(pin, ws, { type: 'tv_command', pin, command: msg.command, extra: msg.extra || {} }, 'android');
        return;
      }
      if (msg.type === 'remote_control') {
        broadcastToRoom(pin, ws, { type: 'remote_control', pin, command: msg.command, extra: msg.extra || {} }, 'tv');
      }
    } catch (err) {}
  });

  ws.on('close', () => {
    const r = rooms.get(pin);
    if (r) {
      r.delete(ws);
      if (r.size === 0) rooms.delete(pin);
      else notifyPeerPresence(pin);
    }
  });
});

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Tape TV OS] Listening on http://0.0.0.0:${PORT} (storage=${DATA_DIR})`);
  });
}

module.exports = { server, loadDistAssets, DATA_DIR };
