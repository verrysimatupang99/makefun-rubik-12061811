import { BASIC_TURNS, CubieCube } from './cube.ts';

export const N_TWIST = 2187;
export const N_FLIP = 2048;
export const N_SLICE = 495;
export const N_PERM8 = 40320;
export const N_MPERM = 24;
export const N_COMB = 70;
export const N_COMBP = 140;

export const MOVES2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
export const IN_MOVESET2 = new Uint8Array(18);
for (const m of MOVES2) IN_MOVESET2[m] = 1;

const FACTORIAL = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
const CHOOSE: number[][] = Array.from({ length: 13 }, () => new Array<number>(13).fill(0));
for (let n = 0; n <= 12; n++) {
  CHOOSE[n][0] = 1;
  for (let k = 1; k <= n; k++) CHOOSE[n][k] = CHOOSE[n - 1][k - 1] + CHOOSE[n - 1][k];
}

export function permutationIndex(values: ArrayLike<number>, n: number): number {
  let index = 0;
  for (let i = 0; i < n - 1; i++) {
    let smaller = 0;
    for (let j = i + 1; j < n; j++) if (values[j] < values[i]) smaller++;
    index = index * (n - i) + smaller;
  }
  return index;
}

export function permutationByIndex(n: number, index: number): number[] {
  const pool = Array.from({ length: n }, (_, i) => i);
  const out = new Array<number>(n);
  for (let i = 0; i < n - 1; i++) {
    const f = FACTORIAL[n - 1 - i];
    const digit = (index / f) | 0;
    index %= f;
    out[i] = pool.splice(digit, 1)[0];
  }
  out[n - 1] = pool[0];
  return out;
}

function combinationIndex(selected: boolean[]): number {
  let index = 0;
  let left = 4;
  for (let i = selected.length - 1; i >= 0; i--) {
    if (selected[i]) {
      index += CHOOSE[i][left];
      left--;
    }
  }
  return index;
}

function combinationSelection(n: number, index: number): boolean[] {
  const selected = new Array<boolean>(n).fill(false);
  let left = 4;
  for (let i = n - 1; i >= 0; i--) {
    if (index >= CHOOSE[i][left]) {
      index -= CHOOSE[i][left];
      left--;
      selected[i] = true;
    }
  }
  return selected;
}

export function twistOf(c: CubieCube): number {
  let x = 0;
  for (let i = 0; i < 7; i++) x = x * 3 + c.co[i];
  return x;
}

export function setTwist(c: CubieCube, x: number): void {
  let sum = 0;
  for (let i = 6; i >= 0; i--) {
    const v = x % 3;
    x = (x / 3) | 0;
    c.co[i] = v;
    sum += v;
  }
  c.co[7] = (3 - (sum % 3)) % 3;
}

export function flipOf(c: CubieCube): number {
  let x = 0;
  for (let i = 0; i < 11; i++) x = (x << 1) | c.eo[i];
  return x;
}

export function setFlip(c: CubieCube, x: number): void {
  let sum = 0;
  for (let i = 10; i >= 0; i--) {
    const v = x & 1;
    x >>= 1;
    c.eo[i] = v;
    sum ^= v;
  }
  c.eo[11] = sum;
}

export function sliceOf(c: CubieCube): number {
  const selected = new Array<boolean>(12);
  for (let i = 0; i < 12; i++) selected[i] = c.ep[i] >= 8;
  return 494 - combinationIndex(selected);
}

export function setSlice(c: CubieCube, x: number): void {
  const selected = combinationSelection(12, 494 - x);
  let middle = 8;
  let outer = 0;
  for (let i = 0; i < 12; i++) {
    if (selected[i]) c.ep[i] = middle++;
    else {
      while (outer >= 8) outer++;
      c.ep[i] = outer++;
    }
  }
}

export function cornerPermOf(c: CubieCube): number {
  return permutationIndex(c.cp, 8);
}

export function setCornerPerm(c: CubieCube, x: number): void {
  const p = permutationByIndex(8, x);
  for (let i = 0; i < 8; i++) c.cp[i] = p[i];
}

export function udEdgePermOf(c: CubieCube): number {
  return permutationIndex(c.ep.subarray(0, 8), 8);
}

export function setUDEdgePerm(c: CubieCube, x: number): void {
  const p = permutationByIndex(8, x);
  for (let i = 0; i < 8; i++) c.ep[i] = p[i];
}

export function slicePermOf(c: CubieCube): number {
  const values = new Array<number>(4);
  for (let i = 0; i < 4; i++) values[i] = c.ep[8 + i] - 8;
  return permutationIndex(values, 4);
}

export function setSlicePerm(c: CubieCube, x: number): void {
  const p = permutationByIndex(4, x);
  for (let i = 0; i < 4; i++) c.ep[8 + i] = p[i] + 8;
}

export function cornerCombOf(c: CubieCube): number {
  const selected = new Array<boolean>(8);
  for (let i = 0; i < 8; i++) selected[i] = c.cp[i] < 4;
  return combinationIndex(selected);
}

export function setCornerComb(c: CubieCube, x: number): void {
  const selected = combinationSelection(8, x);
  let up = 0;
  let down = 4;
  for (let i = 0; i < 8; i++) c.cp[i] = selected[i] ? up++ : down++;
}

export function permutationParity(values: ArrayLike<number>, n: number): number {
  let parity = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (values[i] > values[j]) parity ^= 1;
  return parity;
}

export const parityAfter = (parity: number, m: number) => parity ^ (m % 3 === 1 ? 0 : 1);

