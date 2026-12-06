import { CubieCube, MOVE_CUBES, multiplyCubes } from './cube.ts';
import type { SolverTables } from './tables.ts';
import {
  IN_MOVESET2,
  MOVES2,
  N_COMB,
  N_FLIP,
  N_MPERM,
  N_SLICE,
  buildTables,
  cornerCombOf,
  cornerPermOf,
  flipOf,
  sliceOf,
  slicePermOf,
  twistOf,
  udEdgePermOf,
} from './tables.ts';

export interface SearchInput {
  cube: CubieCube;
  label: number;
  premoves?: number[];
}

export interface SearchResult {
  moves: number[] | null;
  label: number;
  probes: number;
  nodes: number;
}

interface OrientedState {
  cube: CubieCube;
  label: number;
  premoves: number[];
  extra: number;
  flip: number;
  twist: number;
  slice: number;
}

const NEXT_FACES = Array.from({ length: 7 }, (_, last) => {
  const out: number[] = [];
  for (let face = 0; face < 6; face++) {
    if (last !== 6 && (face === last || face === last - 3)) continue;
    out.push(face);
  }
  return out;
});

const NEXT_PHASE2 = Array.from({ length: 7 }, (_, last) => {
  const out: number[] = [];
  for (const m of MOVES2) {
    const face = (m / 3) | 0;
    if (last !== 6 && (face === last || face === last - 3)) continue;
    out.push(m);
  }
  return out;
});

export class TwoPhaseSearch {
  private tables: SolverTables;
  private states: OrientedState[] = [];
  private movePath = new Int32Array(40);
  private phase2Path = new Int32Array(40);
  private chain: CubieCube[] = [];
  private best: number[] | null = null;
  private bestLabel = -1;
  private solLen: number;
  private probes = 0;
  private lastImproveProbe = 0;
  private nodes = 0;
  private stopped = false;
  private readonly probeMax: number;
  private readonly probeMin: number;
  private readonly nodeMax: number;
  private readonly targetLength: number;

  constructor(inputs: SearchInput[], maxDepth = 21, probeMax = 100000, probeMin = 0, nodeMax = Infinity, targetLength = 0) {
    this.tables = buildTables();
    this.solLen = maxDepth + 1;
    this.probeMax = probeMax;
    this.probeMin = Math.min(probeMin, probeMax);
    this.nodeMax = nodeMax;
    this.targetLength = targetLength;
    for (const input of inputs) {
      const premoves = input.premoves ?? [];
      this.states.push({
        cube: input.cube,
        label: input.label,
        premoves,
        extra: premoves.length,
        flip: flipOf(input.cube),
        twist: twistOf(input.cube),
        slice: sliceOf(input.cube),
      });
    }
    for (let i = 0; i < 32; i++) this.chain.push(new CubieCube());
  }

  result(): SearchResult {
    return { moves: this.best, label: this.bestLabel, probes: this.probes, nodes: this.nodes };
  }

  private countNode(): boolean {
    this.nodes++;
    if (this.nodes > this.nodeMax) {
      this.stopped = true;
      return true;
    }
    return false;
  }

  private phase1Distance(flip: number, twist: number, slice: number): number {
    const t = this.tables;
    return Math.max(
      t.sliceTwistPrune[twist * N_SLICE + slice],
      t.sliceFlipPrune[flip * N_SLICE + slice],
      t.twistFlipPrune[twist * N_FLIP + flip],
    );
  }

  private phase2Distance(cp: number, ep: number, sp: number, comb: number): number {
    const t = this.tables;
    return Math.max(
      t.cpMpPrune[cp * N_MPERM + sp],
      t.epCombPrune[ep * N_COMB + comb],
      t.epCombPrune[t.permInverse[ep] * N_COMB + t.permInverseComb[cp]],
    );
  }

  private probeLimitReached(): boolean {
    if (this.best !== null && this.best.length <= this.targetLength) return true;
    if (this.best === null) return this.probes >= this.probeMax;
    return this.probes - this.lastImproveProbe >= this.probeMin;
  }

  search(): SearchResult {
    for (let length1 = 0; length1 < this.solLen && !this.stopped; length1++) {
      for (const state of this.states) {
        this.runPhase1(state, length1);
        if (this.stopped) break;
      }
    }
    return this.result();
  }

  private runPhase1(state: OrientedState, depth1: number): void {
    this.chain[0].copyFrom(state.cube);
    const maxDep2 = Math.min(12, this.solLen - depth1 - state.extra - 1);
    if (maxDep2 < 0) return;
    this.phase1(state, 0, depth1, state.flip, state.twist, state.slice, 6, depth1, maxDep2);
  }

