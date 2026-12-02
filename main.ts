import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync, rmSync } from 'node:fs';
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
  const stats = statSync(join(output, 'screenshots', name));
  const ok = stats.isFile() && stats.size <= 256 * 1024;
  console.log(`${name}: ${stats.size} bytes ${ok ? 'OK' : 'OVER'}`);
  screenshotsWithinBudget &&= ok;
}
if (!screenshotsWithinBudget) throw new Error('Screenshot files must each be at most 256 KiB.');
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
const total = measureOutput(output);
if (total.entries > 1000 || total.bytes > 64 * 1024 * 1024) throw new Error('Output exceeds the competition budget.');
console.log(`TIDELIGHT: ${total.files} files, ${total.entries} entries, ${total.bytes} bytes${complete ? ' · dossier ready' : ' · awaiting captures'}`);
