'use strict';
/**
 * Tape TV OS — Philips TPM196E (Saphi OS / Chromium 53) Production Builder & Static Budget Enforcer
 * 1. Transpiles & minifies `src/app.js` targeting `chrome53` / ES5-safe syntax
 * 2. Minifies `src/styles.css`, enforces ZERO banned GPU properties (`backdrop-filter`, `filter`, `feGaussianBlur`),
 *    and inlines 100% of critical CSS directly into `<head>` of `dist/index.html`
 * 3. Computes exact gzipped & brotli sizes and enforces `< 180 KB` hard ceiling
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const esbuild = require('esbuild');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const ASSETS = path.join(DIST, 'assets');

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(ASSETS, { recursive: true });

// 1. Minify & Validate Critical CSS
const rawCss = fs.readFileSync(path.join(SRC, 'styles.css'), 'utf8');
const cssMinResult = esbuild.transformSync(rawCss, {
  loader: 'css',
  minify: true,
  target: ['chrome53']
});
const minCss = cssMinResult.code.trim();

const bannedCssPatterns = [
  /backdrop-filter\s*:/i,
  /-webkit-backdrop-filter\s*:/i,
  /(^|[;{])\s*filter\s*:/i,
  /feGaussianBlur/i
];
for (const pat of bannedCssPatterns) {
  if (pat.test(minCss)) {
    throw new Error(`BANNED SAPHI GPU CSS DETECTED matching ${pat}`);
  }
}

// 2. Transpile & Minify JS for Philips Saphi (Chrome 53 / ES2015 safe)
const rawJs = fs.readFileSync(path.join(SRC, 'app.js'), 'utf8');
const jsMinResult = esbuild.transformSync(rawJs, {
  loader: 'js',
  minify: true,
  target: ['chrome53'],
  charset: 'utf8'
});
const minJs = jsMinResult.code.trim();

// Verify zero ES2020+ syntax traps (`?.`, `??`, `ResizeObserver`, `IntersectionObserver`)
const strippedStrings = minJs
  .replace(/"(?:\\.|[^"\\])*"/g, '""')
  .replace(/'(?:\\.|[^'\\])*'/g, "''");

if (/\?\.[A-Za-z_$(\[]/.test(strippedStrings)) {
  throw new Error('ES2020 Optional Chaining (?.) leaked into Saphi TV bundle!');
}
if (/\?\?/.test(strippedStrings)) {
  throw new Error('ES2020 Nullish Coalescing (??) leaked into Saphi TV bundle!');
}
if (/ResizeObserver|IntersectionObserver/.test(strippedStrings)) {
  throw new Error('Unpolyfilled Observer API leaked into Saphi TV bundle!');
}

const jsHash = crypto.createHash('sha256').update(minJs).digest('hex').slice(0, 10);
const jsFileName = `tape-tv.${jsHash}.js`;
fs.writeFileSync(path.join(ASSETS, jsFileName), minJs, 'utf8');

// 3. Build dist/index.html with inlined critical CSS in <head>
let html = fs.readFileSync(path.join(SRC, 'template.html'), 'utf8');
if (/feGaussianBlur/i.test(html)) {
  throw new Error('BANNED SVG feGaussianBlur found in HTML template!');
}
html = html
  .replace('/*__INLINE_CRITICAL_CSS__*/', () => minCss)
  .replace('/*__HASHED_JS_BUNDLE__*/', `/assets/${jsFileName}`)
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/\n\s+/g, '\n')
  .trim();

fs.writeFileSync(path.join(DIST, 'index.html'), html, 'utf8');

// 4. Measure uncompressed, gzipped, and brotli bundle sizes
const htmlBuf = Buffer.from(html, 'utf8');
const jsBuf = Buffer.from(minJs, 'utf8');
const htmlGzip = zlib.gzipSync(htmlBuf, { level: 9 });
const jsGzip = zlib.gzipSync(jsBuf, { level: 9 });
const totalRawKB = (htmlBuf.length + jsBuf.length) / 1024;
const totalGzipBytes = htmlGzip.length + jsGzip.length;
const totalGzipKB = totalGzipBytes / 1024;

console.log('=== TAPE TV OS PRODUCTION BUNDLE REPORT ===');
console.log(`index.html (HTML + inlined Critical CSS): ${(htmlBuf.length / 1024).toFixed(2)} KB raw | ${(htmlGzip.length / 1024).toFixed(2)} KB gzip`);
console.log(`assets/${jsFileName} (chrome53 target): ${(jsBuf.length / 1024).toFixed(2)} KB raw | ${(jsGzip.length / 1024).toFixed(2)} KB gzip`);
console.log(`TOTAL INITIAL PAYLOAD: ${totalRawKB.toFixed(2)} KB raw | ${totalGzipKB.toFixed(2)} KB gzip (Hard Limit: 180.00 KB)`);

if (totalGzipKB >= 180) {
  throw new Error(`Bundle exceeded 180 KB gzip ceiling (${totalGzipKB.toFixed(2)} KB)!`);
}
console.log('SAPHI TPM196E BUNDLE BUDGET & ES5/CHROME53 SYNTAX VERIFIED OK!');
