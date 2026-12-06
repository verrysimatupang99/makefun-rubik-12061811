export const FACES = 'URFDLB';

const [URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB] = [0, 1, 2, 3, 4, 5, 6, 7];
const [UR, UF, UL, UB, DR, DF, DL, DB, FR, FL, BL, BR] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const facelet = (face: string, n: number) => 9 * FACES.indexOf(face) + n - 1;

const CORNER_FACELET = [
  [facelet('U', 9), facelet('R', 1), facelet('F', 3)],
  [facelet('U', 7), facelet('F', 1), facelet('L', 3)],
  [facelet('U', 1), facelet('L', 1), facelet('B', 3)],
  [facelet('U', 3), facelet('B', 1), facelet('R', 3)],
  [facelet('D', 3), facelet('F', 9), facelet('R', 7)],
  [facelet('D', 1), facelet('L', 9), facelet('F', 7)],
  [facelet('D', 7), facelet('B', 9), facelet('L', 7)],
  [facelet('D', 9), facelet('R', 9), facelet('B', 7)],
];

const EDGE_FACELET = [
  [facelet('U', 6), facelet('R', 2)],
  [facelet('U', 8), facelet('F', 2)],
  [facelet('U', 4), facelet('L', 2)],
  [facelet('U', 2), facelet('B', 2)],
  [facelet('D', 6), facelet('R', 8)],
  [facelet('D', 2), facelet('F', 8)],
  [facelet('D', 4), facelet('L', 8)],
  [facelet('D', 8), facelet('B', 8)],
  [facelet('F', 6), facelet('R', 4)],
  [facelet('F', 4), facelet('L', 6)],
  [facelet('B', 6), facelet('L', 4)],
  [facelet('B', 4), facelet('R', 6)],
];

const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

export interface Turn {
  cp: readonly number[];
  co: readonly number[];
  ep: readonly number[];
  eo: readonly number[];
}

