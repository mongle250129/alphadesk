export type Market = "KOSPI" | "KOSDAQ" | "NASDAQ" | "NYSE";
export type Currency = "KRW" | "USD";

export interface Bar {
  /** day index, 0 = oldest */
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export interface Fundamentals {
  marketCap: number; // in currency units
  per: number;
  pbr: number;
  roe: number; // %
  dividendYield: number; // %
  eps: number;
  beta: number;
  high52: number;
  low52: number;
}

export interface Stock {
  symbol: string;
  name: string;
  nameEn: string;
  market: Market;
  currency: Currency;
  sector: string;
  color: string;
  logoBg: string;
  about: string;
  bars: Bar[];
  fundamentals: Fundamentals;
  /** AI consensus, precomputed for the demo verdict */
  consensus: {
    rating: "매수" | "비중확대" | "중립" | "비중축소" | "매도";
    target: number;
    conviction: number; // 0-100
  };
}

export interface MarketIndex {
  symbol: string;
  name: string;
  nameEn: string;
  region: "KR" | "US";
  value: number;
  series: number[];
}

export interface Holding {
  symbol: string;
  shares: number;
  avgCost: number;
}

export interface Route {
  page: "dashboard" | "stock" | "desk" | "portfolio" | "backtest";
  symbol?: string;
}
