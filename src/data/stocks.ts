import type { Bar, Stock, Currency, Market } from "../types";
import { mulberry32, gauss, hashSeed } from "../lib/rng";

const DAYS = 180;

interface Meta {
  symbol: string;
  name: string;
  nameEn: string;
  market: Market;
  sector: string;
  color: string;
  logoBg: string;
  price: number; // current (simulated) price
  driftA: number; // annual drift
  volA: number; // annual vol
  about: string;
  f: {
    marketCap: number;
    per: number;
    pbr: number;
    roe: number;
    dividendYield: number;
    eps: number;
    beta: number;
  };
  consensus: Stock["consensus"];
}

const KRW: Currency = "KRW";
const USD: Currency = "USD";
const curOf = (m: Market): Currency => (m === "KOSPI" || m === "KOSDAQ" ? KRW : USD);

/** Build a realistic OHLC path that lands exactly on `target` on the last bar. */
function genBars(seed: number, target: number, driftA: number, volA: number): Bar[] {
  const rand = mulberry32(seed);
  const dailyDrift = driftA / 252;
  const dailyVol = volA / Math.sqrt(252);
  const factors: number[] = [1];
  for (let i = 1; i < DAYS; i++) {
    const shock = dailyDrift + dailyVol * gauss(rand);
    factors.push(factors[i - 1] * (1 + shock));
  }
  const last = factors[DAYS - 1];
  const bars: Bar[] = [];
  for (let i = 0; i < DAYS; i++) {
    const c = (target * factors[i]) / last;
    const prevC = i === 0 ? c * (1 - dailyDrift) : bars[i - 1].c;
    const gap = 1 + (rand() - 0.5) * dailyVol * 0.6;
    const o = prevC * gap;
    const range = c * dailyVol * (0.6 + rand());
    const h = Math.max(o, c) + range * rand();
    const l = Math.min(o, c) - range * rand();
    const v = Math.round((0.6 + rand() * 0.9) * baseVol(target));
    bars.push({ t: i, o, h, l, c, v });
  }
  return bars;
}

function baseVol(price: number): number {
  // rough volume scale so KRW (cheap unit) and USD stocks look sane
  if (price > 1000) return 12_000_000; // KRW names
  return 28_000_000;
}

