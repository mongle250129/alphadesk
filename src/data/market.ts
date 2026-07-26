import type { MarketIndex } from "../types";
import { STOCKS, closes, dayChange } from "./stocks";
import { mulberry32, gauss, hashSeed } from "../lib/rng";
import { dailyReturns } from "../lib/indicators";

const N = 180;

function genIndex(seed: number, start: number, driftA: number, volA: number): number[] {
  const rand = mulberry32(seed);
  const d = driftA / 252;
  const v = volA / Math.sqrt(252);
  const out = [start];
  for (let i = 1; i < N; i++) {
    out.push(out[i - 1] * (1 + d + v * gauss(rand)));
  }
  return out;
}

function makeIndex(
  symbol: string,
  name: string,
  nameEn: string,
  region: "KR" | "US",
  start: number,
  driftA: number,
  volA: number
): MarketIndex {
  const series = genIndex(hashSeed(symbol), start, driftA, volA);
  return { symbol, name, nameEn, region, value: series[series.length - 1], series };
}

export const INDICES: MarketIndex[] = [
  makeIndex("KOSPI", "코스피", "KOSPI", "KR", 2560, 0.12, 0.16),
  makeIndex("KOSDAQ", "코스닥", "KOSDAQ", "KR", 745, 0.04, 0.22),
  makeIndex("SPX", "S&P 500", "S&P 500", "US", 5210, 0.18, 0.13),
  makeIndex("IXIC", "나스닥", "NASDAQ", "US", 16480, 0.24, 0.18),
];

export function indexChange(ix: MarketIndex): number {
  const n = ix.series.length;
  return (ix.series[n - 1] / ix.series[n - 2] - 1) * 100;
}

/** Reference "market" daily returns for beta calcs, by region. */
export const marketReturns = {
  KR: dailyReturns(INDICES[0].series),
  US: dailyReturns(INDICES[2].series),
};

export interface SectorPerf {
  sector: string;
  change: number;
  weight: number;
  color: string;
}

export function sectorPerformance(): SectorPerf[] {
  const map = new Map<string, { sum: number; n: number; cap: number; color: string }>();
  for (const s of STOCKS) {
    const ch = dayChange(s);
    const capUsd = s.currency === "KRW" ? s.fundamentals.marketCap / 1350 : s.fundamentals.marketCap;
    const e = map.get(s.sector) ?? { sum: 0, n: 0, cap: 0, color: s.color };
    e.sum += ch;
    e.n += 1;
    e.cap += capUsd;
    map.set(s.sector, e);
  }
  const total = [...map.values()].reduce((a, b) => a + b.cap, 0);
  return [...map.entries()]
    .map(([sector, e]) => ({
      sector,
      change: e.sum / e.n,
      weight: (e.cap / total) * 100,
      color: e.color,
    }))
    .sort((a, b) => b.weight - a.weight);
}

/** Top movers across the tracked universe. */
export function movers(): { up: typeof STOCKS; down: typeof STOCKS } {
  const sorted = [...STOCKS].sort((a, b) => dayChange(b) - dayChange(a));
  return { up: sorted.slice(0, 3), down: sorted.slice(-3).reverse() };
}

/** Breadth: advancers vs decliners. */
export function breadth(): { adv: number; dec: number; flat: number } {
  let adv = 0;
  let dec = 0;
  let flat = 0;
  for (const s of STOCKS) {
    const c = dayChange(s);
    if (c > 0.05) adv++;
    else if (c < -0.05) dec++;
    else flat++;
  }
  return { adv, dec, flat };
}

export { closes };
