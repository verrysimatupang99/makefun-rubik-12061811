import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { formatMoves } from './cube.ts';
import { solveFacelets } from './solve.ts';

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const PROBE_MAX = 100000;
const PROBE_MIN = 15000;
const MAX_DEPTH = 21;

for (const id of readdirSync(inputDir).sort()) {
  const facelets = readFileSync(join(inputDir, id, 'cube.txt'), 'utf8').trim();
  const solved = solveFacelets(facelets, PROBE_MAX, PROBE_MIN, MAX_DEPTH, Infinity, false, 16);
  mkdirSync(join(outputDir, id), { recursive: true });
  writeFileSync(join(outputDir, id, 'solution.txt'), formatMoves(solved.moves ?? []) + '\n');
}
