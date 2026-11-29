// "The World Today" — a news-image entry for Sunday 29 November 2026
// (Node 22, standard library only).
//
// The picture is entry.png beside this file: a 1024x1024 newspaper-style
// front page drawn as HTML in this session and rendered to PNG with a
// headless browser. Its six stories were read from the day's news on
// 29 November 2026 (Reuters, BBC, Inshorts, The National, as of ~16:00 CST):
// the UK benefits-system cyberattack (£340bn, DWP portals offline), the
// Myanmar airstrikes on a wedding and a school, Zelensky confirming the
// sea-drone sinking of the Russian corvette Merkury off Libya, the DPP's
// sweep of Taiwan's local elections, Spain's snap election, and the 5.0
// earthquake off Southern California — plus a ticker of the day's other
// headlines along the bottom.
//
// The program copies that image to /output/entry.png, so every run writes
// the same bytes. It first checks the picture is a real PNG within the
// gate's limits (at most 1 MiB, at most 1024x1024) and says so on stderr
// when it is not; the copy still happens either way, so a local run shows
// the problem before submitting. The copy is left world-readable (0644),
// because the grader collects the output as a different user.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const IMAGE = 'entry.png';
const MAX_BYTES = 1024 * 1024;
const MAX_SIDE = 1024;

const source = new URL(`./${IMAGE}`, import.meta.url);
const bytes = readFileSync(source);
const problems = checkPng(bytes);
for (const problem of problems) console.error(`main.ts: ${problem}`);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const target = join(outDir, IMAGE);
copyFileSync(source, target);
chmodSync(target, 0o644);
// Read the copy back and confirm it is byte-for-byte the picture we
// meant to hand in: a partial or stale file in /output would be graded
// as the entry, so a mismatch fails the run loudly instead of silently
// submitting the wrong bytes.
const written = readFileSync(target);
if (!written.equals(bytes)) {
  throw new Error(`main.ts: ${target} does not match ${IMAGE} after copying`);
}
console.log(`main.ts: wrote ${target} (${bytes.length} bytes)`);

// The PNG's own header, read straight from its first bytes: the 8-byte
// signature, then the IHDR chunk's width and height (big-endian, bytes
// 16..24). Anything else is not a PNG this program can vouch for.
function checkPng(data: Buffer): string[] {
  const found: string[] = [];
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!signature.every((v, i) => data[i] === v)) {
    found.push(`${IMAGE} is not a PNG (its first bytes are not the PNG signature)`);
    return found;
  }
  if (data.length < 24 || data.toString('ascii', 12, 16) !== 'IHDR') {
    found.push(`${IMAGE} has no IHDR chunk where a PNG's should be`);
    return found;
  }
  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  if (data.length > MAX_BYTES) {
    found.push(`${IMAGE} is ${data.length.toLocaleString('en-US')} bytes (max ${MAX_BYTES.toLocaleString('en-US')})`);
  }
  if (width > MAX_SIDE || height > MAX_SIDE) {
    found.push(`${IMAGE} is ${width}x${height} pixels (max ${MAX_SIDE}x${MAX_SIDE})`);
  }
  if (width < 1 || height < 1) {
    found.push(`${IMAGE} is ${width}x${height} pixels (min 1x1)`);
  }
  return found;
}
