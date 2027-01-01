'use strict';
/**
 * Minimal Pure-JavaScript ISO/IEC 18004 QR Code SVG Generator (Byte Mode, ECC Level L, Versions 1..6).
 * Zero external dependencies; runs on the Node.js backend so the Philips TV client bundle adds 0 bytes!
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(function initGalois() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    for (let j = 0; j < ecLen; j++) {
      rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
}

// Version 1..6 Level-L parameters: [totalCodewords, ecCodewordsPerBlock, numBlocks, alignCenterOrZero]
const V_PARAMS = [
  null,
  [26, 7, 1, []],
  [44, 10, 1, [6, 18]],
  [70, 15, 1, [6, 22]],
  [100, 20, 1, [6, 26]],
  [134, 26, 1, [6, 30]],
  [172, 18, 2, [6, 34]]
];

function chooseVersion(byteLen) {
  for (let v = 1; v <= 6; v++) {
    const [total, ec, blocks] = V_PARAMS[v];
    const dataCap = total - ec * blocks;
    if (byteLen + 3 <= dataCap) return v;
  }
  return 6;
}

function generateQrSvg(text) {
  const bytes = Buffer.from(String(text || '').slice(0, 130), 'utf8');
  const ver = chooseVersion(bytes.length);
  const [totalCw, ecCw, blocks, align] = V_PARAMS[ver];
  const dataCwTotal = totalCw - ecCw * blocks;

  // Bit buffer: Mode 0100 (Byte), 8-bit length, payload, terminator, pad bytes
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
  const maxBits = dataCwTotal * 8;
  for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = new Uint8Array(dataCwTotal);
  for (let i = 0; i < bits.length / 8; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
    dataBytes[i] = b;
  }
  let padToggle = true;
  for (let i = bits.length / 8; i < dataCwTotal; i++) {
    dataBytes[i] = padToggle ? 0xec : 0x11;
    padToggle = !padToggle;
  }

  // Interleave blocks (blocks is 1 for v1..5, 2 for v6)
  const blockLen = dataCwTotal / blocks;
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < blocks; b++) {
    const slice = dataBytes.slice(b * blockLen, (b + 1) * blockLen);
    dataBlocks.push(slice);
    ecBlocks.push(rsEncode(slice, ecCw));
  }
  const finalCw = [];
  for (let i = 0; i < blockLen; i++) {
    for (let b = 0; b < blocks; b++) finalCw.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < ecCw; i++) {
    for (let b = 0; b < blocks; b++) finalCw.push(ecBlocks[b][i]);
  }

  const size = ver * 4 + 17;
  const modules = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (x, y, dark) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    modules[y][x] = dark ? 1 : 0;
    isFunc[y][x] = 1;
  };

  const drawFinder = (ox, oy) => {
    for (let dy = -1; dy <= 7; dy++) {
      for (let dx = -1; dx <= 7; dx++) {
        const dark = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6 &&
          (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4));
        setFunc(ox + dx, oy + dy, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(size - 7, 0);
  drawFinder(0, size - 7);

  for (let i = 8; i < size - 8; i++) {
    setFunc(i, 6, i % 2 === 0);
    setFunc(6, i, i % 2 === 0);
  }

  if (align.length === 2) {
    const [a0, a1] = align;
    const centers = [[a0, a1], [a1, a0], [a1, a1]];
    for (const [cx, cy] of centers) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          setFunc(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
  }

  // Reserve format info & dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      isFunc[8][i] = 1;
      isFunc[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    isFunc[8][size - 1 - i] = 1;
    isFunc[size - 1 - i][8] = 1;
  }
  setFunc(8, size - 8, true);

  // Place data bits (upward/downward 2-col zig-zag)
  let bitIdx = 0;
  const totalBits = finalCw.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? (size - 1 - vert) : vert;
        if (!isFunc[y][x]) {
          let dark = false;
          if (bitIdx < totalBits) {
            dark = ((finalCw[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) !== 0;
            bitIdx++;
          }
          // Mask 0: (x + y) % 2 === 0
          if ((x + y) % 2 === 0) dark = !dark;
          modules[y][x] = dark ? 1 : 0;
        }
      }
    }
  }

  // Format bits for ECC Level L (01) + Mask 0 (000) -> 0b01000 -> BCH masked = 0x77C4
  const fmt = 0x77c4;
  for (let i = 0; i <= 5; i++) setFunc(8, i, ((fmt >>> i) & 1) !== 0);
  setFunc(8, 7, ((fmt >>> 6) & 1) !== 0);
  setFunc(8, 8, ((fmt >>> 7) & 1) !== 0);
  setFunc(7, 8, ((fmt >>> 8) & 1) !== 0);
  for (let i = 9; i < 15; i++) setFunc(14 - i, 8, ((fmt >>> i) & 1) !== 0);
  for (let i = 0; i < 8; i++) setFunc(size - 1 - i, 8, ((fmt >>> i) & 1) !== 0);
  for (let i = 8; i < 15; i++) setFunc(8, size - 15 + i, ((fmt >>> i) & 1) !== 0);

  const margin = 2;
  const view = size + margin * 2;
  let path = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (modules[y][x]) {
        path += `M${x + margin},${y + margin}h1v1h-1z`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${view} ${view}" shape-rendering="crispEdges"><rect width="${view}" height="${view}" fill="#ffffff"/><path d="${path}" fill="#060912"/></svg>`;
}

module.exports = { generateQrSvg };