const META: Meta[] = [
  {
    symbol: "005930",
    name: "삼성전자",
    nameEn: "Samsung Electronics",
    market: "KOSPI",
    sector: "반도체",
    color: "#3987e5",
    logoBg: "linear-gradient(135deg,#1428a0,#2f6fd0)",
    price: 78400,
    driftA: 0.18,
    volA: 0.26,
    about:
      "메모리·파운드리·모바일·가전을 아우르는 한국 대표 IT 대장주. HBM(고대역폭 메모리) 사이클과 파운드리 수율이 실적의 핵심 변수.",
    f: { marketCap: 468e12, per: 13.2, pbr: 1.35, roe: 10.8, dividendYield: 2.1, eps: 5940, beta: 0.98 },
    consensus: { rating: "비중확대", target: 92000, conviction: 71 },
  },
  {
    symbol: "000660",
    name: "SK하이닉스",
    nameEn: "SK hynix",
    market: "KOSPI",
    sector: "반도체",
    color: "#d95926",
    logoBg: "linear-gradient(135deg,#ea1917,#f0592b)",
    price: 197500,
    driftA: 0.42,
    volA: 0.4,
    about:
      "HBM 시장 선두 주자. AI 가속기 수요와 직결되는 메모리 슈퍼사이클의 최대 수혜주로 평가받으나 변동성이 큼.",
    f: { marketCap: 143e12, per: 9.1, pbr: 2.05, roe: 24.5, dividendYield: 0.7, eps: 21700, beta: 1.32 },
    consensus: { rating: "매수", target: 265000, conviction: 78 },
  },
  {
    symbol: "035420",
    name: "NAVER",
    nameEn: "NAVER",
    market: "KOSPI",
    sector: "인터넷/플랫폼",
    color: "#199e70",
    logoBg: "linear-gradient(135deg,#03c75a,#0a8f47)",
    price: 168000,
    driftA: 0.08,
    volA: 0.3,
    about:
      "검색·커머스·핀테크·클라우드를 보유한 국내 최대 인터넷 플랫폼. 생성형 AI(하이퍼클로바X)와 커머스 수익화가 재평가 포인트.",
    f: { marketCap: 27e12, per: 18.6, pbr: 1.1, roe: 6.4, dividendYield: 0.5, eps: 9030, beta: 1.05 },
    consensus: { rating: "중립", target: 190000, conviction: 54 },
  },
  {
    symbol: "035720",
    name: "카카오",
    nameEn: "Kakao",
    market: "KOSPI",
    sector: "인터넷/플랫폼",
    color: "#c98500",
    logoBg: "linear-gradient(135deg,#ffe812,#f2c200)",
    price: 41250,
    driftA: -0.06,
    volA: 0.36,
    about:
      "메신저 기반 국민 플랫폼. 광고·커머스·콘텐츠 자회사 포트폴리오를 보유하나 지배구조와 규제 리스크가 밸류에이션을 억누름.",
    f: { marketCap: 18e12, per: 42.0, pbr: 1.3, roe: 3.1, dividendYield: 0.15, eps: 982, beta: 1.18 },
    consensus: { rating: "비중축소", target: 38000, conviction: 49 },
  },
  {
    symbol: "005380",
    name: "현대차",
    nameEn: "Hyundai Motor",
    market: "KOSPI",
    sector: "자동차",
    color: "#9085e9",
    logoBg: "linear-gradient(135deg,#002c5f,#1a4b8c)",
    price: 243000,
    driftA: 0.12,
    volA: 0.24,
    about:
      "글로벌 3위권 완성차 그룹. 하이브리드·EV 믹스와 견조한 북미 판매, 높은 배당수익률로 밸류업 대표주로 부각.",
    f: { marketCap: 51e12, per: 5.2, pbr: 0.62, roe: 12.9, dividendYield: 4.6, eps: 46700, beta: 0.88 },
    consensus: { rating: "비중확대", target: 290000, conviction: 68 },
  },
  {
    symbol: "373220",
    name: "LG에너지솔루션",
    nameEn: "LG Energy Solution",
    market: "KOSPI",
    sector: "2차전지",
    color: "#e66767",
    logoBg: "linear-gradient(135deg,#a50034,#c9184a)",
    price: 372000,
    driftA: -0.22,
    volA: 0.44,
    about:
      "글로벌 톱티어 배터리 셀 제조사. EV 수요 둔화(캐즘)와 메탈 가격 하락으로 조정을 겪었으나 북미 IRA 수혜와 ESS가 반등 트리거.",
    f: { marketCap: 87e12, per: 61.0, pbr: 3.1, roe: 5.4, dividendYield: 0.1, eps: 6100, beta: 1.25 },
    consensus: { rating: "중립", target: 410000, conviction: 52 },
  },
  {
    symbol: "068270",
    name: "셀트리온",
    nameEn: "Celltrion",
    market: "KOSPI",
    sector: "바이오",
    color: "#d55181",
    logoBg: "linear-gradient(135deg,#00857c,#0aa79c)",
    price: 182300,
    driftA: 0.16,
    volA: 0.33,
    about:
      "바이오시밀러 글로벌 강자. 짐펜트라(램시마SC) 미국 직판 확대와 신규 파이프라인이 성장 동력.",
    f: { marketCap: 40e12, per: 44.0, pbr: 2.6, roe: 6.9, dividendYield: 0.3, eps: 4140, beta: 0.79 },
    consensus: { rating: "비중확대", target: 230000, conviction: 63 },
  },
  {
    symbol: "NVDA",
    name: "엔비디아",
    nameEn: "NVIDIA",
    market: "NASDAQ",
    sector: "빅테크",
    color: "#2aa745",
    logoBg: "linear-gradient(135deg,#76b900,#5a8f00)",
    price: 132.4,
    driftA: 0.55,
    volA: 0.48,
    about:
      "AI 가속기(데이터센터 GPU) 사실상 독점 사업자. CUDA 생태계 해자와 초과수요가 지속되나 밸류에이션 부담과 사이클 논쟁이 상존.",
    f: { marketCap: 3.26e12, per: 52.0, pbr: 48.0, roe: 91.0, dividendYield: 0.03, eps: 2.55, beta: 1.68 },
    consensus: { rating: "매수", target: 175, conviction: 74 },
  },
  {
    symbol: "AAPL",
    name: "애플",
    nameEn: "Apple",
    market: "NASDAQ",
    sector: "빅테크",
    color: "#3987e5",
    logoBg: "linear-gradient(135deg,#4b4b4b,#1c1c1c)",
    price: 226.8,
    driftA: 0.14,
    volA: 0.24,
    about:
      "하드웨어·서비스 통합 생태계의 표준. 서비스 매출 마진과 온디바이스 AI(Apple Intelligence) 교체 수요가 재평가 축.",
    f: { marketCap: 3.44e12, per: 34.0, pbr: 51.0, roe: 147.0, dividendYield: 0.44, eps: 6.67, beta: 1.12 },
    consensus: { rating: "비중확대", target: 250, conviction: 66 },
  },
  {
    symbol: "MSFT",
    name: "마이크로소프트",
    nameEn: "Microsoft",
    market: "NASDAQ",
    sector: "소프트웨어",
    color: "#199e70",
    logoBg: "linear-gradient(135deg,#0078d4,#2b88d8)",
    price: 421.5,
    driftA: 0.2,
    volA: 0.22,
    about:
      "클라우드(Azure)와 생산성 SaaS의 두 축. OpenAI 파트너십 기반 Copilot 수익화가 클라우드 성장 재가속의 열쇠.",
    f: { marketCap: 3.13e12, per: 36.0, pbr: 12.0, roe: 38.0, dividendYield: 0.72, eps: 11.7, beta: 0.93 },
    consensus: { rating: "매수", target: 500, conviction: 76 },
  },
  {
    symbol: "TSLA",
    name: "테슬라",
    nameEn: "Tesla",
    market: "NASDAQ",
    sector: "자동차",
    color: "#e66767",
    logoBg: "linear-gradient(135deg,#e82127,#b81419)",
    price: 248.3,
    driftA: -0.1,
    volA: 0.55,
    about:
      "EV·에너지·자율주행(FSD)·로보틱스 옵션이 혼재된 고변동성 성장주. 마진 방어와 로보택시 서사가 주가를 좌우.",
    f: { marketCap: 0.79e12, per: 71.0, pbr: 11.0, roe: 15.0, dividendYield: 0, eps: 3.5, beta: 2.05 },
    consensus: { rating: "중립", target: 240, conviction: 47 },
  },
];

