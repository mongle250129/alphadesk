import { useState, type ReactNode, type CSSProperties } from "react";
import Icon, { Logo } from "./icons";
import { useApp } from "../store";
import { fmtPct, deltaClass } from "../lib/format";
import { INDICES, indexChange } from "../data/market";
import { DEFAULT_MODELS, PROVIDER_LABEL, type AISettings, type Provider } from "../lib/ai/client";

/* --------------------------- Card ---------------------------------- */
export function Card({
  title,
  sub,
  right,
  children,
  pad = true,
  className,
  style,
}: {
  title?: string;
  sub?: string;
  right?: ReactNode;
  children: ReactNode;
  pad?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`card ${className ?? ""}`} style={style}>
      {title && (
        <div className="card-head">
          <h3>{title}</h3>
          {sub && <span className="sub">{sub}</span>}
          <span className="grow" />
          {right}
        </div>
      )}
      <div className={pad ? "card-pad" : ""}>{children}</div>
    </div>
  );
}

/* --------------------------- Delta --------------------------------- */
export function Delta({
  value,
  digits = 2,
  suffix = "%",
  arrow = true,
}: {
  value: number;
  digits?: number;
  suffix?: string;
  arrow?: boolean;
}) {
  const cls = deltaClass(value);
  const glyph = cls === "up" ? "▲" : cls === "down" ? "▼" : "•";
  const body = suffix === "%" ? fmtPct(value, digits, true) : (value > 0 ? "+" : "") + value.toFixed(digits) + suffix;
  return (
    <span className={`delta ${cls}`}>
      {arrow && <span style={{ fontSize: 8 }}>{glyph}</span>}
      {body}
    </span>
  );
}

/* --------------------------- Stat tile ----------------------------- */
export function StatTile({
  label,
  value,
  delta,
  foot,
  accent,
}: {
  label: ReactNode;
  value: ReactNode;
  delta?: number;
  foot?: ReactNode;
  accent?: string;
}) {
  return (
    <div className="card stat">
      <div className="label">
        {accent && <span className="dot" style={{ background: accent }} />}
        {label}
      </div>
      <div className="value tnum">{value}</div>
      <div className="foot">
        {delta !== undefined && <Delta value={delta} />}
        {foot && <span className="muted">{foot}</span>}
      </div>
    </div>
  );
}

/* --------------------------- Sidebar ------------------------------- */
const NAV: { page: "dashboard" | "stock" | "desk" | "portfolio" | "backtest"; icon: string; label: string; en: string; kbd: string }[] = [
  { page: "dashboard", icon: "grid", label: "대시보드", en: "Dashboard", kbd: "1" },
  { page: "stock", icon: "candles", label: "종목 분석", en: "Stock", kbd: "2" },
  { page: "desk", icon: "bot", label: "AI 리서치 데스크", en: "AI Desk", kbd: "3" },
  { page: "portfolio", icon: "pie", label: "포트폴리오", en: "Portfolio", kbd: "4" },
  { page: "backtest", icon: "flask", label: "백테스트", en: "Backtest", kbd: "5" },
];

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { route, navigate, ai, setKeyModal } = useApp();
  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="brand">
        <Logo />
        <div>
          <div className="name">
            Alpha<b>Desk</b>
          </div>
          <div className="tag">AI 투자 리서치 데스크</div>
        </div>
      </div>
      <div className="nav-section">Navigation</div>
      {NAV.map((n) => (
        <button
          key={n.page}
          className={`nav-item ${route.page === n.page ? "active" : ""}`}
          onClick={() => {
            navigate(n.page === "stock" || n.page === "desk" ? { page: n.page, symbol: "005930" } : { page: n.page });
            onClose();
          }}
        >
          <Icon name={n.icon} className="ico" size={17} />
          <span style={{ flex: 1 }}>{n.label}</span>
          <span className="kbd">{n.kbd}</span>
        </button>
      ))}
      <div className="spacer" />
      <div className="nav-section">AI 엔진</div>
      <button className="nav-item" onClick={() => setKeyModal(true)}>
        <Icon name="key" className="ico" size={17} />
        <span style={{ flex: 1 }}>{ai ? "AI 라이브 연결됨" : "API 키 연결"}</span>
        <span className="dot" style={{ background: ai ? "#12c04a" : "#625f58" }} />
      </button>
      <div style={{ padding: "8px 12px", fontSize: 10.5, color: "var(--ink-4)", lineHeight: 1.5 }}>
        키 없이도 데모 모드로 전체 기능이 동작합니다. 시장 데이터는 시뮬레이션 스냅샷입니다.
      </div>
    </aside>
  );
}

