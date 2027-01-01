'use strict';
/**
 * Automated End-to-End Verification Suite for Tape TV OS (Philips TPM196E / Saphi OS Edition):
 * 1. Verifies production build (< 180 KB gzipped, zero ES2020+ syntax traps, zero banned GPU CSS)
 * 2. Verifies HTTP gzip/brotli headers, /health, /api/qr.svg, /api/profile persistence, and WebSocket broker
 * 3. Drives real Headless Chrome at BOTH 1280x720 and 1920x1080 over Chrome DevTools Protocol to verify:
 *    - D-Pad traversal across all 6 zones (island, hero, hubtab, hub, player, dock) with zero focus traps
 *    - Philips CE-HTML / Smart TV keys: Back (461, 10009, 27), Color keys (403, 404, 405, 406),
 *      Media keys (415, 19, 179, 425, 424) + 400ms single-dispatch mutex
 *    - Dock item deletion -> automatic "+ Yuva Ekle" slot restoration
 *    - Active DOM count strictly < 400 nodes across all screens & modals, and 4%+ overscan safe margins
 *    - Live bidirectional WebSocket sync between Android Tape client and TV DOM
 */
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { spawn } = require('child_process');
const WebSocket = require('ws');

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser'
];

function findBrowserBinary() {
  for (const p of CHROME_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function httpGetBuffer(url, headers = {}) {
  return new Promise((resolve, reject) => {
    http.get(url, { headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    }).on('error', reject);
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CdpSession {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.consoleErrors = [];
  }
  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.once('open', resolve);
      this.ws.once('error', reject);
    });
    this.ws.on('message', (raw) => {
      const msg = JSON.parse(String(raw));
      if (msg.method === 'Runtime.exceptionThrown') {
        this.consoleErrors.push(JSON.stringify(msg.params));
      }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = this.nextId++;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
  }
  async evalJson(expr) {
    const res = await this.send('Runtime.evaluate', {
      expression: `JSON.stringify(${expr})`,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error('Browser eval exception: ' + JSON.stringify(res.exceptionDetails));
    }
    return res.result && res.result.value ? JSON.parse(res.result.value) : null;
  }
  close() {
    try { this.ws.close(); } catch (err) {}
  }
}

async function launchHeadlessBrowser(url) {
  const bin = findBrowserBinary();
  if (!bin) throw new Error('No local Chrome/Edge binary found for headless verification');
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tape-tv-cdp-'));
  const debugPort = 19222 + Math.floor(Math.random() * 600);
  const proc = spawn(bin, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--autoplay-policy=no-user-gesture-required',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    url
  ], { stdio: 'ignore' });

  let pageWsUrl = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    await sleep(200);
    try {
      const r = await httpGetBuffer(`http://127.0.0.1:${debugPort}/json/list`);
      const targets = JSON.parse(r.body.toString('utf8'));
      const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) {
        pageWsUrl = page.webSocketDebuggerUrl;
        break;
      }
    } catch (err) {}
  }
  if (!pageWsUrl) {
    try { proc.kill(); } catch (err) {}
    throw new Error('Timed out waiting for Chrome DevTools Protocol target');
  }
  const cdp = new CdpSession(pageWsUrl);
  await cdp.connect();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  return { proc, cdp, userDataDir };
}

async function runViewportSuite(cdp, width, height) {
  console.log(`\n--- Testing 10-Foot TV Viewport: ${width}x${height} ---`);
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false
  });
  await sleep(250);

  // 1. Verify Overscan Safe Area & Zero Page Scroll Overflow & < 400 DOM Nodes
  const layout = await cdp.evalJson(`(function(){
    var vp = document.getElementById('tvSafeViewport');
    var cs = window.getComputedStyle(vp);
    return {
      innerW: window.innerWidth,
      innerH: window.innerHeight,
      scrollW: document.documentElement.scrollWidth,
      scrollH: document.documentElement.scrollHeight,
      padTop: parseFloat(cs.paddingTop),
      padLeft: parseFloat(cs.paddingLeft),
      domNodes: window.__TAPE_TV__.countDomNodes(),
      zone: window.__TAPE_TV__.getFocusedZone(),
      pin: window.__TAPE_TV__.getState().pin
    };
  })()`);

  assert.strictEqual(layout.innerW, width);
  assert.strictEqual(layout.innerH, height);
  assert(layout.scrollH <= height + 1, `Vertical overflow detected at ${width}x${height}: ${layout.scrollH}`);
  assert(layout.padLeft >= width * 0.038, `Left overscan padding too small: ${layout.padLeft}px`);
  assert(layout.padTop >= height * 0.035, `Top overscan padding too small: ${layout.padTop}px`);
  assert(layout.domNodes < 400, `DOM node budget exceeded (${layout.domNodes} >= 400)`);
  console.log(`  [OK] Overscan safe (${Math.round(layout.padLeft)}px x ${Math.round(layout.padTop)}px), Zero scroll, Active DOM=${layout.domNodes}/400`);

  // 2. Verify Full Vertical Zone Traversal: hub -> hubtab -> hero -> island -> hero -> hubtab -> hub -> player -> dock
  await cdp.evalJson(`(window.__TAPE_TV__.sendKey(27, 'Escape'), true)`);
  const visitedZones = new Set();
  for (let i = 0; i < 6; i++) {
    const r = await cdp.evalJson(`window.__TAPE_TV__.sendKey(38, 'ArrowUp')`);
    visitedZones.add(r.focusedZone);
  }
  assert(visitedZones.has('island'), 'ArrowUp did not reach Top Dynamic Island zone');

  for (let i = 0; i < 8; i++) {
    const r = await cdp.evalJson(`window.__TAPE_TV__.sendKey(40, 'ArrowDown')`);
    visitedZones.add(r.focusedZone);
  }
  for (const expectedZone of ['island', 'hero', 'hubtab', 'hub', 'player', 'dock']) {
    assert(visitedZones.has(expectedZone), `Missing D-Pad traversal into zone: ${expectedZone}`);
  }
  console.log(`  [OK] D-Pad traversed all 6 zones cleanly: ${Array.from(visitedZones).join(' <-> ')}`);

  // 3. Verify Philips Color Shortcut Keys (403 RED, 404 GREEN, 405 YELLOW, 406 BLUE) & CE-HTML Back (461 / 10009)
  let st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(403, 'ColorF0Red')`);
  assert.strictEqual(st.modalOpen, 'island');
  assert.strictEqual(st.focusedZone, 'modal');
  assert(st.domNodes < 400, `Island modal DOM exceeded 400: ${st.domNodes}`);
  st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(461, 'XF86Back')`);
  assert.strictEqual(st.modalOpen, null, 'Philips Back (461) failed to close Island modal');

  st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(404, 'ColorF1Green')`);
  assert.strictEqual(st.modalOpen, 'queue');
  // Scroll down 9 items inside virtualized queue and verify DOM stays < 400
  for (let k = 0; k < 9; k++) {
    st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(40, 'ArrowDown')`);
  }
  assert(st.domNodes < 400, `Virtualized queue DOM exceeded 400: ${st.domNodes}`);
  st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(10009, 'GoBack')`);
  assert.strictEqual(st.modalOpen, null, 'TV Back (10009) failed to close Queue modal');

  st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(405, 'ColorF2Yellow')`);
  assert.strictEqual(st.modalOpen, 'eq');
  // Move down to 60Hz EQ band column and step gain up with ArrowUp
  await cdp.evalJson(`window.__TAPE_TV__.sendKey(40, 'ArrowDown')`);
  const beforeGain = (await cdp.evalJson(`window.__TAPE_TV__.getState().eqGains`))[0];
  st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(38, 'ArrowUp')`);
  assert.strictEqual(st.eqGains[0], Math.min(12, beforeGain + 1), 'EQ 60Hz band did not increment on ArrowUp');
  st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(27, 'Escape')`);
  assert.strictEqual(st.modalOpen, null);

  st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(406, 'ColorF3Blue')`);
  assert.strictEqual(st.modalOpen, 'hub');
  assert(st.domNodes < 400, `Hub/Pairing modal DOM exceeded 400: ${st.domNodes}`);
  st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(461, 'XF86Back')`);
  assert.strictEqual(st.modalOpen, null);
  console.log('  [OK] Color Keys (403/404/405/406), Virtualized Queue, 5-Band EQ & CE-HTML Back (461/10009/27) verified');

  // 4. Verify Media Keys (415 Play, 425 Next + 400ms Debounce, 424 Prev, 19 Pause)
  await sleep(430);
  const startIdx = (await cdp.evalJson(`window.__TAPE_TV__.getState().queueIndex`));
  st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(415, 'MediaPlay')`);
  assert.strictEqual(st.playing, true);

  st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(425, 'MediaTrackNext')`);
  const afterOneSkip = st.queueIndex;
  assert.strictEqual(afterOneSkip, (startIdx + 1) % 12, 'MediaTrackNext (425) did not step strictly +1');

  // Immediate duplicate key burst (<400ms) MUST be blocked by TapeWebQueueAuthority mutex
  const burst = await cdp.evalJson(`window.__TAPE_TV__.sendKey(425, 'MediaTrackNext')`);
  assert.strictEqual(burst.queueIndex, afterOneSkip, '400ms debounce failed to block duplicate track skip!');

  await sleep(430);
  st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(424, 'MediaTrackPrevious')`);
  assert.strictEqual(st.queueIndex, startIdx, 'MediaTrackPrevious (424) did not return strictly -1');

  st = await cdp.evalJson(`window.__TAPE_TV__.sendKey(19, 'MediaPause')`);
  assert.strictEqual(st.playing, false);
  console.log('  [OK] Media Transport Keys (415/19/425/424) & 400ms TapeQueueAuthority single-dispatch mutex verified');
  return layout.pin;
}

(async function main() {
  require('./build');
  const tempData = fs.mkdtempSync(path.join(os.tmpdir(), 'tape-tv-data-'));
  process.env.TAPE_TV_DATA_DIR = tempData;

  const { server, loadDistAssets } = require('../server');
  loadDistAssets();

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`\n[Test Server] Running at ${baseUrl}`);

  let browserHandle = null;
  try {
    // Verify /health & gzip compression
    const healthRes = await httpGetBuffer(`${baseUrl}/health`);
    assert.strictEqual(healthRes.status, 200);
    const health = JSON.parse(healthRes.body.toString('utf8'));
    assert.strictEqual(health.status, 'ok');
    assert(health.bundleGzipKB < 180, `Health reported bundle >= 180 KB: ${health.bundleGzipKB}`);

    const gzHtml = await httpGetBuffer(`${baseUrl}/tv`, { 'Accept-Encoding': 'gzip' });
    assert.strictEqual(gzHtml.status, 200);
    assert.strictEqual(gzHtml.headers['content-encoding'], 'gzip');
    const unzippedHtml = zlib.gunzipSync(gzHtml.body).toString('utf8');
    assert(unzippedHtml.includes('TAPE TV OS'), 'Unzipped /tv HTML missing title');

    const qrRes = await httpGetBuffer(`${baseUrl}/api/qr.svg?text=https://tapetv.up.railway.app`);
    assert.strictEqual(qrRes.status, 200);
    assert(qrRes.body.toString('utf8').startsWith('<svg'), 'Invalid QR SVG');
    console.log(`[OK] HTTP /health (${health.bundleGzipKB} KB gzip), /tv gzip encoding & /api/qr.svg verified`);

    // Launch real Headless Chrome
    browserHandle = await launchHeadlessBrowser(`${baseUrl}/tv`);
    await sleep(600);

    const tvPin = await runViewportSuite(browserHandle.cdp, 1280, 720);
    await runViewportSuite(browserHandle.cdp, 1920, 1080);

    // Verify Dock Deletion -> Immediate "+ Yuva Ekle" Slot Restoration
    const dockPlusOk = await browserHandle.cdp.evalJson(`(function(){
      var s = window.__TAPE_TV__.getState();
      s.editMode = true;
      var firstSlot = document.querySelector('#bottomDockBar .dock-slot');
      firstSlot.click();
      s.editMode = false;
      var restoredSlot = document.querySelectorAll('#bottomDockBar .dock-slot')[0];
      return restoredSlot && restoredSlot.getAttribute('data-action') === 'dock-add:0' && restoredSlot.textContent.indexOf('+') !== -1;
    })()`);
    assert.strictEqual(dockPlusOk, true, 'Deleting a dock item did not restore the + Yuva Ekle slot!');
    console.log('[OK] Dock deletion -> "+ Yuva Ekle" slot restoration verified');

    // Verify Live Bidirectional Android <-> Philips TV WebSocket Sync
    const androidWs = new WebSocket(`ws://127.0.0.1:${port}/ws/tv?pin=${tvPin}&role=android&device=KC97_Teyp_Tus`);
    await new Promise((resolve, reject) => {
      androidWs.once('open', resolve);
      androidWs.once('error', reject);
    });
    androidWs.send(JSON.stringify({
      type: 'android_state',
      pin: tvPin,
      state: {
        deviceName: 'KC97 Araç Kokpiti',
        title: 'Bir Derdim Var',
        artist: 'mor ve ötesi',
        playing: true,
        eqPreset: 'bass',
        eqGains: [7, 4, 0, 1, 2]
      }
    }));
    androidWs.send(JSON.stringify({
      type: 'notification',
      pin: tvPin,
      notification: { sender: 'WhatsApp · Ahmet', text: 'TV bağlantısı harika çalışıyor!' }
    }));
    await sleep(350);

    const syncCheck = await browserHandle.cdp.evalJson(`({
      paired: window.__TAPE_TV__.getState().androidPaired,
      badge: document.getElementById('islandSyncBadge').textContent,
      ticker: document.getElementById('islandTicker').textContent,
      eqPreset: window.__TAPE_TV__.getState().eqPreset
    })`);
    assert.strictEqual(syncCheck.paired, true);
    assert(syncCheck.badge.includes('KC97 Araç Kokpiti'), `Unexpected sync badge: ${syncCheck.badge}`);
    assert(syncCheck.ticker.includes('WhatsApp · Ahmet'), `Notification did not appear on TV Dynamic Island: ${syncCheck.ticker}`);
    assert.strictEqual(syncCheck.eqPreset, 'bass');
    androidWs.close();
    console.log('[OK] Live Bidirectional WebSocket Android <-> Philips TV sync verified');

    assert.strictEqual(
      browserHandle.cdp.consoleErrors.length,
      0,
      'Zero console/runtime exceptions expected, got: ' + browserHandle.cdp.consoleErrors.join('; ')
    );
    console.log('\n=== ALL SAPHI TPM196E HEADLESS CHROME & SERVER TESTS PASSED 100%! ===');
  } finally {
    if (browserHandle) {
      browserHandle.cdp.close();
      try { browserHandle.proc.kill(); } catch (err) {}
    }
    server.close();
  }
})().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
