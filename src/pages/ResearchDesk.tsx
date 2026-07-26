import { useEffect, useRef, useState } from "react";
import { useApp } from "../store";
import { Card, Delta } from "../components/ui";
import Icon from "../components/icons";
import { Gauge } from "../components/charts";
import { STOCKS, bySymbol } from "../data/stocks";
import { fmtPrice } from "../lib/format";
import {
  AGENTS,
  agentById,
  demoTranscript,
  computeVerdict,
  buildSystemPrompt,
  buildUserPrompt,
  type Agent,
  type Verdict,
} from "../lib/ai/agents";
import { streamChat } from "../lib/ai/client";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Sections = Record<Agent["id"], string>;
const emptySections = (): Sections => ({ bull: "", bear: "", risk: "", pm: "" });

function parseSections(text: string): Sections {
  const sec = emptySections();
  const parts = text.split(/\[(BULL|BEAR|RISK|PM)\]/i);
  for (let i = 1; i < parts.length; i += 2) {
    const key = parts[i].toLowerCase() as Agent["id"];
    sec[key] = (parts[i + 1] ?? "").trim();
  }
  // if the model ignored markers, dump everything into PM
  if (!sec.bull && !sec.bear && !sec.risk && parts.length === 1) sec.pm = text.trim();
  return sec;
}

function stripVerdict(t: string): string {
  return t.replace(/VERDICT:.*$/im, "").trim();
}

function parseVerdictLine(pm: string, stock: ReturnType<typeof bySymbol>): Verdict | null {
  const m = pm.match(/VERDICT:\s*(.+)/i);
  const fallback = computeVerdict(stock);
  if (!m) return null;
  const line = m[1];
  const ratingMatch = line.match(/(매수|비중확대|중립|비중축소|매도)/);
  const numbers = line.match(/[\d,.]+/g)?.map((x) => parseFloat(x.replace(/,/g, ""))) ?? [];
  const target = numbers[0] ?? fallback.target;
  const conv = numbers.find((n) => n <= 100 && n >= 0) ?? fallback.conviction;
  const last = stock.bars[stock.bars.length - 1].c;
  return {
    rating: (ratingMatch?.[1] as Verdict["rating"]) ?? fallback.rating,
    target,
    upside: (target / last - 1) * 100,
    conviction: conv,
    positionSize: fallback.positionSize,
    horizon: fallback.horizon,
  };
}

function AgentPanel({
  agent,
  text,
  status,
}: {
  agent: Agent;
  text: string;
  status: "idle" | "active" | "done";
}) {
  const body = agent.id === "pm" ? stripVerdict(text) : text;
  return (
    <div
      className="card"
      style={{
        padding: 16,
        borderColor: status === "active" ? agent.color : "var(--border)",
        boxShadow: status === "active" ? `0 0 0 1px ${agent.color}55, 0 0 26px ${agent.color}22` : undefined,
        transition: "border-color .2s, box-shadow .2s",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 11,
            display: "grid",
            placeItems: "center",
            fontWeight: 700,
            fontSize: 13,
            color: "#fff",
            background: `linear-gradient(135deg, ${agent.color}, ${agent.color}bb)`,
            flex: "none",
          }}
        >
          {agent.initial}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 650, fontSize: 14 }}>{agent.name}</div>
          <div className="muted" style={{ fontSize: 11 }}>
            {agent.role} · {agent.tagline}
          </div>
        </div>
        {status === "active" && (
          <span className="chip sm" style={{ color: agent.color, borderColor: agent.color }}>
            <span className="spinner" style={{ borderTopColor: agent.color, width: 12, height: 12 }} /> 분석중
          </span>
        )}
        {status === "done" && (
          <span className="chip sm" style={{ color: "#12c04a", borderColor: "rgba(18,192,74,.4)" }}>
            <Icon name="check" size={12} /> 완료
          </span>
        )}
        {status === "idle" && <span className="chip sm muted">대기</span>}
      </div>
      <div
        style={{
          marginTop: 12,
          fontSize: 13.5,
          lineHeight: 1.72,
          color: "var(--ink-2)",
          minHeight: 40,
          whiteSpace: "pre-wrap",
        }}
      >
        {body}
        {status === "active" && <span className="caret">▌</span>}
        {status === "idle" && !body && (
          <span className="muted" style={{ fontSize: 12 }}>발언 대기 중…</span>
        )}
      </div>
    </div>
  );
}

