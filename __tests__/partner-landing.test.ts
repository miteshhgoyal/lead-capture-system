import assert from "node:assert/strict";
import { test } from "node:test";
import { copyTexts, DISCLAIMER, EARNING_BARS, JOIN_URL, rupees, toSlug } from "../components/partner-landing/content";
import { QR_PATH, QR_SIZE } from "../components/partner-landing/qr";

/** Reads a version 1-6, single or interleaved-block QR code from its modules (byte mode), as a phone would. */
function decodeQr(n: number, path: string): string {
  const m = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  for (const [, x, y, w] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) for (let i = 0; i < +w; i++) m[+y][+x + i] = true;
  const version = (n - 17) / 4;
  const bit = (r: number, c: number) => (m[r][c] ? 1 : 0);
  // Format information beside the top-left finder: 2 bits error level, 3 bits mask.
  let fmt = 0;
  for (let i = 0; i < 5; i++) fmt = (fmt << 1) | bit(8, i);
  fmt ^= 0b10101;
  const mask = fmt & 7, level = fmt >> 3;
  const masks = [(r: number, c: number) => (r + c) % 2, (r: number) => r % 2, (_: number, c: number) => c % 3, (r: number, c: number) => (r + c) % 3, (r: number, c: number) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2, (r: number, c: number) => ((r * c) % 2) + ((r * c) % 3), (r: number, c: number) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r: number, c: number) => (((r + c) % 2) + ((r * c) % 3)) % 2];
  const a = n - 7;
  const reserved = (r: number, c: number) => (r < 9 && c < 9) || (r < 9 && c >= n - 8) || (r >= n - 8 && c < 9) || r === 6 || c === 6 || (version > 1 && Math.abs(r - a) <= 2 && Math.abs(c - a) <= 2);
  const bits: number[] = [];
  let up = true;
  for (let c = n - 1; c > 0; c -= 2) {
    if (c === 6) c--;
    for (let k = 0; k < n; k++) for (const cc of [c, c - 1]) {
      const r = up ? n - 1 - k : k;
      if (!reserved(r, cc)) bits.push(bit(r, cc) ^ (masks[mask](r, cc) === 0 ? 1 : 0));
    }
    up = !up;
  }
  const words = Array.from({ length: bits.length >> 3 }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(""), 2));
  // Level M data blocks per version: [blocks, data words in each].
  assert.equal(level, 0, "error level M");
  const [blocks, size] = ({ 1: [1, 16], 2: [1, 28], 3: [1, 44], 4: [2, 32], 5: [2, 43], 6: [4, 27] } as Record<number, [number, number]>)[version];
  const data = Array.from({ length: blocks }, (_, b) => Array.from({ length: size }, (_, i) => words[i * blocks + b])).flat();
  const stream = data.map((w) => w.toString(2).padStart(8, "0")).join("");
  assert.equal(stream.slice(0, 4), "0100", "byte mode");
  const len = parseInt(stream.slice(4, 12), 2);
  return Array.from({ length: len }, (_, i) => String.fromCharCode(parseInt(stream.slice(12 + i * 8, 20 + i * 8), 2))).join("");
}

test("the QR code opens the join page", () => assert.equal(decodeQr(QR_SIZE, QR_PATH), JOIN_URL));

test("example earnings follow the formula and use Indian number format", () => {
  assert.deepEqual(EARNING_BARS.map((b) => rupees(b.share)), ["₹10,000", "₹25,000", "₹50,000", "₹1,00,000"]);
  assert.match(DISCLAIMER, /not a promise of income/);
});

test("copy-ready texts carry the visitor's link and say it is a partner link", () => {
  assert.equal(toSlug("  Priya's Trading Room! "), "priya-s-trading-room");
  assert.equal(toSlug(""), "yourname");
  for (const t of copyTexts("freecourselink.com/priya")) assert.match(t.text, /partner/i);
});
