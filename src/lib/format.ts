import type { Currency } from "../types";

export function fmtNum(n: number, digits = 0): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** Price with currency-appropriate formatting. */
export function fmtPrice(n: number, cur: Currency): string {
  if (cur === "KRW") {
    return "₩" + fmtNum(Math.round(n));
  }
  return "$" + fmtNum(n, n >= 100 ? 2 : 2);
}

export function fmtPct(n: number, digits = 2, sign = false): string {
  const s = n.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return (sign && n > 0 ? "+" : "") + s + "%";
}

export function fmtSigned(n: number, digits = 2): string {
  return (n > 0 ? "+" : "") + fmtNum(n, digits);
}

/** Compact market-cap: ₩412.8조 / $2.94T style. */
export function fmtCap(n: number, cur: Currency): string {
  if (cur === "KRW") {
    if (n >= 1e12) return "₩" + (n / 1e12).toFixed(1) + "조";
    if (n >= 1e8) return "₩" + (n / 1e8).toFixed(0) + "억";
    return "₩" + fmtNum(n);
  }
  if (n >= 1e12) return "$" + (n / 1e12).toFixed(2) + "T";
  if (n >= 1e9) return "$" + (n / 1e9).toFixed(1) + "B";
  if (n >= 1e6) return "$" + (n / 1e6).toFixed(1) + "M";
  return "$" + fmtNum(n);
}

export function fmtVol(n: number): string {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return fmtNum(n);
}

export function deltaClass(n: number): "up" | "down" | "flat" {
  if (n > 0.0001) return "up";
  if (n < -0.0001) return "down";
  return "flat";
}
