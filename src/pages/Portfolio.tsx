import { useApp } from "../store";
import { Card, StatTile, Delta } from "../components/ui";
import { AreaChart, Donut, Heatmap, BarsH } from "../components/charts";
import { positions, CASH_KRW, USDKRW } from "../data/portfolio";
import { marketReturns } from "../data/market";
import { fmtNum, fmtPct, fmtPrice, deltaClass } from "../lib/format";
import { dailyReturns, annualVol, sharpe, maxDrawdown, beta, correlation } from "../lib/indicators";

export default function Portfolio() {
  const { navigate } = useApp();
  const pos = positions();
  const nDays = pos[0].stock.bars.length;

  // portfolio value series (KRW base)
  const series: number[] = [];
  for (let t = 0; t < nDays; t++) {
    let v = CASH_KRW;
    for (const p of pos) {
      const fx = p.stock.currency === "USD" ? USDKRW : 1;
      v += p.shares * p.stock.bars[t].c * fx;
    }
    series.push(v);
  }
  const totalValue = series[series.length - 1];
  const startValue = series[0];
  const dayChangePct = (totalValue / series[series.length - 2] - 1) * 100;

  const investedNow = pos.reduce((a, p) => a + p.marketValueKRW, 0);
  const investedCost = pos.reduce((a, p) => a + p.costValueKRW, 0);
  const totalPL = investedNow - investedCost;
  const totalPLpct = (totalPL / investedCost) * 100;

  const rets = dailyReturns(series);
  const vol = annualVol(rets);
  const shp = sharpe(rets);
  const mdd = maxDrawdown(series);
  const bta = beta(rets, marketReturns.KR);

  // allocation donut (by holding, incl. cash)
  const alloc = [
    ...pos
      .map((p) => ({ label: p.stock.name, value: p.marketValueKRW, color: p.stock.color }))
      .sort((a, b) => b.value - a.value),
    { label: "현금", value: CASH_KRW, color: "#625f58" },
  ];

  // sector allocation
  const secMap = new Map<string, { v: number; c: string }>();
  for (const p of pos) {
    const e = secMap.get(p.stock.sector) ?? { v: 0, c: p.stock.color };
    e.v += p.marketValueKRW;
    secMap.set(p.stock.sector, e);
  }
  const secAlloc = [...secMap.entries()]
    .map(([label, e]) => ({ label, value: e.v, color: e.c }))
    .sort((a, b) => b.value - a.value);

  // correlation matrix
  const labels = pos.map((p) => p.stock.name.slice(0, 4));
  const retsByStock = pos.map((p) => dailyReturns(p.stock.bars.map((b) => b.c)));
  const matrix = retsByStock.map((a) => retsByStock.map((b) => correlation(a, b)));

  const kfmt = (v: number) => "₩" + fmtNum(Math.round(v));

  return (
    <div className="fade-up">
      <div className="grid g-4">
        <StatTile label="총 평가금액" value={kfmt(totalValue)} delta={dayChangePct} foot="전일대비" accent="#3987e5" />
        <StatTile
          label="총 손익"
          value={<span className={deltaClass(totalPL) === "up" ? "up-t" : "down-t"}>{(totalPL >= 0 ? "+" : "") + kfmt(totalPL).replace("₩", "₩")}</span>}
          delta={totalPLpct}
          foot="평가손익"
        />
        <StatTile label="투자원금" value={kfmt(investedCost)} foot={`보유 ${pos.length}종목`} accent="#9085e9" />
        <StatTile label="예수금" value={kfmt(CASH_KRW)} foot={`현금비중 ${((CASH_KRW / totalValue) * 100).toFixed(1)}%`} accent="#625f58" />
      </div>

      <div className="grid" style={{ gridTemplateColumns: "1.7fr 1fr", gap: 16, marginTop: 16 }}>
        <Card title="자산 추이" sub={`누적 ${fmtPct((totalValue / startValue - 1) * 100, 1, true)} · 180거래일`}>
          <AreaChart data={series} height={280} valueFmt={(v) => "₩" + (v / 1e8).toFixed(2) + "억"} baselineFirst label={(i) => `Day ${i + 1}`} />
        </Card>
        <Card title="리스크 지표" sub="Risk metrics">
          <div className="grid g-2" style={{ gap: 12 }}>
            {[
              { k: "연율 변동성", v: `${vol.toFixed(1)}%`, hint: "Volatility" },
              { k: "샤프 지수", v: shp.toFixed(2), hint: "Sharpe (rf 3%)" },
              { k: "최대낙폭", v: `${mdd.toFixed(1)}%`, hint: "Max Drawdown" },
              { k: "포트폴리오 베타", v: bta.toFixed(2), hint: "vs KOSPI" },
            ].map((m) => (
              <div key={m.k} style={{ padding: "12px 14px", background: "var(--surface-2)", borderRadius: 10, border: "1px solid var(--border)" }}>
                <div className="muted" style={{ fontSize: 11 }}>{m.k}</div>
                <div className="tnum" style={{ fontSize: 20, fontWeight: 650, marginTop: 4 }}>{m.v}</div>
                <div className="muted" style={{ fontSize: 10 }}>{m.hint}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, fontSize: 12, lineHeight: 1.6, color: "var(--ink-2)", padding: 12, background: "var(--surface-2)", borderRadius: 10, border: "1px solid var(--border)" }}>
            연율 변동성 {vol.toFixed(0)}%, 베타 {bta.toFixed(2)}로 {bta > 1 ? "시장보다 공격적인" : "시장 방어적인"} 성향입니다.
            샤프 {shp.toFixed(2)}는 위험 대비 수익이 {shp > 1 ? "양호" : shp > 0.5 ? "보통" : "부진"}함을 시사합니다.
          </div>
        </Card>
      </div>

      <div className="grid g-2" style={{ marginTop: 16 }}>
        <Card title="종목 배분" sub="Allocation">
          <Donut segments={alloc} size={190} centerLabel="평가금액" centerValue={"₩" + (totalValue / 1e8).toFixed(1) + "억"} />
        </Card>
        <Card title="섹터 배분" sub="By sector">
          <BarsH
            items={secAlloc.map((s) => ({ label: s.label, value: (s.value / investedNow) * 100, color: s.color }))}
            fmt={(v) => v.toFixed(1) + "%"}
          />
          <div style={{ marginTop: 8, fontSize: 11.5 }} className="muted">
            반도체 집중도가 높다면 분산을 고려하세요.
          </div>
        </Card>
      </div>

      <Card title="상관관계 히트맵" sub="일간 수익률 상관계수 · 분산투자 점검" className="fade-up">
        <Heatmap labels={labels} matrix={matrix} />
        <div className="legend" style={{ marginTop: 12 }}>
          <span className="l"><span className="dot" style={{ background: "#e66767" }} /> +1 동조화</span>
          <span className="l"><span className="dot" style={{ background: "#383835" }} /> 0 무관</span>
          <span className="l"><span className="dot" style={{ background: "#3987e5" }} /> −1 역상관</span>
        </div>
      </Card>

      <Card title="보유 종목" sub="Holdings" pad={false} className="fade-up">
        <div style={{ overflowX: "auto" }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>종목</th>
                <th>수량</th>
                <th>평단가</th>
                <th>현재가</th>
                <th>평가금액(₩)</th>
                <th>손익</th>
                <th>비중</th>
                <th>당일</th>
              </tr>
            </thead>
            <tbody>
              {pos
                .sort((a, b) => b.marketValueKRW - a.marketValueKRW)
                .map((p) => (
                  <tr key={p.stock.symbol} onClick={() => navigate({ page: "stock", symbol: p.stock.symbol })}>
                    <td>
                      <div className="tick">
                        <div className="logo" style={{ background: p.stock.logoBg }}>{p.stock.nameEn.slice(0, 1)}</div>
                        <div>
                          <div className="sym">{p.stock.name}</div>
                          <div className="nm">{p.stock.sector}</div>
                        </div>
                      </div>
                    </td>
                    <td>{fmtNum(p.shares)}</td>
                    <td>{fmtPrice(p.avgCost, p.stock.currency)}</td>
                    <td>{fmtPrice(p.last, p.stock.currency)}</td>
                    <td>{"₩" + fmtNum(Math.round(p.marketValueKRW))}</td>
                    <td>
                      <Delta value={p.plPct} />
                    </td>
                    <td className="muted">{((p.marketValueKRW / investedNow) * 100).toFixed(1)}%</td>
                    <td className={deltaClass(p.dayPct) === "up" ? "up-t" : "down-t"}>{fmtPct(p.dayPct, 2, true)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
