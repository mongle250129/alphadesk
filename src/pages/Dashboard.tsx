import { useApp } from "../store";
import { Card, Delta } from "../components/ui";
import { Sparkline, BarsH, Donut } from "../components/charts";
import { INDICES, indexChange, sectorPerformance, movers, breadth } from "../data/market";
import { STOCKS, dayChange, windowChange, closes } from "../data/stocks";
import { fmtPrice, fmtPct, fmtCap, deltaClass } from "../lib/format";
import type { Stock } from "../types";

function IndexCard({ ix }: { ix: (typeof INDICES)[number] }) {
  const ch = indexChange(ix);
  const cls = deltaClass(ch);
  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span className="chip sm">{ix.region}</span>
        <span style={{ fontWeight: 600, fontSize: 13 }}>{ix.name}</span>
        <span className="grow" style={{ flex: 1 }} />
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginTop: 10 }}>
        <div className="tnum" style={{ fontSize: 22, fontWeight: 650 }}>
          {ix.value.toLocaleString("en-US", { maximumFractionDigits: 2 })}
        </div>
        <div style={{ paddingBottom: 3 }}>
          <Delta value={ch} />
        </div>
      </div>
      <div style={{ marginTop: 10 }}>
        <Sparkline
          data={ix.series}
          full
          width={300}
          height={40}
          color={cls === "up" ? "#12c04a" : cls === "down" ? "#f0555a" : "#898781"}
        />
      </div>
    </div>
  );
}

function WatchRow({ s, onClick }: { s: Stock; onClick: () => void }) {
  const day = dayChange(s);
  const last = s.bars[s.bars.length - 1].c;
  return (
    <tr onClick={onClick}>
      <td>
        <div className="tick">
          <div className="logo" style={{ background: s.logoBg }}>
            {s.nameEn.slice(0, 1)}
          </div>
          <div>
            <div className="sym">{s.name}</div>
            <div className="nm">
              {s.symbol} · {s.sector}
            </div>
          </div>
        </div>
      </td>
      <td>{fmtPrice(last, s.currency)}</td>
      <td>
        <Delta value={day} />
      </td>
      <td className={deltaClass(windowChange(s, 20)) === "up" ? "up-t" : "down-t"}>
        {fmtPct(windowChange(s, 20), 1, true)}
      </td>
      <td className="muted">{fmtCap(s.fundamentals.marketCap, s.currency)}</td>
      <td style={{ width: 96 }}>
        <Sparkline data={closes(s).slice(-40)} width={90} height={26} />
      </td>
    </tr>
  );
}

export default function Dashboard() {
  const { navigate } = useApp();
  const sectors = sectorPerformance();
  const mv = movers();
  const b = breadth();

  const sorted = [...STOCKS].sort((a, c) => dayChange(c) - dayChange(a));

  return (
    <div className="fade-up">
      <div className="grid g-4">
        {INDICES.map((ix) => (
          <IndexCard key={ix.symbol} ix={ix} />
        ))}
      </div>

      <div className="grid g-3" style={{ marginTop: 16 }}>
        <Card title="시장 폭" sub="Breadth · 추적 유니버스">
          <Donut
            size={168}
            thickness={22}
            centerLabel="상승 / 하락"
            centerValue={`${b.adv}:${b.dec}`}
            segments={[
              { label: "상승", value: b.adv, color: "#12c04a" },
              { label: "하락", value: b.dec, color: "#f0555a" },
              { label: "보합", value: Math.max(b.flat, 0.2), color: "#625f58" },
            ]}
          />
        </Card>

        <Card title="섹터 등락률" sub="전일 대비 평균">
          <BarsH
            signed
            items={sectors.map((s) => ({
              label: s.sector,
              value: s.change,
              sub: `비중 ${s.weight.toFixed(0)}%`,
            }))}
            fmt={(v) => fmtPct(v, 1, true)}
          />
        </Card>

        <Card title="특징주" sub="Top movers">
          <div className="muted" style={{ fontSize: 11, marginBottom: 6 }}>상승</div>
          <BarsH
            items={mv.up.map((s) => ({ label: s.name, value: dayChange(s), color: "#12c04a" }))}
            fmt={(v) => fmtPct(v, 2, true)}
            height={30}
          />
          <div className="muted" style={{ fontSize: 11, margin: "12px 0 6px" }}>하락</div>
          <BarsH
            items={mv.down.map((s) => ({ label: s.name, value: dayChange(s), color: "#f0555a" }))}
            fmt={(v) => fmtPct(v, 2, true)}
            height={30}
          />
        </Card>
      </div>

      <Card
        title="관심 종목"
        sub="Watchlist · 행 클릭 시 분석"
        right={
          <span className="chip sm">
            <span className="live-dot" /> {STOCKS.length}개 추적
          </span>
        }
        pad={false}
        className="fade-up"
      >
        <div style={{ overflowX: "auto", marginTop: 4 }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>종목</th>
                <th>현재가</th>
                <th>전일대비</th>
                <th>20일</th>
                <th>시가총액</th>
                <th>추이(40D)</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((s) => (
                <WatchRow key={s.symbol} s={s} onClick={() => navigate({ page: "stock", symbol: s.symbol })} />
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