type CoordKind = 'twist' | 'flip' | 'slice' | 'cp' | 'ep' | 'sp' | 'comb';

function getCoord(c: CubieCube, kind: CoordKind): number {
  if (kind === 'twist') return twistOf(c);
  if (kind === 'flip') return flipOf(c);
  if (kind === 'slice') return sliceOf(c);
  if (kind === 'cp') return cornerPermOf(c);
  if (kind === 'ep') return udEdgePermOf(c);
  if (kind === 'sp') return slicePermOf(c);
  return cornerCombOf(c);
}

function setCoord(c: CubieCube, kind: CoordKind, x: number): void {
  if (kind === 'twist') setTwist(c, x);
  else if (kind === 'flip') setFlip(c, x);
  else if (kind === 'slice') setSlice(c, x);
  else if (kind === 'cp') setCornerPerm(c, x);
  else if (kind === 'ep') setUDEdgePerm(c, x);
  else if (kind === 'sp') setSlicePerm(c, x);
  else setCornerComb(c, x);
}

function buildMoveTable(size: number, kind: CoordKind, moves: readonly number[]): Uint16Array {
  const table = new Uint16Array(size * 18);
  const rep = new CubieCube();
  const cur = new CubieCube();
  const next = new CubieCube();
  for (let x = 0; x < size; x++) {
    setCoord(rep, kind, x);
    for (let face = 0; face < 6; face++) {
      cur.copyFrom(rep);
      for (let power = 0; power < 3; power++) {
        cur.multiplyInto(BASIC_TURNS[face], next);
        cur.copyFrom(next);
        const m = face * 3 + power;
        if (moves.includes(m)) table[x * 18 + m] = getCoord(cur, kind);
      }
    }
  }
  return table;
}

function buildProductPruning(
  sizeA: number,
  sizeB: number,
  moveA: Uint16Array,
  moveB: Uint16Array,
  moves: readonly number[],
): Uint8Array {
  const size = sizeA * sizeB;
  const table = new Uint8Array(size);
  table.fill(255);
  table[0] = 0;
  const queue = new Int32Array(size);
  queue[0] = 0;
  let head = 0;
  let tail = 1;
  while (head < tail) {
    const index = queue[head++];
    const distance = table[index] + 1;
    const a = (index / sizeB) | 0;
    const b = index - a * sizeB;
    const baseA = a * 18;
    const baseB = b * 18;
    for (let mi = 0; mi < moves.length; mi++) {
      const m = moves[mi];
      const j = moveA[baseA + m] * sizeB + moveB[baseB + m];
      if (table[j] === 255) {
        table[j] = distance;
        queue[tail++] = j;
      }
    }
  }
  return table;
}

export interface SolverTables {
  twistMove: Uint16Array;
  flipMove: Uint16Array;
  sliceMove: Uint16Array;
  cpMove: Uint16Array;
  epMove: Uint16Array;
  spMove: Uint16Array;
  combMove: Uint16Array;
  permInverse: Uint16Array;
  permInverseComb: Uint8Array;
  sliceTwistPrune: Uint8Array;
  sliceFlipPrune: Uint8Array;
  twistFlipPrune: Uint8Array;
  cpMpPrune: Uint8Array;
  epCombPrune: Uint8Array;
}

let cached: SolverTables | null = null;

export function buildTables(): SolverTables {
  if (cached !== null) return cached;
  const phase1Moves = Array.from({ length: 18 }, (_, m) => m);
  const twistMove = buildMoveTable(N_TWIST, 'twist', phase1Moves);
  const flipMove = buildMoveTable(N_FLIP, 'flip', phase1Moves);
  const sliceMove = buildMoveTable(N_SLICE, 'slice', phase1Moves);
  const cpMove = buildMoveTable(N_PERM8, 'cp', MOVES2);
  const epMove = buildMoveTable(N_PERM8, 'ep', MOVES2);
  const spMove = buildMoveTable(N_MPERM, 'sp', MOVES2);
  const combMove = buildMoveTable(N_COMB, 'comb', MOVES2);

  const sliceTwistPrune = buildProductPruning(N_TWIST, N_SLICE, twistMove, sliceMove, phase1Moves);
  const sliceFlipPrune = buildProductPruning(N_FLIP, N_SLICE, flipMove, sliceMove, phase1Moves);
  const twistFlipPrune = buildProductPruning(N_TWIST, N_FLIP, twistMove, flipMove, phase1Moves);
  const cpMpPrune = buildProductPruning(N_PERM8, N_MPERM, cpMove, spMove, MOVES2);
  const epCombPrune = buildProductPruning(N_PERM8, N_COMB, epMove, combMove, MOVES2);

  const permInverse = new Uint16Array(N_PERM8);
  const permInverseComb = new Uint8Array(N_PERM8);
  for (let x = 0; x < N_PERM8; x++) {
    const p = permutationByIndex(8, x);
    const inv = new Array<number>(8);
    for (let i = 0; i < 8; i++) inv[p[i]] = i;
    permInverse[x] = permutationIndex(inv, 8);
    const selected = new Array<boolean>(8);
    for (let i = 0; i < 8; i++) selected[i] = inv[i] < 4;
    permInverseComb[x] = combinationIndex(selected);
  }

  cached = {
    twistMove,
    flipMove,
    sliceMove,
    cpMove,
    epMove,
    spMove,
    combMove,
    permInverse,
    permInverseComb,
    sliceTwistPrune,
    sliceFlipPrune,
    twistFlipPrune,
    cpMpPrune,
    epCombPrune,
  };
  return cached;
}