/* --------------------------- Topbar -------------------------------- */
export function Topbar({
  title,
  sub,
  onMenu,
  right,
}: {
  title: string;
  sub?: string;
  onMenu: () => void;
  right?: ReactNode;
}) {
  return (
    <header className="topbar">
      <button className="btn ghost sm menu-btn" onClick={onMenu} aria-label="menu">
        <Icon name="menu" size={18} />
      </button>
      <div>
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      <span className="grow" />
      <div className="ticker-tape">
        {INDICES.map((ix) => {
          const ch = indexChange(ix);
          return (
            <div className="t" key={ix.symbol}>
              <b>{ix.name}</b>
              <span className="tnum">{ix.value.toLocaleString("en-US", { maximumFractionDigits: 2 })}</span>
              <span className={`${deltaClass(ch) === "up" ? "up-t" : deltaClass(ch) === "down" ? "down-t" : "muted"} tnum`} style={{ fontSize: 11 }}>
                {fmtPct(ch, 2, true)}
              </span>
            </div>
          );
        })}
      </div>
      {right}
    </header>
  );
}

/* --------------------------- API key modal ------------------------- */
export function ApiKeyModal() {
  const { keyModal, setKeyModal, ai, setAi } = useApp();
  const [provider, setProvider] = useState<Provider>(ai?.provider ?? "anthropic");
  const [apiKey, setApiKey] = useState(ai?.apiKey ?? "");
  const [model, setModel] = useState(ai?.model ?? DEFAULT_MODELS.anthropic[0]);
  if (!keyModal) return null;

  const save = () => {
    if (!apiKey.trim()) return;
    const s: AISettings = { provider, apiKey: apiKey.trim(), model };
    setAi(s);
    setKeyModal(false);
  };
  const disconnect = () => {
    setAi(null);
    setApiKey("");
    setKeyModal(false);
  };

  return (
    <div className="modal-overlay" onClick={() => setKeyModal(false)}>
      <div className="modal fade-up" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Icon name="key" size={20} />
          <h2 style={{ flex: 1 }}>AI 엔진 연결 (BYOK)</h2>
          <button className="btn ghost sm" onClick={() => setKeyModal(false)}>
            <Icon name="x" size={16} />
          </button>
        </div>
        <p className="muted" style={{ fontSize: 12.5, margin: "6px 0 4px" }}>
          본인의 API 키를 입력하면 AI 리서치 데스크가 <b>실시간 스트리밍</b>으로 동작합니다. 키는 이 브라우저의
          localStorage에만 저장되며 서버로 전송되지 않습니다. 브라우저에서 제공사 API로 직접 호출합니다.
        </p>

        <div className="field-label">제공사</div>
        <div className="seg">
          {(["anthropic", "openai"] as Provider[]).map((p) => (
            <button
              key={p}
              className={provider === p ? "active" : ""}
              onClick={() => {
                setProvider(p);
                setModel(DEFAULT_MODELS[p][0]);
              }}
            >
              {PROVIDER_LABEL[p]}
            </button>
          ))}
        </div>

        <div className="field-label">API 키</div>
        <input
          className="input"
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={provider === "anthropic" ? "sk-ant-..." : "sk-..."}
          autoFocus
        />

        <div className="field-label">모델</div>
        <div className="seg" style={{ flexWrap: "wrap" }}>
          {DEFAULT_MODELS[provider].map((m) => (
            <button key={m} className={model === m ? "active" : ""} onClick={() => setModel(m)}>
              {m}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 22 }}>
          {ai && (
            <button className="btn ghost" onClick={disconnect}>
              연결 해제
            </button>
          )}
          <span style={{ flex: 1 }} />
          <button className="btn" onClick={() => setKeyModal(false)}>
            취소
          </button>
          <button className="btn primary" onClick={save} disabled={!apiKey.trim()}>
            <Icon name="check" size={15} /> 연결
          </button>
        </div>
      </div>
    </div>
  );
}
