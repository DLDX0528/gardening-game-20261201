// main.ts — Sunny Plot submission entrypoint (Node 22, standard library only).
// Copies game/ and screenshots/ from this repository into the output
// directory (MAKEFUN_OUTPUT_DIR, or /output) and writes dossier.json
// with buildDossier from vendor/makefun-game.ts. Deterministic: two runs
// over the same repository write byte-identical outputs.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function listFilesRecursive(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...listFilesRecursive(full));
    else if (entry.isFile()) found.push(full);
  }
  return found.sort();
}

function main(): void {
  // Start from a clean output directory so repeat runs are identical.
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  const gameSrc = join(repoRoot, 'game');
  const gameOut = join(outDir, 'game');
  cpSync(gameSrc, gameOut, { recursive: true });

  const shotsSrc = join(repoRoot, 'screenshots');
  const shotsOut = join(outDir, 'screenshots');
  mkdirSync(shotsOut, { recursive: true });
  if (existsSync(shotsSrc)) {
    cpSync(shotsSrc, shotsOut, { recursive: true });
  }

  // Confirm the copies landed before building the dossier.
  if (!existsSync(gameOut) || listFilesRecursive(gameOut).length === 0) {
    throw new Error('game/ did not copy to the output directory');
  }
  if (!existsSync(shotsOut)) {
    throw new Error('screenshots/ did not copy to the output directory');
  }

  const dossier = buildDossier(outDir, caps);
  const dossierPath = join(outDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  if (statSync(dossierPath).size !== Buffer.byteLength(dossier)) {
    throw new Error('dossier.json size mismatch after write');
  }

  const gameFiles = listFilesRecursive(gameOut);
  const shotFiles = existsSync(shotsOut)
    ? readdirSync(shotsOut).filter((name) => !name.startsWith('.')).sort()
    : [];
  console.log(
    `game files: ${gameFiles.length}, screenshots: ${shotFiles.length} (${shotFiles.join(', ')}), dossier written`,
  );
}

try {
  main();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`rejected: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
