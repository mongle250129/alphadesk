import type { Holding, Stock } from "../types";
import { bySymbol } from "./stocks";

/** A demo model portfolio. avgCost is in each stock's native currency. */
export const HOLDINGS: Holding[] = [
  { symbol: "005930", shares: 420, avgCost: 71200 },
  { symbol: "000660", shares: 60, avgCost: 152000 },
  { symbol: "005380", shares: 40, avgCost: 205000 },
  { symbol: "NVDA", shares: 180, avgCost: 98.4 },
  { symbol: "MSFT", shares: 55, avgCost: 372.0 },
  { symbol: "AAPL", shares: 70, avgCost: 189.5 },
  { symbol: "373220", shares: 18, avgCost: 428000 },
];

export const CASH_KRW = 12_400_000;
/** FX for converting USD legs into the KRW base currency of the portfolio. */
export const USDKRW = 1350;

export interface Position {
  stock: Stock;
  shares: number;
  avgCost: number;
  last: number;
  costValueKRW: number;
  marketValueKRW: number;
  plKRW: number;
  plPct: number;
  dayPct: number;
}

export function positions(): Position[] {
  return HOLDINGS.map((h) => {
    const stock = bySymbol(h.symbol);
    const bars = stock.bars;
    const last = bars[bars.length - 1].c;
    const prev = bars[bars.length - 2].c;
    const fx = stock.currency === "USD" ? USDKRW : 1;
    const costValueKRW = h.shares * h.avgCost * fx;
    const marketValueKRW = h.shares * last * fx;
    return {
      stock,
      shares: h.shares,
      avgCost: h.avgCost,
      last,
      costValueKRW,
      marketValueKRW,
      plKRW: marketValueKRW - costValueKRW,
      plPct: (last / h.avgCost - 1) * 100,
      dayPct: (last / prev - 1) * 100,
    };
  });
}
