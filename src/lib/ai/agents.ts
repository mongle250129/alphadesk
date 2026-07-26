import type { Stock } from "../../types";
import { windowChange, dayChange, closes } from "../../data/stocks";
import { rsi, annualVol, dailyReturns } from "../indicators";
import { fmtPrice, fmtPct } from "../format";

export interface Agent {
  id: "bull" | "bear" | "risk" | "pm";
  name: string;
  role: string;
  tagline: string;
  color: string;
  initial: string;
}

export const AGENTS: Agent[] = [
  {
    id: "bull",
    name: "낙관 애널리스트",
    role: "Bull Analyst",
    tagline: "성장 기회와 상방 시나리오",
    color: "#12c04a",
    initial: "낙",
  },
  {
    id: "bear",
    name: "비관 애널리스트",
    role: "Bear Analyst",
    tagline: "하방 리스크와 약세 논거",
    color: "#f0555a",
    initial: "비",
  },
  {
    id: "risk",
    name: "리스크 매니저",
    role: "Risk Manager",
    tagline: "변동성·밸류에이션·자금관리",
    color: "#c98500",
    initial: "리",
  },
  {
    id: "pm",
    name: "포트폴리오 매니저",
    role: "Portfolio Manager",
    tagline: "최종 판단과 포지션 결정",
    color: "#3987e5",
    initial: "PM",
  },
];

export const agentById = (id: Agent["id"]) => AGENTS.find((a) => a.id === id)!;

export interface Verdict {
  rating: Stock["consensus"]["rating"];
  target: number;
  upside: number;
  conviction: number;
  positionSize: number; // suggested % of portfolio
  horizon: string;
}

export function computeVerdict(s: Stock): Verdict {
  const last = s.bars[s.bars.length - 1].c;
  const upside = (s.consensus.target / last - 1) * 100;
  const conv = s.consensus.conviction;
  const size = Math.max(1, Math.round((conv / 100) * 8 + (upside > 0 ? 2 : -1)));
  return {
    rating: s.consensus.rating,
    target: s.consensus.target,
    upside,
    conviction: conv,
    positionSize: Math.min(12, Math.max(0, size)),
    horizon: "6–12개월",
  };
}

export interface DeskMessage {
  agentId: Agent["id"];
  text: string;
}

interface Metrics {
  last: number;
  m20: number;
  m60: number;
  day: number;
  vol: number;
  rsiNow: number;
  from52h: number;
}

function metrics(s: Stock): Metrics {
  const c = closes(s);
  const last = c[c.length - 1];
  const r = rsi(c, 14);
  const rsiNow = (r[r.length - 1] as number) ?? 50;
  return {
    last,
    m20: windowChange(s, 20),
    m60: windowChange(s, 60),
    day: dayChange(s),
    vol: annualVol(dailyReturns(c)),
    rsiNow,
    from52h: (last / s.fundamentals.high52 - 1) * 100,
  };
}

