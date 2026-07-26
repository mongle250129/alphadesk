<div align="center">

# 📈 AlphaDesk

### AI 멀티에이전트 투자 리서치 데스크 · *Multi-Agent AI Investment Research Desk*

네 명의 AI 애널리스트(낙관 · 비관 · 리스크 · PM)가 실제 지표를 근거로 **토론**하고 최종 투자 판단을 내리는 풀스택 핀테크 대시보드.

**🔗 라이브 데모 → [mongle250129.github.io/alphadesk](https://mongle250129.github.io/alphadesk/)**

![React](https://img.shields.io/badge/React-18-3987e5?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-256abf?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-9085e9?logo=vite&logoColor=white)
![No chart lib](https://img.shields.io/badge/charts-bespoke%20SVG-12c04a)
![BYOK AI](https://img.shields.io/badge/AI-Anthropic%20%7C%20OpenAI%20(BYOK)-c98500)

</div>

---

## ✨ 한눈에 보기

> **키 없이도 전체 기능이 데모 모드로 동작합니다.** 본인의 API 키(Anthropic/OpenAI)를 넣으면 AI 리서치 데스크가 실시간 스트리밍으로 살아납니다. 시장 데이터는 재현 가능한 **시뮬레이션 스냅샷**입니다(투자 자문 아님, 교육용).

|  |  |
|---|---|
| 🧠 **AI 리서치 데스크** | 4인 애널리스트 멀티에이전트 토론 → 리스크 조정 최종 판단(레이팅·목표주가·확신도·권고비중) |
| 📊 **마켓 대시보드** | 지수 · 시장 폭 · 섹터 등락 · 특징주 · 관심종목 워치리스트 |
| 🔎 **종목 분석** | 캔들/라인 차트 · SMA · RSI · 재무지표 · AI 컨센서스 |
| 💼 **포트폴리오** | 자산추이 · 변동성/샤프/베타/MDD · 배분 · **상관관계 히트맵** |
| 🧪 **전략 백테스트** | SMA 골든/데드크로스 전략 vs 단순보유 · 성과지표 · 시그널 |

---

## 🖼 스크린샷

### 마켓 대시보드
![Dashboard](docs/dashboard.png)

### 🧠 AI 리서치 데스크 (핵심)
> 낙관·비관 애널리스트가 발언을 마치고, 리스크 매니저가 실시간으로 분석을 스트리밍하는 중. 모든 발언이 실제 지표(PER·ROE·RSI·변동성)에 근거합니다.
![AI Research Desk](docs/research-desk.png)

### 포트폴리오 & 리스크
![Portfolio](docs/portfolio.png)

### 전략 백테스트
![Backtest](docs/backtest.png)

---

## 🧠 AI 리서치 데스크 — 어떻게 동작하나

핵심 차별점은 단순 챗봇이 아니라 **역할이 다른 4개의 에이전트가 순차적으로 토론**한다는 점입니다.

```
                       ┌─────────────────────────────────────────────┐
   종목 지표(가격·모멘텀·  │  낙관 애널리스트  →  비관 애널리스트          │
   밸류에이션·기술적)  ──▶ │        ↓               ↓                   │  ──▶  최종 VERDICT
                       │  리스크 매니저     →  포트폴리오 매니저(PM)    │      (레이팅·목표가·확신도·비중)
                       └─────────────────────────────────────────────┘
```

| 에이전트 | 역할 |
|---|---|
| 🟢 **낙관 (Bull)** | 성장 기회 · 상방 시나리오 · 리레이팅 촉매 |
| 🔴 **비관 (Bear)** | 밸류에이션 부담 · 하방 리스크 · 약세 논거 |
| 🟡 **리스크 매니저** | 변동성 · 베타 · 손절 기준 · 포지션 사이징 |
| 🔵 **PM** | 양측 종합 → 리스크 조정 최종 판단 |

**두 가지 실행 모드**

- **데모 모드 (기본, 키 불필요)** — 각 종목의 실제 지표로 구성된 결정론적 토론 대본을 타이핑 애니메이션으로 스트리밍. 항상 동작하고 비용이 없습니다.
- **라이브 모드 (BYOK)** — 본인의 API 키로 **브라우저에서 직접** 모델을 호출해 실시간 토론을 생성. 응답을 `[BULL]/[BEAR]/[RISK]/[PM]` 마커로 파싱해 각 에이전트 패널에 실시간 분배하고, `VERDICT:` 라인에서 최종 판단을 추출합니다.

> 🔐 **키는 브라우저 `localStorage`에만 저장되며 어떤 서버로도 전송되지 않습니다.** 정적 사이트에서 제공사 API로 직접(CORS) 호출합니다.

---

## 🏗 아키텍처 & 기술 스택

- **React 18 + TypeScript(strict) + Vite 5** — 런타임 의존성은 `react`/`react-dom` **단 두 개**.
- **차트 라이브러리 없음** — 스파크라인 · 영역/캔들 차트 · 도넛 · 다이버징 바 · 히트맵 · 게이지를 **모두 SVG로 직접 구현**(크로스헤어·툴팁·반응형 포함).
- **정적 배포** — Vite로 빌드한 결과물을 GitHub Pages(`gh-pages` 브랜치)로 배포. 백엔드 서버 불필요.
- **AI 계층 추상화** — 제공사 무관(`anthropic`/`openai`) 스트리밍 클라이언트 + 데모 폴백.

```
src/
├─ data/          # 시뮬레이션 시장 데이터 (결정론적 생성)
│   ├─ stocks.ts       # 11개 종목 카탈로그 + OHLC 생성기
│   ├─ market.ts       # 지수·섹터·시장폭·특징주
│   └─ portfolio.ts    # 모델 포트폴리오 + 포지션 계산
├─ lib/
│   ├─ indicators.ts   # SMA·EMA·RSI·변동성·샤프·MDD·베타·상관
│   ├─ backtest.ts     # SMA 크로스오버 백테스트 엔진
│   ├─ format.ts       # 통화/퍼센트/시총 포매팅 (KRW/USD)
│   └─ ai/
│       ├─ agents.ts   # 에이전트 페르소나·프롬프트·데모 대본
│       └─ client.ts   # 제공사 무관 SSE 스트리밍 (BYOK)
├─ components/
│   ├─ charts.tsx      # 순수 SVG 차트 라이브러리
│   ├─ ui.tsx          # Card·StatTile·Sidebar·Topbar·모달
│   └─ icons.tsx
├─ pages/          # Dashboard · StockAnalysis · ResearchDesk · Portfolio · Backtest
├─ store.tsx       # 해시 라우팅 + AI 설정 컨텍스트
└─ types.ts
```

---

## 📊 구현 하이라이트

- **결정론적 데이터 생성** — 시드 PRNG(mulberry32) + Box–Muller 정규분포로 종목별 OHLC를 생성하되, 마지막 종가가 정해진 현재가에 정확히 수렴하도록 스케일링. 새로고침해도 데이터가 동일합니다.
- **실전형 퀀트 지표** — 일간수익률 기반 연율 변동성, 샤프(무위험 3%), 최대낙폭, KOSPI 대비 베타, 종목 간 상관계수 행렬을 직접 계산.
- **접근성 있는 색 체계** — 검증된 데이터-viz 팔레트의 다크 스텝을 사용(색맹 대비 ΔE, 대비비 통과). 상승=초록 / 하락=빨강.
- **반응형 차트** — `ResizeObserver`로 실제 픽셀 폭을 측정해 마크를 선명하게 유지, 크로스헤어+툴팁 제공.
- **키보드 내비게이션** — `1`~`5`로 페이지 전환.

---

## 🚀 로컬 실행

```bash
npm install
npm run dev        # 개발 서버
npm run build      # 타입체크 + 프로덕션 빌드
npm run preview    # 빌드 결과 미리보기
```

로컬에서 루트 경로로 열려면 base를 바꿔 실행:
```bash
BASE_PATH=/ npm run build && npm run preview
```

## 🔑 AI 라이브 모드 사용법

1. 사이드바 하단 **“API 키 연결”** 클릭
2. 제공사 선택(Anthropic / OpenAI) → 키 입력 → 모델 선택
3. **AI 리서치 데스크**에서 “리서치 실행” → 실시간 토론 스트리밍

키가 없으면 자동으로 데모 모드로 동작합니다.

---

## ⚠️ 면책

본 프로젝트는 **포트폴리오/교육용 데모**입니다. 시장 데이터는 실제 시세가 아닌 **시뮬레이션 스냅샷**이며, AI 출력은 투자 자문이 아닙니다.

---

<details>
<summary><b>English summary</b></summary>

**AlphaDesk** is a full-stack fintech dashboard whose centerpiece is a **multi-agent AI research desk**: four analyst personas (Bull, Bear, Risk Manager, Portfolio Manager) debate a stock grounded in real metrics and produce a risk-adjusted verdict (rating, target price, conviction, position size).

- **React 18 + TypeScript (strict) + Vite 5**, only two runtime deps.
- **All charts hand-built in SVG** (sparkline, area, candlestick, donut, diverging bars, correlation heatmap, radial gauge) with crosshair tooltips and responsive sizing.
- **Works fully in demo mode with no key**; **BYOK live mode** streams the debate directly from the browser to Anthropic/OpenAI (key stored only in `localStorage`).
- Five views: **Market Dashboard, Stock Analysis, AI Research Desk, Portfolio & Risk, Strategy Backtest**.
- Deterministic simulated market data (seeded PRNG); real quant metrics (volatility, Sharpe, max drawdown, beta, correlation); SMA-crossover backtester.
- Deployed as a static site to GitHub Pages (`gh-pages` branch) — no backend.

Market data is a simulated snapshot; outputs are educational, not investment advice.

</details>