export const BASIC_TURNS: readonly Turn[] = Object.freeze([
  { cp: [UBR, URF, UFL, ULB, DFR, DLF, DBL, DRB], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [UB, UR, UF, UL, DR, DF, DL, DB, FR, FL, BL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [DFR, UFL, ULB, URF, DRB, DLF, DBL, UBR], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [FR, UF, UL, UB, BR, DF, DL, DB, DR, FL, BL, UR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [UFL, DLF, ULB, UBR, URF, DFR, DBL, DRB], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [UR, FL, UL, UB, DR, FR, DL, DB, UF, DF, BL, BR], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [URF, UFL, ULB, UBR, DLF, DBL, DRB, DFR], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [UR, UF, UL, UB, DF, DL, DB, DR, FR, FL, BL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [URF, ULB, DBL, UBR, DFR, UFL, DLF, DRB], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [UR, UF, BL, UB, DR, DF, FL, DB, FR, UL, DL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [URF, UFL, UBR, DRB, DFR, DLF, ULB, DBL], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [UR, UF, UL, BR, DR, DF, DL, BL, FR, FL, UB, DB], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
]);

export class CubieCube {
  cp = Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7]);
  co = new Uint8Array(8);
  ep = Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  eo = new Uint8Array(12);

  clone(): CubieCube {
    const c = new CubieCube();
    c.cp.set(this.cp);
    c.co.set(this.co);
    c.ep.set(this.ep);
    c.eo.set(this.eo);
    return c;
  }

  copyFrom(c: CubieCube): void {
    this.cp.set(c.cp);
    this.co.set(c.co);
    this.ep.set(c.ep);
    this.eo.set(c.eo);
  }

  multiplyInto(m: CubieCube | Turn, out: CubieCube): void {
    for (let i = 0; i < 8; i++) {
      const from = m.cp[i];
      out.cp[i] = this.cp[from];
      out.co[i] = (this.co[from] + m.co[i]) % 3;
    }
    for (let i = 0; i < 12; i++) {
      const from = m.ep[i];
      out.ep[i] = this.ep[from];
      out.eo[i] = (this.eo[from] + m.eo[i]) & 1;
    }
  }

  turn(m: number): this {
    const move = MOVE_CUBES[m];
    const out = SCRATCH_CUBE;
    this.multiplyInto(move, out);
    this.copyFrom(out);
    return this;
  }

  apply(moves: ArrayLike<number>): this {
    for (let i = 0; i < moves.length; i++) this.turn(moves[i]);
    return this;
  }

  isSolved(): boolean {
    for (let i = 0; i < 8; i++) if (this.cp[i] !== i || this.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (this.ep[i] !== i || this.eo[i] !== 0) return false;
    return true;
  }

  toFacelets(): string {
    const out = new Array<string>(54);
    for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
    for (let i = 0; i < 8; i++) {
      for (let n = 0; n < 3; n++) out[CORNER_FACELET[i][(n + this.co[i]) % 3]] = CORNER_COLOR[this.cp[i]][n];
    }
    for (let i = 0; i < 12; i++) {
      for (let n = 0; n < 2; n++) out[EDGE_FACELET[i][(n + this.eo[i]) & 1]] = EDGE_COLOR[this.ep[i]][n];
    }
    return out.join('');
  }
}

const SCRATCH_CUBE = new CubieCube();

function makeMoveCubes(): CubieCube[] {
  const moves: CubieCube[] = [];
  for (let face = 0; face < 6; face++) {
    const basic = BASIC_TURNS[face];
    for (let power = 0; power < 3; power++) {
      const c = new CubieCube();
      for (let k = 0; k <= power; k++) {
        const out = new CubieCube();
        c.multiplyInto(basic, out);
        c.copyFrom(out);
      }
      moves.push(c);
    }
  }
  return moves;
}

export const MOVE_CUBES = makeMoveCubes();

export function multiplyCubes(a: CubieCube, b: CubieCube, out: CubieCube): void {
  a.multiplyInto(b, out);
}

export function leftMultiplyMove(m: number, c: CubieCube): CubieCube {
  const out = new CubieCube();
  MOVE_CUBES[m].multiplyInto(c, out);
  return out;
}

export function invertCube(c: CubieCube): CubieCube {
  const inv = new CubieCube();
  for (let i = 0; i < 8; i++) {
    inv.cp[c.cp[i]] = i;
    inv.co[c.cp[i]] = (3 - c.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[c.ep[i]] = i;
    inv.eo[c.ep[i]] = (2 - c.eo[i]) & 1;
  }
  return inv;
}

export function invertMoves(moves: readonly number[]): number[] {
  const out = new Array<number>(moves.length);
  for (let i = 0; i < moves.length; i++) {
    const m = moves[moves.length - 1 - i];
    out[i] = ((m / 3) | 0) * 3 + (2 - (m % 3));
  }
  return out;
}

export function parseFacelets(text: string): CubieCube | null {
  const s = text.trim();
  if (!/^[URFDLB]{54}$/.test(s)) return null;
  for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
  const c = new CubieCube();
  const corners = new Set<number>();
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    while (ori < 3 && s[CORNER_FACELET[i][ori]] !== 'U' && s[CORNER_FACELET[i][ori]] !== 'D') ori++;
    if (ori === 3) return null;
    const a = s[CORNER_FACELET[i][ori]];
    const b = s[CORNER_FACELET[i][(ori + 1) % 3]];
    const d = s[CORNER_FACELET[i][(ori + 2) % 3]];
    let piece = -1;
    for (let j = 0; j < 8; j++) if (CORNER_COLOR[j][0] === a && CORNER_COLOR[j][1] === b && CORNER_COLOR[j][2] === d) piece = j;
    if (piece < 0 || corners.has(piece)) return null;
    corners.add(piece);
    c.cp[i] = piece;
    c.co[i] = ori;
  }
  const edges = new Set<number>();
  for (let i = 0; i < 12; i++) {
    const a = s[EDGE_FACELET[i][0]];
    const b = s[EDGE_FACELET[i][1]];
    let piece = -1;
    let ori = 0;
    for (let j = 0; j < 12; j++) {
      if (EDGE_COLOR[j][0] === a && EDGE_COLOR[j][1] === b) { piece = j; ori = 0; break; }
      if (EDGE_COLOR[j][0] === b && EDGE_COLOR[j][1] === a) { piece = j; ori = 1; break; }
    }
    if (piece < 0 || edges.has(piece)) return null;
    edges.add(piece);
    c.ep[i] = piece;
    c.eo[i] = ori;
  }
  return c.toFacelets() === s ? c : null;
}

export const moveName = (m: number) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];

export function formatMoves(moves: readonly number[]): string {
  return moves.map(moveName).join(' ');
}