  private phase1(
    state: OrientedState,
    depth: number,
    remaining: number,
    flip: number,
    twist: number,
    slice: number,
    lastFace: number,
    depth1: number,
    maxDep2: number,
  ): void {
    if (this.stopped || this.countNode()) return;
    if (remaining === 0) {
      if (
        flip === 0 &&
        twist === 0 &&
        slice === 0 &&
        (depth === 0 || !IN_MOVESET2[this.movePath[depth - 1]])
      ) {
        this.initPhase2(state, depth, maxDep2);
      }
      return;
    }
    if (this.phase1Distance(flip, twist, slice) > remaining) return;
    for (const face of NEXT_FACES[lastFace]) {
      for (let power = 0; power < 3; power++) {
        const m = face * 3 + power;
        const nextFlip = this.tables.flipMove[flip * 18 + m];
        const nextTwist = this.tables.twistMove[twist * 18 + m];
        const nextSlice = this.tables.sliceMove[slice * 18 + m];
        const lower = this.phase1Distance(nextFlip, nextTwist, nextSlice);
        if (lower >= remaining) continue;
        this.movePath[depth] = m;
        multiplyCubes(this.chain[depth], MOVE_CUBES[m], this.chain[depth + 1]);
        this.phase1(state, depth + 1, remaining - 1, nextFlip, nextTwist, nextSlice, face, depth1, maxDep2);
        if (this.stopped) return;
      }
    }
  }

  private initPhase2(state: OrientedState, depth1: number, maxDep2: number): void {
    if (this.probeLimitReached()) {
      this.stopped = true;
      return;
    }
    this.probes++;
    const end = this.chain[depth1];
    const cp = cornerPermOf(end);
    const ep = udEdgePermOf(end);
    const sp = slicePermOf(end);
    const comb = cornerCombOf(end);
    const lower = this.phase2Distance(cp, ep, sp, comb);
    if (lower > maxDep2) return;
    const lastFace = depth1 === 0 ? 6 : (this.movePath[depth1 - 1] / 3) | 0;
    for (let depth2 = maxDep2; depth2 >= lower; depth2--) {
      const leftOver = this.phase2(depth2, cp, ep, sp, comb, lastFace, 0);
      if (this.stopped) return;
      if (leftOver < 0) return;
      const used = depth2 - leftOver;
      const total = depth1 + used + state.extra;
      if (total < this.solLen) {
        const moves = new Array<number>(total);
        for (let i = 0; i < depth1; i++) moves[i] = this.movePath[i];
        for (let i = 0; i < used; i++) moves[depth1 + i] = this.phase2Path[i];
        for (let i = 0; i < state.extra; i++) moves[depth1 + used + i] = state.premoves[i];
        this.best = moves;
        this.bestLabel = state.label;
        this.solLen = total;
        this.lastImproveProbe = this.probes;
      }
      depth2 = used;
      if (this.probeMin === 0 && this.best !== null) {
        this.stopped = true;
        return;
      }
    }
  }

  private phase2(
    remaining: number,
    cp: number,
    ep: number,
    sp: number,
    comb: number,
    lastFace: number,
    depth: number,
  ): number {
    if (this.stopped || this.countNode()) return -1;
    if (cp === 0 && ep === 0 && sp === 0) return remaining;
    if (remaining === 0) return -1;
    if (this.phase2Distance(cp, ep, sp, comb) > remaining) return -1;
    for (const m of NEXT_PHASE2[lastFace]) {
      const nextCp = this.tables.cpMove[cp * 18 + m];
      const nextEp = this.tables.epMove[ep * 18 + m];
      const nextSp = this.tables.spMove[sp * 18 + m];
      const nextComb = this.tables.combMove[comb * 18 + m];
      const lower = this.phase2Distance(nextCp, nextEp, nextSp, nextComb);
      if (lower >= remaining) continue;
      const ret = this.phase2(remaining - 1, nextCp, nextEp, nextSp, nextComb, (m / 3) | 0, depth + 1);
      if (ret >= 0) {
        this.phase2Path[depth] = m;
        return ret;
      }
      if (this.stopped) return -1;
    }
    return -1;
  }
}

export function solveOrientedSet(inputs: SearchInput[], maxDepth = 21, probeMax = 100000, probeMin = 0, nodeMax = Infinity, targetLength = 0): SearchResult {
  return new TwoPhaseSearch(inputs, maxDepth, probeMax, probeMin, nodeMax, targetLength).search();
}
