import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Route } from "./types";
import { loadSettings, saveSettings, clearSettings, type AISettings } from "./lib/ai/client";

interface AppCtx {
  route: Route;
  navigate: (r: Route) => void;
  ai: AISettings | null;
  setAi: (s: AISettings | null) => void;
  keyModal: boolean;
  setKeyModal: (v: boolean) => void;
}

const Ctx = createContext<AppCtx | null>(null);

function parseHash(): Route {
  const h = location.hash.replace(/^#\/?/, "");
  const [page, symbol] = h.split("/");
  if (page === "stock") return { page: "stock", symbol: symbol || "005930" };
  if (page === "desk") return { page: "desk", symbol: symbol || "005930" };
  if (page === "portfolio") return { page: "portfolio" };
  if (page === "backtest") return { page: "backtest" };
  return { page: "dashboard" };
}

function toHash(r: Route): string {
  if (r.page === "stock") return `#/stock/${r.symbol ?? ""}`;
  if (r.page === "desk") return `#/desk/${r.symbol ?? ""}`;
  return `#/${r.page}`;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(parseHash());
  const [ai, setAiState] = useState<AISettings | null>(loadSettings());
  const [keyModal, setKeyModal] = useState(false);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const navigate = (r: Route) => {
    location.hash = toHash(r);
    setRoute(r);
    window.scrollTo({ top: 0 });
  };

  const setAi = (s: AISettings | null) => {
    if (s) saveSettings(s);
    else clearSettings();
    setAiState(s);
  };

  return (
    <Ctx.Provider value={{ route, navigate, ai, setAi, keyModal, setKeyModal }}>
      {children}
    </Ctx.Provider>
  );
}

export function useApp(): AppCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp outside provider");
  return c;
}
