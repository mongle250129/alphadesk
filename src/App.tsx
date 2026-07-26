import { useEffect, useState } from "react";
import { AppProvider, useApp } from "./store";
import { Sidebar, Topbar, ApiKeyModal } from "./components/ui";
import Dashboard from "./pages/Dashboard";
import StockAnalysis from "./pages/StockAnalysis";
import ResearchDesk from "./pages/ResearchDesk";
import Portfolio from "./pages/Portfolio";
import Backtest from "./pages/Backtest";
import { bySymbol } from "./data/stocks";

const TITLES: Record<string, { t: string; s: string }> = {
  dashboard: { t: "마켓 대시보드", s: "Market Overview · 시뮬레이션 데이터" },
  stock: { t: "종목 분석", s: "Stock Analysis" },
  desk: { t: "AI 리서치 데스크", s: "Multi-Agent Research Desk" },
  portfolio: { t: "포트폴리오", s: "Portfolio & Risk" },
  backtest: { t: "전략 백테스트", s: "Strategy Backtest" },
};

function Shell() {
  const { route, navigate } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const map: Record<string, () => void> = {
        "1": () => navigate({ page: "dashboard" }),
        "2": () => navigate({ page: "stock", symbol: route.symbol ?? "005930" }),
        "3": () => navigate({ page: "desk", symbol: route.symbol ?? "005930" }),
        "4": () => navigate({ page: "portfolio" }),
        "5": () => navigate({ page: "backtest" }),
      };
      map[e.key]?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate, route.symbol]);

  const meta = TITLES[route.page];
  const sub =
    (route.page === "stock" || route.page === "desk") && route.symbol
      ? `${bySymbol(route.symbol).name} · ${meta.s}`
      : meta.s;

  return (
    <div className="app">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="main">
        <Topbar title={meta.t} sub={sub} onMenu={() => setMenuOpen((v) => !v)} />
        <div className="content">
          {route.page === "dashboard" && <Dashboard />}
          {route.page === "stock" && <StockAnalysis symbol={route.symbol!} />}
          {route.page === "desk" && <ResearchDesk symbol={route.symbol!} />}
          {route.page === "portfolio" && <Portfolio />}
          {route.page === "backtest" && <Backtest />}
        </div>
      </div>
      <ApiKeyModal />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