function VerdictCard({ v, stock }: { v: Verdict; stock: ReturnType<typeof bySymbol> }) {
  const ratingColor: Record<string, string> = {
    매수: "#12c04a",
    비중확대: "#2aa745",
    중립: "#c98500",
    비중축소: "#e08a3c",
    매도: "#f0555a",
  };
  const col = ratingColor[v.rating] ?? "#3987e5";
  return (
    <Card
      title="최종 투자 판단"
      sub="Portfolio Manager Verdict"
      right={<span className="chip sm"><Icon name="shield" size={12} /> 리스크 조정</span>}
      className="fade-up"
    >
      <div className="grid" style={{ gridTemplateColumns: "auto 1fr 1fr", gap: 18, alignItems: "center" }}>
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontSize: 26,
              fontWeight: 800,
              color: col,
              padding: "10px 20px",
              border: `1.5px solid ${col}`,
              borderRadius: 14,
              background: `${col}18`,
            }}
          >
            {v.rating}
          </div>
          <div className="muted" style={{ fontSize: 11, marginTop: 8 }}>투자기간 {v.horizon}</div>
        </div>
        <div>
          <div className="muted" style={{ fontSize: 11.5 }}>목표주가</div>
          <div className="tnum" style={{ fontSize: 22, fontWeight: 700 }}>{fmtPrice(v.target, stock.currency)}</div>
          <div style={{ marginTop: 4 }}>
            <Delta value={v.upside} /> <span className="muted" style={{ fontSize: 11 }}>상방여력</span>
          </div>
          <div className="muted" style={{ fontSize: 11.5, marginTop: 14 }}>권고 비중</div>
          <div className="tnum" style={{ fontSize: 18, fontWeight: 650 }}>포트폴리오의 {v.positionSize}%</div>
        </div>
        <div style={{ display: "grid", placeItems: "center" }}>
          <Gauge value={v.conviction} label="팀 확신도" color={col} suffix="%" size={140} />
        </div>
      </div>
    </Card>
  );
}