/** A deterministic, numbers-grounded demo transcript for a stock. */
export function demoTranscript(s: Stock): DeskMessage[] {
  const m = metrics(s);
  const cur = s.currency;
  const v = computeVerdict(s);
  const momentumWord = m.m60 > 8 ? "강한 상승 추세" : m.m60 < -8 ? "뚜렷한 하락 추세" : "박스권 등락";

  const bull =
    `${s.name}의 핵심 투자 포인트는 ${s.sector} 사이클의 구조적 성장입니다. ` +
    `${s.about.split(". ")[0]}. ` +
    `최근 60거래일 ${fmtPct(m.m60, 1, true)}의 ${momentumWord} 속에서도 ROE ${s.fundamentals.roe.toFixed(1)}%로 자본 효율이 유지되고 있습니다. ` +
    `현재가 ${fmtPrice(m.last, cur)}는 52주 고점 대비 ${fmtPct(m.from52h, 1, true)} 수준으로, 컨센서스 목표주가 ${fmtPrice(v.target, cur)}까지 ${fmtPct(v.upside, 1, true)}의 상방 여력이 있다고 봅니다. ` +
    `실적 모멘텀이 방향을 잡으면 밸류에이션 리레이팅이 나타날 국면입니다.`;

  const bear =
    `상방 논리는 이해하지만 리스크가 과소평가됐습니다. ` +
    `PER ${s.fundamentals.per.toFixed(1)}배 · PBR ${s.fundamentals.pbr.toFixed(2)}배는 ${
      s.fundamentals.per > 30 ? "성장 기대가 이미 상당히 선반영된" : "저평가로 보이지만 이익 하향 시 재평가될 수 있는"
    } 수준입니다. ` +
    `RSI가 ${m.rsiNow.toFixed(0)}이고 연율 변동성이 ${m.vol.toFixed(0)}%에 달해, ` +
    `${m.rsiNow > 65 ? "단기 과열 구간에서의 되돌림" : "심리 위축 시 추가 하락"} 가능성을 배제할 수 없습니다. ` +
    `${s.sector} 업황의 ${s.consensus.rating === "매도" || s.consensus.rating === "비중축소" ? "구조적 역풍" : "경기 민감성"}과 환율·금리 변수가 실적 가시성을 떨어뜨립니다.`;

  const risk =
    `자금관리 관점에서 정리하면: 연율 변동성 ${m.vol.toFixed(0)}%, 베타 ${s.fundamentals.beta.toFixed(2)}로 시장 대비 ` +
    `${s.fundamentals.beta > 1.2 ? "높은 민감도" : s.fundamentals.beta < 0.9 ? "방어적 성격" : "시장과 유사한 민감도"}를 보입니다. ` +
    `배당수익률 ${s.fundamentals.dividendYield.toFixed(1)}%가 하방 완충 역할을 ${s.fundamentals.dividendYield > 2 ? "일정 부분 제공" : "거의 제공하지 못"}합니다. ` +
    `진입 시 분할 매수와 ${fmtPrice(m.last * 0.9, cur)}(−10%) 손절 기준을 권고하며, ` +
    `단일 종목 비중은 포트폴리오의 ${v.positionSize}% 이내로 제한하는 것이 적정합니다.`;

  const pm =
    `양측 논거를 종합합니다. 성장 스토리(${fmtPct(v.upside, 0, true)} 상방)와 변동성(${m.vol.toFixed(0)}%)을 리스크 조정하면, ` +
    `최종 판단은 【${v.rating}】입니다. 목표주가 ${fmtPrice(v.target, cur)}, 투자 기간 ${v.horizon}, 확신도 ${v.conviction}%. ` +
    `권고 포지션은 포트폴리오의 ${v.positionSize}%이며, ${
      v.upside > 15 ? "눌림목에서 분할 매수로 접근" : v.upside > 0 ? "관망 후 실적 확인 뒤 편입" : "신규 매수 자제 및 비중 축소"
    }합니다. 촉매는 다음 분기 실적과 ${s.sector} 업황 지표입니다.`;

  return [
    { agentId: "bull", text: bull },
    { agentId: "bear", text: bear },
    { agentId: "risk", text: risk },
    { agentId: "pm", text: pm },
  ];
}

/** System prompt for the live (BYOK) multi-agent debate. */
export function buildSystemPrompt(): string {
  return [
    "당신은 'AlphaDesk' 투자 리서치 데스크의 4인 애널리스트 팀을 1인 다역으로 연기합니다.",
    "역할: (1) 낙관 애널리스트 — 상방/성장, (2) 비관 애널리스트 — 하방/리스크, (3) 리스크 매니저 — 변동성·밸류에이션·자금관리, (4) 포트폴리오 매니저 — 최종 종합 판단.",
    "각 애널리스트는 한국어로 3~5문장, 서로의 논거를 인지한 듯 자연스럽게 이어서 발언합니다. 반드시 제공된 수치를 근거로 삼으세요.",
    "출력 형식은 정확히 다음 마커를 각 발언 앞에 사용합니다: [BULL], [BEAR], [RISK], [PM]. 마커는 한 줄에 하나씩, 그 아래에 발언 본문을 씁니다.",
    "PM은 마지막에 반드시 다음 한 줄을 추가합니다: VERDICT: {rating} | 목표 {target} | 확신도 {n}% | 비중 {n}%.",
    "투자 자문이 아닌 교육용 시뮬레이션임을 전제로, 과장 없이 균형 잡힌 논조를 유지하세요.",
  ].join("\n");
}

export function buildUserPrompt(s: Stock): string {
  const m = metrics(s);
  const cur = s.currency;
  const f = s.fundamentals;
  return [
    `분석 대상: ${s.name} (${s.symbol}, ${s.market}) — 섹터: ${s.sector}`,
    `개요: ${s.about}`,
    `현재가: ${fmtPrice(m.last, cur)} / 전일대비 ${fmtPct(m.day, 2, true)}`,
    `모멘텀: 20일 ${fmtPct(m.m20, 1, true)}, 60일 ${fmtPct(m.m60, 1, true)}`,
    `기술적: RSI(14) ${m.rsiNow.toFixed(0)}, 연율 변동성 ${m.vol.toFixed(0)}%, 52주 고점대비 ${fmtPct(m.from52h, 1, true)}`,
    `밸류에이션: PER ${f.per.toFixed(1)} · PBR ${f.pbr.toFixed(2)} · ROE ${f.roe.toFixed(1)}% · 배당 ${f.dividendYield.toFixed(1)}% · 베타 ${f.beta.toFixed(2)}`,
    `참고 컨센서스: ${s.consensus.rating}, 목표주가 ${fmtPrice(s.consensus.target, cur)}`,
    "",
    "위 데이터를 근거로 4인 애널리스트의 토론과 PM의 최종 판단(VERDICT 라인 포함)을 작성하세요.",
  ].join("\n");
}
