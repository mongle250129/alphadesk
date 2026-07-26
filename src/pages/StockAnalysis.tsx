import { useState } from "react";
import { useApp } from "../store";
import { Card, Delta } from "../components/ui";
import Icon from "../components/icons";
import { CandleChart, AreaChart, Gauge, BarsH } from "../components/charts";
import { STOCKS, bySymbol, closes, dayChange, windowChange } from "../data/stocks";
import { sma, rsi, annualVol, dailyReturns } from "../lib/indicators";
import { fmtPrice, fmtPct, fmtCap, fmtNum } from "../lib/format";

const RANGES = [
  { key: 60, label: "3M" },
  { key: 120, label: "6M" },
  { key: 180, label: "전체" },
];

export default function StockAnalysis({ symbol }: { symbol: string }) {
  const { navigate } = useApp();
  const s = bySymbol(symbol);
  const [chartType, setChartType] = useState<"candle" | "area">("candle");
  const [range, setRange] = useState(120);

  const cAll = closes(s);
  const last = cAll[cAll.length - 1];
  const day = dayChange(s);
  const f = s.fundamentals;
  const vol = annualVol(dailyReturns(cAll));
  const rsiArr = rsi(cAll, 14);
  const rsiNow = (rsiArr[rsiArr.length - 1] as number) ?? 50;
  const sma20All = sma(cAll, 20);
  const sma60All = sma(cAll, 60);

  const start = Math.max(0, cAll.length - range);
  const barsR = s.bars.slice(start);
  const closesR = cAll.slice(start);
  const sma20 = sma20All.slice(start);
  const sma60 = sma60All.slice(start);

  const dayLabel = (i: number) => `Day ${start + i + 1}/${cAll.length}`;
  const vfmt = (v: number) => (s.currency === "KRW" ? fmtNum(Math.round(v)) : v.toFixed(2));

  const stats: { k: string; v: string; hint?: string }[] = [
    { k: "PER", v: `${f.per.toFixed(1)}x`, hint: "주가수익비율" },
    { k: "PBR", v: `${f.pbr.toFixed(2)}x`, hint: "주가순자산비율" },
    { k: "ROE", v: `${f.roe.toFixed(1)}%`, hint: "자기자본이익률" },
    { k: "배당수익률", v: `${f.dividendYield.toFixed(1)}%` },
    { k: "EPS", v: fmtPrice(f.eps, s.currency) },
    { k: "베타", v: f.beta.toFixed(2) },
    { k: "시가총액", v: fmtCap(f.marketCap, s.currency) },
    { k: "연율 변동성", v: `${vol.toFixed(0)}%` },
    { k: "52주 최고", v: fmtPrice(f.high52, s.currency) },
    { k: "52주 최저", v: fmtPrice(f.low52, s.currency) },
  ];

  return (
    <div className="fade-up">
      {/* symbol switcher */}
      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 12 }}>
        {STOCKS.map((st) => (
          <button
            key={st.symbol}
            className={`chip ${st.symbol === symbol ? "" : ""}`}
            onClick={() => navigate({ page: "stock", symbol: st.symbol })}
            style={{
              flex: "none",
              cursor: "pointer",
              borderColor: st.symbol === symbol ? "var(--accent)" : "var(--border)",
              background: st.symbol === symbol ? "rgba(57,135,229,.15)" : "var(--surface-2)",
              color: st.symbol === symbol ? "#fff" : "var(--ink-2)",
            }}
          >
            <span className="dot" style={{ background: st.color }} />
            {st.name}
          </button>
        ))}
      </div>

      <div className="page-head">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div className="tick">
              <div className="logo" style={{ background: s.logoBg, width: 40, height: 40, fontSize: 16 }}>
                {s.nameEn.slice(0, 1)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" }}>{s.name}</div>
              <div className="muted" style={{ fontSize: 12.5 }}>
                {s.nameEn} · {s.symbol} · {s.market}
              </div>
            </div>
          </div>
        </div>
        <span className="grow" />
        <div style={{ textAlign: "right" }}>
          <div className="tnum" style={{ fontSize: 28, fontWeight: 700 }}>
            {fmtPrice(last, s.currency)}
          </div>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 4 }}>
            <Delta value={day} />
            <span className="muted" style={{ fontSize: 12 }}>
              20D <Delta value={windowChange(s, 20)} arrow={false} /> · 60D <Delta value={windowChange(s, 60)} arrow={false} />
            </span>
          </div>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "1.9fr 1fr", gap: 16 }}>
        <Card
          title="가격 차트"
          sub="SMA 20 · 60"
          right={
            <div style={{ display: "flex", gap: 8 }}>
              <div className="seg">
                <button className={chartType === "candle" ? "active" : ""} onClick={() => setChartType("candle")}>
                  캔들
                </button>
                <button className={chartType === "area" ? "active" : ""} onClick={() => setChartType("area")}>
                  라인
                </button>
              </div>
              <div className="seg">
                {RANGES.map((r) => (
                  <button key={r.key} className={range === r.key ? "active" : ""} onClick={() => setRange(r.key)}>
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          }
        >
          {chartType === "candle" ? (
            <CandleChart
              bars={barsR}
              height={320}
              label={dayLabel}
              valueFmt={vfmt}
              overlays={[
                { values: sma20, color: "#3987e5", name: "SMA 20" },
                { values: sma60, color: "#c98500", name: "SMA 60" },
              ]}
            />
          ) : (
            <AreaChart
              data={closesR}
              height={320}
              label={dayLabel}
              valueFmt={vfmt}
              overlays={[
                { values: sma20, color: "#3987e5", name: "SMA 20" },
                { values: sma60, color: "#c98500", name: "SMA 60" },
              ]}
            />
          )}
        </Card>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Card title="AI 컨센서스" sub="AlphaDesk">
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Gauge value={s.consensus.conviction} label="확신도" color={s.color} suffix="%" size={120} />
              <div style={{ flex: 1 }}>
                <div className="chip" style={{ background: "rgba(57,135,229,.15)", borderColor: "var(--accent)", color: "#fff" }}>
                  {s.consensus.rating}
                </div>
                <div className="muted" style={{ fontSize: 12, marginTop: 10 }}>목표주가</div>
                <div className="tnum" style={{ fontSize: 18, fontWeight: 650 }}>
                  {fmtPrice(s.consensus.target, s.currency)}
                </div>
                <div style={{ marginTop: 4 }}>
                  <Delta value={(s.consensus.target / last - 1) * 100} /> <span className="muted" style={{ fontSize: 11 }}>상방여력</span>
                </div>
              </div>
            </div>
            <button
              className="btn primary"
              style={{ width: "100%", marginTop: 14 }}
              onClick={() => navigate({ page: "desk", symbol: s.symbol })}
            >
              <Icon name="bot" size={16} /> AI 리서치 데스크에서 심층 분석
            </button>
          </Card>

          <Card title="기술적 지표">
            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
              <Gauge
                value={rsiNow}
                label="RSI(14)"
                color={rsiNow > 70 ? "#f0555a" : rsiNow < 30 ? "#12c04a" : "#9085e9"}
                size={116}
              />
              <div style={{ flex: 1 }}>
                <BarsH
                  signed
                  items={[
                    { label: "5일", value: windowChange(s, 5) },
                    { label: "20일", value: windowChange(s, 20) },
                    { label: "60일", value: windowChange(s, 60) },
                  ]}
                  fmt={(v) => fmtPct(v, 1, true)}
                  height={26}
                />
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Card title="주요 지표" sub="Fundamentals" className="fade-up" >
        <div className="grid g-4" style={{ gap: 12 }}>
          {stats.map((st) => (
            <div key={st.k} style={{ padding: "10px 12px", background: "var(--surface-2)", borderRadius: 10, border: "1px solid var(--border)" }}>
              <div className="muted" style={{ fontSize: 11 }}>{st.k}</div>
              <div className="tnum" style={{ fontSize: 16, fontWeight: 600, marginTop: 3 }}>{st.v}</div>
              {st.hint && <div className="muted" style={{ fontSize: 10 }}>{st.hint}</div>}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 16, padding: 14, background: "var(--surface-2)", borderRadius: 10, border: "1px solid var(--border)", fontSize: 13, lineHeight: 1.6, color: "var(--ink-2)" }}>
          <b style={{ color: "#fff" }}>기업 개요</b>
          <div style={{ marginTop: 6 }}>{s.about}</div>
        </div>
      </Card>
    </div>
  );
}
