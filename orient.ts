import { CubieCube, FACES, invertCube, invertMoves, parseFacelets } from './cube.ts';

type Vec = [number, number, number];
type Mat = number[][];

export interface RotationFrame {
  perm: Uint8Array;
  sigma: Map<string, string>;
  inverseSigma: Map<string, string>;
}

const faceletPosition = (face: string, n: number): Vec => {
  const row = (n / 3) | 0;
  const col = n % 3;
  const a = [-1, 0, 1];
  if (face === 'U') return [a[col], 1, a[row]];
  if (face === 'D') return [a[col], -1, -a[row]];
  if (face === 'F') return [a[col], -a[row], 1];
  if (face === 'B') return [-a[col], -a[row], -1];
  if (face === 'R') return [1, -a[row], -a[col]];
  return [-1, -a[row], a[col]];
};

const faceNormal = (face: string): Vec => {
  if (face === 'U') return [0, 1, 0];
  if (face === 'D') return [0, -1, 0];
  if (face === 'R') return [1, 0, 0];
  if (face === 'L') return [-1, 0, 0];
  if (face === 'F') return [0, 0, 1];
  return [0, 0, -1];
};

const key = (v: Vec) => `${v[0]},${v[1]},${v[2]}`;
const mulMV = (m: Mat, v: Vec): Vec => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
] as Vec;

const mulMM = (a: Mat, b: Mat): Mat => [0, 1, 2].map((r) => [0, 1, 2].map((c) => a[r][0] * b[0][c] + a[r][1] * b[1][c] + a[r][2] * b[2][c]));

function makeFrame(m: Mat): RotationFrame {
  const positions: Vec[] = [];
  const normals: Vec[] = [];
  const pairIndex = new Map<string, number>();
  const faceAtNormal = new Map<string, string>();
  for (const face of FACES) {
    for (let n = 0; n < 9; n++) {
      const i = 9 * FACES.indexOf(face) + n;
      positions[i] = faceletPosition(face, n);
      normals[i] = faceNormal(face);
      pairIndex.set(key(positions[i]) + '|' + key(normals[i]), i);
    }
    faceAtNormal.set(key(faceNormal(face)), face);
  }
  const perm = new Uint8Array(54);
  const sigma = new Map<string, string>();
  const inverseSigma = new Map<string, string>();
  for (let i = 0; i < 54; i++) {
    const j = pairIndex.get(key(mulMV(m, positions[i])) + '|' + key(mulMV(m, normals[i])));
    if (j === undefined) throw new Error('bad rotation frame');
    perm[i] = j;
  }
  for (const face of FACES) {
    const image = faceAtNormal.get(key(mulMV(m, faceNormal(face))));
    if (image === undefined) throw new Error('bad rotated face');
    sigma.set(face, image);
    inverseSigma.set(image, face);
  }
  return { perm, sigma, inverseSigma };
}

const R120: Mat = [
  [0, 0, 1],
  [1, 0, 0],
  [0, 1, 0],
];
const R240 = mulMM(R120, R120);
const R360 = mulMM(R120, R240);

export const URF_FRAMES: readonly RotationFrame[] = [makeFrame(R360), makeFrame(R120), makeFrame(R240)];

export function rotateFacelets(facelets: string, frame: RotationFrame): string {
  const out = new Array<string>(54);
  for (let i = 0; i < 54; i++) out[frame.perm[i]] = frame.sigma.get(facelets[i])!;
  return out.join('');
}

export function mapMovesFromFrame(moves: readonly number[], frame: RotationFrame): number[] {
  return moves.map((m) => FACES.indexOf(frame.inverseSigma.get(FACES[(m / 3) | 0])!) * 3 + (m % 3));
}

export interface OrientedCube {
  cube: CubieCube;
  frame: RotationFrame;
  inverse: boolean;
  axis: number;
}

export function orientCube(facelets: string, axis: number, inverse: boolean): OrientedCube | null {
  const frame = URF_FRAMES[axis];
  const rotated = rotateFacelets(facelets, frame);
  let cube = parseFacelets(rotated);
  if (cube !== null && inverse) cube = invertCube(cube);
  return cube === null ? null : { cube, frame, inverse, axis };
}

export function unorientMoves(moves: readonly number[], oriented: OrientedCube): number[] {
  const forward = oriented.inverse ? invertMoves(moves) : moves.slice();
  return mapMovesFromFrame(forward, oriented.frame);
}
