import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The deliverable is the authored static game and the operator's real captures.
const repository = resolve(fileURLToPath(new URL('.', import.meta.url)));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const protectedPaths = ['', 'game', 'screenshots', 'vendor', 'test', '.git'].map(path => join(repository, path));
if (protectedPaths.some(path => output === path || (path !== repository && output.startsWith(`${path}/`))) || repository.startsWith(`${output}/`)) {
  throw new Error('Use a dedicated output directory such as out/.');
}
mkdirSync(output, { recursive: true });
rmSync(join(output, 'dossier.json'), { force: true });
for (const name of ['game', 'screenshots']) {
  const target = join(output, name);
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  const source = join(repository, name);
  if (existsSync(source)) cpSync(source, target, { recursive: true });
}

const expected = ['1-cover.jpg', '2-play.jpg', '3-shop.jpg', '4-end.jpg'];
const captures = readdirSync(join(output, 'screenshots')).filter(name => !name.startsWith('.')).sort();
const complete = captures.length === expected.length && expected.every((name, index) => captures[index] === name);
let screenshotsWithinBudget = true;
for (const name of captures) {
  const imagePath = join(output, 'screenshots', name);
  const stats = statSync(imagePath);
  const ok = stats.isFile() && stats.size <= 256 * 1024;
  const { width, height } = jpegDimensions(readFileSync(imagePath));
  const dimensionsOk = width === 1280 && height === 720;
  console.log(`${name}: ${stats.size} bytes ${ok ? 'OK' : 'OVER'} · ${width}x${height} ${dimensionsOk ? 'OK' : 'MISMATCH'}`);
  screenshotsWithinBudget &&= ok;
  screenshotsWithinBudget &&= dimensionsOk;
}
if (!screenshotsWithinBudget) throw new Error('Screenshot files must each be at most 256 KiB and 1280x720.');
if (complete) {
  const dossier = buildDossier(output, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(output, 'dossier.json'), dossier);
} else {
  console.error('Capture required: save the four SHOTS.md scenes in screenshots/. No dossier is fabricated.');
  process.exitCode = 1;
}

function measureOutput(directory: string): { files: number; entries: number; bytes: number } {
  const total = { files: 0, entries: 0, bytes: 0 };
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry), stats = statSync(path);
    total.entries++;
    if (stats.isDirectory()) {
      const child = measureOutput(path);
      total.files += child.files; total.entries += child.entries; total.bytes += child.bytes;
    } else { total.files++; total.bytes += stats.size; }
  }
  return total;
}

function jpegDimensions(data: Buffer): { width: number; height: number } {
  if (data[0] !== 0xff || data[1] !== 0xd8) throw new Error('Screenshot is not a JPEG.');
  const sofMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
  let offset = 2;
  while (offset + 3 < data.length) {
    if (data[offset] !== 0xff) { offset++; continue; }
    while (data[offset] === 0xff) offset++;
    const marker = data[offset++];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker >= 0xd0 && marker <= 0xd7 || marker === 0x01) continue;
    const length = data.readUInt16BE(offset);
    if (sofMarkers.has(marker)) return { height: data.readUInt16BE(offset + 3), width: data.readUInt16BE(offset + 5) };
    offset += length;
  }
  throw new Error('JPEG has no readable SOF dimensions.');
}

const total = measureOutput(output);
if (total.entries > 1000 || total.bytes > 64 * 1024 * 1024) throw new Error('Output exceeds the competition budget.');
console.log(`TIDELIGHT: ${total.bytes} total bytes across ${total.files} files${complete ? ' · dossier ready' : ' · awaiting captures'}`);
