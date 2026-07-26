import type { Stock } from "../types";
import { sma, maxDrawdown, sharpe, dailyReturns } from "./indicators";

export interface BacktestResult {
  equity: number[]; // strategy equity curve (start = 100)
  buyHold: number[]; // buy & hold curve (start = 100)
  signals: { t: number; type: "buy" | "sell" }[];
  totalReturn: number; // %
  buyHoldReturn: number; // %
  cagr: number; // %
  mdd: number; // %
  sharpe: number;
  trades: number;
  winRate: number; // %
  exposure: number; // % of days in market
}

/**
 * Simple long-only SMA crossover backtest.
 * Go long when fast SMA crosses above slow SMA; flat when it crosses below.
 */
export function smaCrossover(stock: Stock, fast: number, slow: number): BacktestResult {
  const prices = stock.bars.map((b) => b.c);
  const f = sma(prices, fast);
  const s = sma(prices, slow);

  let inMarket = false;
  let equity = 100;
  let bh = 100;
  const equityCurve: number[] = [];
  const bhCurve: number[] = [];
  const signals: BacktestResult["signals"] = [];
  let daysIn = 0;
  let trades = 0;
  let wins = 0;
  let entryPrice = 0;

  for (let i = 1; i < prices.length; i++) {
    const ret = prices[i] / prices[i - 1] - 1;
    bh *= 1 + ret;

    // apply position return earned over this day (position decided yesterday)
    if (inMarket) {
      equity *= 1 + ret;
      daysIn++;
    }
    equityCurve.push(equity);
    bhCurve.push(bh);

    const fPrev = f[i - 1];
    const sPrev = s[i - 1];
    const fNow = f[i];
    const sNow = s[i];
    if (fPrev != null && sPrev != null && fNow != null && sNow != null) {
      const crossUp = fPrev <= sPrev && fNow > sNow;
      const crossDown = fPrev >= sPrev && fNow < sNow;
      if (crossUp && !inMarket) {
        inMarket = true;
        entryPrice = prices[i];
        trades++;
        signals.push({ t: i, type: "buy" });
      } else if (crossDown && inMarket) {
        inMarket = false;
        if (prices[i] > entryPrice) wins++;
        signals.push({ t: i, type: "sell" });
      }
    }
  }
  if (inMarket && prices[prices.length - 1] > entryPrice) wins++;

  const n = prices.length;
  const years = n / 252;
  const totalReturn = equity - 100;
  const cagr = (Math.pow(equity / 100, 1 / years) - 1) * 100;
  const stratRets = dailyReturns([100, ...equityCurve]);

  return {
    equity: [100, ...equityCurve],
    buyHold: [100, ...bhCurve],
    signals,
    totalReturn,
    buyHoldReturn: bh - 100,
    cagr,
    mdd: maxDrawdown([100, ...equityCurve]),
    sharpe: sharpe(stratRets),
    trades,
    winRate: trades ? (wins / trades) * 100 : 0,
    exposure: (daysIn / (n - 1)) * 100,
  };
}