export default function ResearchDesk({ symbol }: { symbol: string }) {
  const { navigate, ai, setKeyModal } = useApp();
  const stock = bySymbol(symbol);
  const mode = ai ? "live" : "demo";

  const [sections, setSections] = useState<Sections>(emptySections());
  const [active, setActive] = useState<Agent["id"] | null>(null);
  const [done, setDone] = useState<Set<Agent["id"]>>(new Set());
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasRun, setHasRun] = useState(false);
  const runId = useRef(0);

  const reset = () => {
    setSections(emptySections());
    setActive(null);
    setDone(new Set());
    setVerdict(null);
    setError(null);
  };

  async function runDemo() {
    const id = ++runId.current;
    reset();
    setRunning(true);
    setHasRun(true);
    const script = demoTranscript(stock);
    await sleep(250);
    for (const msg of script) {
      if (runId.current !== id) return;
      setActive(msg.agentId);
      let shown = "";
      const chars = [...msg.text];
      for (let i = 0; i < chars.length; i++) {
        if (runId.current !== id) return;
        shown += chars[i];
        setSections((s) => ({ ...s, [msg.agentId]: shown }));
        // vary speed a little for a natural feel
        if (i % 2 === 0) await sleep(9);
      }
      setDone((d) => new Set(d).add(msg.agentId));
      await sleep(280);
    }
    if (runId.current !== id) return;
    setActive(null);
    setVerdict(computeVerdict(stock));
    setRunning(false);
  }

  async function runLive() {
    if (!ai) return;
    const id = ++runId.current;
    reset();
    setRunning(true);
    setHasRun(true);
    let acc = "";
    try {
      for await (const chunk of streamChat(ai, buildSystemPrompt(), buildUserPrompt(stock))) {
        if (runId.current !== id) return;
        acc += chunk;
        const sec = parseSections(acc);
        setSections(sec);
        // derive active/done from which markers have appeared
        const order: Agent["id"][] = ["bull", "bear", "risk", "pm"];
        const present = order.filter((k) => sec[k]);
        const cur = present[present.length - 1] ?? null;
        setActive(cur);
        setDone(new Set(present.slice(0, -1)));
        const v = parseVerdictLine(sec.pm, stock);
        if (v) setVerdict(v);
      }
      if (runId.current !== id) return;
      const sec = parseSections(acc);
      setDone(new Set(["bull", "bear", "risk", "pm"]));
      setActive(null);
      setVerdict(parseVerdictLine(sec.pm, stock) ?? computeVerdict(stock));
    } catch (e: any) {
      if (runId.current !== id) return;
      setError(e?.message ?? "AI 호출 중 오류가 발생했습니다.");
      setActive(null);
    }
    setRunning(false);
  }

  const run = () => (mode === "live" ? runLive() : runDemo());

  // auto-run demo on load / symbol change; live requires an explicit click (spends the user's key)
  useEffect(() => {
    runId.current++;
    reset();
    setHasRun(false);
    setRunning(false);
    if (mode === "demo") runDemo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, mode]);

  const statusOf = (id: Agent["id"]): "idle" | "active" | "done" =>
    done.has(id) ? "done" : active === id ? "active" : "idle";

  return (
    <div className="fade-up">
      {/* switcher */}
      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 12 }}>
        {STOCKS.map((st) => (
          <button
            key={st.symbol}
            className="chip"
            onClick={() => navigate({ page: "desk", symbol: st.symbol })}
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

      <Card className="fade-up">
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 13,
              display: "grid",
              placeItems: "center",
              background: "linear-gradient(135deg,#3987e5,#9085e9)",
              flex: "none",
            }}
          >
            <Icon name="bot" size={24} />
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 17, fontWeight: 700 }}>
              {stock.name} <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>· 4인 애널리스트 토론</span>
            </div>
            <div className="muted" style={{ fontSize: 12.5 }}>
              낙관 · 비관 · 리스크 매니저 · PM이 실제 지표를 근거로 토론하고 최종 판단을 도출합니다.
            </div>
          </div>
          <span
            className="chip"
            style={{
              color: mode === "live" ? "#12c04a" : "#c98500",
              borderColor: mode === "live" ? "rgba(18,192,74,.4)" : "rgba(201,133,0,.4)",
            }}
          >
            <span className="dot" style={{ background: mode === "live" ? "#12c04a" : "#c98500" }} />
            {mode === "live" ? `라이브 · ${ai!.model}` : "데모 모드"}
          </span>
          {mode === "demo" && (
            <button className="btn ghost" onClick={() => setKeyModal(true)}>
              <Icon name="key" size={15} /> 라이브 연결
            </button>
          )}
          <button className="btn primary" onClick={run} disabled={running}>
            {running ? <span className="spinner" /> : <Icon name="bolt" size={15} />}
            {running ? "분석 진행중" : hasRun ? "다시 실행" : "리서치 실행"}
          </button>
        </div>
        {error && (
          <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: "rgba(208,59,59,.12)", border: "1px solid rgba(208,59,59,.4)", fontSize: 13 }}>
            <b className="down-t">오류</b> — {error}
            <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
              키를 확인하거나 데모 모드로 실행해 보세요.
            </div>
          </div>
        )}
      </Card>

      {verdict && (
        <div style={{ marginTop: 16 }}>
          <VerdictCard v={verdict} stock={stock} />
        </div>
      )}

      <div className="section-title">애널리스트 토론 · Debate Transcript</div>
      <div className="grid g-2">
        {AGENTS.map((a) => (
          <AgentPanel key={a.id} agent={agentById(a.id)} text={sections[a.id]} status={statusOf(a.id)} />
        ))}
      </div>

      <div className="muted" style={{ fontSize: 11.5, marginTop: 18, lineHeight: 1.6 }}>
        ※ 본 콘텐츠는 교육용 시뮬레이션이며 투자 자문이 아닙니다. 시장 데이터는 재현 가능한 시뮬레이션 스냅샷입니다.
        라이브 모드에서는 입력하신 API 키로 브라우저에서 직접 모델을 호출합니다.
      </div>
    </div>
  );
}