function buildStock(m: Meta): Stock {
  const currency = curOf(m.market);
  const bars = genBars(hashSeed(m.symbol + m.market), m.price, m.driftA, m.volA);
  const highs = bars.map((b) => b.h);
  const lows = bars.map((b) => b.l);
  return {
    symbol: m.symbol,
    name: m.name,
    nameEn: m.nameEn,
    market: m.market,
    currency,
    sector: m.sector,
    color: m.color,
    logoBg: m.logoBg,
    about: m.about,
    bars,
    fundamentals: {
      ...m.f,
      high52: Math.max(...highs),
      low52: Math.min(...lows),
    },
    consensus: m.consensus,
  };
}

export const STOCKS: Stock[] = META.map(buildStock);

export const bySymbol = (sym: string): Stock =>
  STOCKS.find((s) => s.symbol === sym) ?? STOCKS[0];

export const closes = (s: Stock): number[] => s.bars.map((b) => b.c);

/** last change % vs previous close */
export function dayChange(s: Stock): number {
  const n = s.bars.length;
  const prev = s.bars[n - 2].c;
  const last = s.bars[n - 1].c;
  return (last / prev - 1) * 100;
}

/** trailing window change % */
export function windowChange(s: Stock, days: number): number {
  const c = closes(s);
  const from = c[Math.max(0, c.length - 1 - days)];
  const to = c[c.length - 1];
  return (to / from - 1) * 100;
}
