import { useState } from "react";
import { useApp } from "../store";
import { Card, StatTile } from "../components/ui";
import Icon from "../components/icons";
import { AreaChart, CandleChart } from "../components/charts";
import { STOCKS, bySymbol, closes } from "../data/stocks";
import { smaCrossover } from "../lib/backtest";
import { sma } from "../lib/indicators";
import { fmtPct, fmtNum, deltaClass } from "../lib/format";

const FAST = [5, 10, 20];
const SLOW = [20, 60, 120];

export default function Backtest() {
  const { navigate } = useApp();
  const [symbol, setSymbol] = useState("005930");
  const [fast, setFast] = useState(20);
  const [slow, setSlow] = useState(60);

  const stock = bySymbol(symbol);
  const res = smaCrossover(stock, fast, slow);
  const beat = res.totalReturn - res.buyHoldReturn;

  const cAll = closes(stock);
  const sma20 = sma(cAll, fast);
  const sma60 = sma(cAll, slow);
  const vfmt = (v: number) => (stock.currency === "KRW" ? fmtNum(Math.round(v)) : v.toFixed(2));

  return (
    <div className="fade-up">
      <Card>
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
          <div>
            <div className="muted" style={{ fontSize: 11, marginBottom: 6 }}>전략</div>
            <div className="chip" style={{ borderColor: "var(--accent)", background: "rgba(57,135,229,.12)", color: "#fff" }}>
              <Icon name="scale" size={14} /> SMA 골든/데드크로스
            </div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 11, marginBottom: 6 }}>종목</div>
            <select
              className="input"
              style={{ fontFamily: "var(--sans)", width: "auto", minWidth: 150 }}
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
            >
              {STOCKS.map((s) => (
                <option key={s.symbol} value={s.symbol}>
                  {s.name} ({s.symbol})
                </option>
              ))}
            </select>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 11, marginBottom: 6 }}>단기 SMA</div>
            <div className="seg">
              {FAST.map((f) => (
                <button key={f} className={fast === f ? "active" : ""} onClick={() => setFast(f)}>
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 11, marginBottom: 6 }}>장기 SMA</div>
            <div className="seg">
              {SLOW.map((s) => (
                <button key={s} className={slow === s ? "active" : ""} onClick={() => setSlow(s)} disabled={s <= fast}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <span style={{ flex: 1 }} />
          <div style={{ textAlign: "right" }}>
            <div className="muted" style={{ fontSize: 11 }}>vs 단순보유</div>
            <div className={`tnum ${deltaClass(beat) === "up" ? "up-t" : "down-t"}`} style={{ fontSize: 20, fontWeight: 700 }}>
              {fmtPct(beat, 1, true)}p
            </div>
          </div>
        </div>
        <div className="muted" style={{ fontSize: 12, marginTop: 12, lineHeight: 1.5 }}>
          단기 SMA가 장기 SMA를 상향 돌파(골든크로스)하면 매수, 하향 돌파(데드크로스)하면 청산하는 롱온리 전략입니다.
          거래비용·슬리피지는 미반영이며 결과는 시뮬레이션 데이터 기준입니다.
        </div>
      </Card>

      <div className="grid g-4" style={{ marginTop: 16 }}>
        <StatTile label="전략 수익률" value={<span className={deltaClass(res.totalReturn) === "up" ? "up-t" : "down-t"}>{fmtPct(res.totalReturn, 1, true)}</span>} foot={`CAGR ${fmtPct(res.cagr, 1, true)}`} accent="#3987e5" />
        <StatTile label="단순보유 수익률" value={<span className={deltaClass(res.buyHoldReturn) === "up" ? "up-t" : "down-t"}>{fmtPct(res.buyHoldReturn, 1, true)}</span>} foot="Buy & Hold" accent="#898781" />
        <StatTile label="최대낙폭" value={`${res.mdd.toFixed(1)}%`} foot={`샤프 ${res.sharpe.toFixed(2)}`} accent="#f0555a" />
        <StatTile label="승률 / 매매" value={`${res.winRate.toFixed(0)}% · ${res.trades}회`} foot={`시장노출 ${res.exposure.toFixed(0)}%`} accent="#c98500" />
      </div>

      <Card title="누적 성과" sub="시작 지수 100 · 전략 vs 단순보유" style={{ marginTop: 16 }} className="fade-up">
        <AreaChart
          data={res.equity}
          height={300}
          valueFmt={(v) => v.toFixed(1)}
          baselineFirst
          label={(i) => `Day ${i + 1}`}
          overlays={[{ values: res.buyHold, color: "#898781", name: "단순보유" }]}
        />
      </Card>

      <Card
        title="시그널 차트"
        sub={`${stock.name} · SMA ${fast} / ${slow} · 매수 ${res.signals.filter((s) => s.type === "buy").length} · 청산 ${res.signals.filter((s) => s.type === "sell").length}`}
        className="fade-up"
        right={
          <button className="btn ghost sm" onClick={() => navigate({ page: "stock", symbol })}>
            종목 분석 <Icon name="external" size={13} />
          </button>
        }
      >
        <CandleChart
          bars={stock.bars}
          height={300}
          valueFmt={vfmt}
          label={(i) => `Day ${i + 1}`}
          overlays={[
            { values: sma20, color: "#3987e5", name: `SMA ${fast}` },
            { values: sma60, color: "#c98500", name: `SMA ${slow}` },
          ]}
        />
      </Card>
    </div>
  );
}
