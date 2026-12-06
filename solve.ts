import { leftMultiplyMove, parseFacelets } from './cube.ts';
import { orientCube, unorientMoves } from './orient.ts';
import { solveOrientedSet } from './solver.ts';
import type { SearchResult } from './solver.ts';

export interface SolveReport {
  moves: number[] | null;
  probes: number;
  nodes: number;
  label: number;
}

export function solveFacelets(facelets: string, probeMax = 100000, probeMin = 0, maxDepth = 21, nodeMax = Infinity, singlePremoves = false, targetLength = 0): SolveReport {
  const inputs = [];
  for (const inverse of [false, true]) {
    for (let axis = 0; axis < 3; axis++) {
      const oriented = orientCube(facelets, axis, inverse);
      if (oriented === null) throw new Error('cube.txt names no cube');
      const label = (inverse ? 3 : 0) + axis;
      inputs.push({ cube: oriented.cube, label, premoves: [] });
      if (singlePremoves) {
        for (let p = 0; p < 18; p++) inputs.push({ cube: leftMultiplyMove(p, oriented.cube), label, premoves: [p] });
      }
    }
  }
  const result: SearchResult = solveOrientedSet(inputs, maxDepth, probeMax, probeMin, nodeMax, targetLength);
  if (result.moves === null) return { moves: null, probes: result.probes, nodes: result.nodes, label: result.label };
  const inverse = result.label >= 3;
  const axis = result.label % 3;
  const oriented = orientCube(facelets, axis, inverse);
  if (oriented === null) throw new Error('cube.txt names no cube');
  return {
    moves: unorientMoves(result.moves, oriented),
    probes: result.probes,
    nodes: result.nodes,
    label: result.label,
  };
}

export function solveCubeText(facelets: string, probeMax = 100000, probeMin = 0, maxDepth = 21, nodeMax = Infinity): SolveReport {
  if (parseFacelets(facelets) === null) throw new Error('cube.txt names no cube');
  return solveFacelets(facelets, probeMax, probeMin, maxDepth, nodeMax);
}
