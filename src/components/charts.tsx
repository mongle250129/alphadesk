import { useLayoutEffect, useRef, useState } from "react";
import type { Bar } from "../types";

/* ------------------------------------------------------------------ */
/* measure hook — keeps SVG marks crisp at real pixel width           */
/* ------------------------------------------------------------------ */
function useMeasure<T extends HTMLElement>(): [React.RefObject<T>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(600);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const el = ref.current;
    const ro = new ResizeObserver((entries) => {
      const cw = entries[0].contentRect.width;
      if (cw > 0) setW(cw);
    });
    ro.observe(el);
    setW(el.clientWidth || 600);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

interface TipState {
  x: number;
  y: number;
  rows: { k: string; v: string; c?: string }[];
  title?: string;
}
function Tip({ tip }: { tip: TipState | null }) {
  if (!tip) return null;
  return (
    <div className="tip" style={{ left: tip.x, top: tip.y }}>
      {tip.title && (
        <div className="k mono" style={{ marginBottom: 4, fontSize: 11 }}>
          {tip.title}
        </div>
      )}
      {tip.rows.map((r, i) => (
        <div className="r" key={i}>
          <span className="k">
            {r.c && (
              <span
                className="dot"
                style={{ display: "inline-block", background: r.c, marginRight: 6 }}
              />
            )}
            {r.k}
          </span>
          <span className="tnum">{r.v}</span>
        </div>
      ))}
    </div>
  );
}

const AX = "#898781";
const GRID = "#2c2c2a";

/* ------------------------------------------------------------------ */
/* Sparkline                                                          */
/* ------------------------------------------------------------------ */
export function Sparkline({
  data,
  width = 100,
  height = 30,
  color,
  full = false,
}: {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  /** stretch to container width (uses viewBox; keeps height fixed) */
  full?: boolean;
}) {
  if (data.length < 2) return <svg width={full ? "100%" : width} height={height} />;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const rng = max - min || 1;
  const stroke = color ?? (data[data.length - 1] >= data[0] ? "#12c04a" : "#f0555a");
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * (width - 2) + 1;
      const y = height - 2 - ((v - min) / rng) * (height - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg
      width={full ? "100%" : width}
      height={height}
      viewBox={full ? `0 0 ${width} ${height}` : undefined}
      preserveAspectRatio={full ? "none" : undefined}
      style={{ display: "block" }}
    >
      <polyline
        points={pts}
        fill="none"
        stroke={stroke}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect={full ? "non-scaling-stroke" : undefined}
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Area / line chart with crosshair                                   */
/* ------------------------------------------------------------------ */
export function AreaChart({
  data,
  height = 260,
  label,
  valueFmt = (v) => v.toFixed(0),
  overlays = [],
  baselineFirst = false,
}: {
  data: number[];
  height?: number;
  label?: (i: number) => string;
  valueFmt?: (v: number) => string;
  overlays?: { values: (number | null)[]; color: string; name: string }[];
  baselineFirst?: boolean;
}) {
  const [ref, w] = useMeasure<HTMLDivElement>();
  const [tip, setTip] = useState<TipState | null>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const padL = 8;
  const padR = 52;
  const padT = 12;
  const padB = 22;
  const iw = Math.max(10, w - padL - padR);
  const ih = height - padT - padB;

  const all = [...data, ...overlays.flatMap((o) => o.values.filter((v): v is number => v != null))];
  let min = Math.min(...all);
  let max = Math.max(...all);
  const pad = (max - min) * 0.08 || 1;
  min -= pad;
  max += pad;
  const rng = max - min || 1;

  const X = (i: number) => padL + (i / (data.length - 1)) * iw;
  const Y = (v: number) => padT + ih - ((v - min) / rng) * ih;

  const up = data[data.length - 1] >= data[0];
  const color = up ? "#12c04a" : "#f0555a";

  const line = data.map((v, i) => `${i === 0 ? "M" : "L"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${X(data.length - 1).toFixed(1)} ${(padT + ih).toFixed(1)} L${X(0).toFixed(1)} ${(padT + ih).toFixed(1)} Z`;

  const ticks = 4;
  const gridVals = Array.from({ length: ticks + 1 }, (_, i) => min + (rng * i) / ticks);

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    let idx = Math.round(((px - padL) / iw) * (data.length - 1));
    idx = Math.max(0, Math.min(data.length - 1, idx));
    setHoverX(idx);
    const rows = [{ k: "종가", v: valueFmt(data[idx]), c: color }];
    overlays.forEach((o) => {
      if (o.values[idx] != null) rows.push({ k: o.name, v: valueFmt(o.values[idx] as number), c: o.color });
    });
    setTip({ x: e.clientX, y: e.clientY, rows, title: label ? label(idx) : `#${idx}` });
  };

  const gid = `ag-${up ? "u" : "d"}`;
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <svg
        width={w}
        height={height}
        onMouseMove={onMove}
        onMouseLeave={() => {
          setTip(null);
          setHoverX(null);
        }}
        style={{ display: "block", cursor: "crosshair" }}
      >
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.28} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        {gridVals.map((gv, i) => (
          <g key={i}>
            <line x1={padL} x2={padL + iw} y1={Y(gv)} y2={Y(gv)} stroke={GRID} strokeWidth={1} />
            <text x={padL + iw + 6} y={Y(gv) + 3.5} fill={AX} fontSize={10.5} className="tnum">
              {valueFmt(gv)}
            </text>
          </g>
        ))}
        {baselineFirst && (
          <line
            x1={padL}
            x2={padL + iw}
            y1={Y(data[0])}
            y2={Y(data[0])}
            stroke={AX}
            strokeWidth={1}
            strokeDasharray="3 3"
            opacity={0.5}
          />
        )}
        <path d={area} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {overlays.map((o, k) => {
          const seg: string[] = [];
          let started = false;
          o.values.forEach((v, i) => {
            if (v == null) {
              started = false;
              return;
            }
            seg.push(`${started ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`);
            started = true;
          });
          return (
            <path key={k} d={seg.join(" ")} fill="none" stroke={o.color} strokeWidth={1.5} opacity={0.9} />
          );
        })}
        {hoverX != null && (
          <g>
            <line x1={X(hoverX)} x2={X(hoverX)} y1={padT} y2={padT + ih} stroke={AX} strokeWidth={1} opacity={0.6} />
            <circle cx={X(hoverX)} cy={Y(data[hoverX])} r={4} fill={color} stroke="#0d0d0d" strokeWidth={2} />
          </g>
        )}
      </svg>
      {overlays.length > 0 && (
        <div className="legend" style={{ marginTop: 8 }}>
          <span className="l">
            <span className="dot" style={{ background: color }} /> 종가
          </span>
          {overlays.map((o) => (
            <span className="l" key={o.name}>
              <span className="dot" style={{ background: o.color }} /> {o.name}
            </span>
          ))}
        </div>
      )}
      <Tip tip={tip} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Candlestick + volume                                               */
/* ------------------------------------------------------------------ */
export function CandleChart({
  bars,
  height = 300,
  label,
  valueFmt = (v) => v.toFixed(0),
  overlays = [],
}: {
  bars: Bar[];
  height?: number;
  label?: (i: number) => string;
  valueFmt?: (v: number) => string;
  overlays?: { values: (number | null)[]; color: string; name: string }[];
}) {
  const [ref, w] = useMeasure<HTMLDivElement>();
  const [tip, setTip] = useState<TipState | null>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const padL = 8;
  const padR = 54;
  const padT = 10;
  const volH = 46;
  const gap = 10;
  const padB = 20;
  const iw = Math.max(10, w - padL - padR);
  const priceH = height - padT - volH - gap - padB;

  const highs = bars.map((b) => b.h);
  const lows = bars.map((b) => b.l);
  const ovVals = overlays.flatMap((o) => o.values.filter((v): v is number => v != null));
  let min = Math.min(...lows, ...ovVals);
  let max = Math.max(...highs, ...ovVals);
  const pad = (max - min) * 0.06 || 1;
  min -= pad;
  max += pad;
  const rng = max - min || 1;
  const maxVol = Math.max(...bars.map((b) => b.v));

  const X = (i: number) => padL + ((i + 0.5) / bars.length) * iw;
  const Y = (v: number) => padT + priceH - ((v - min) / rng) * priceH;
  const cw = Math.max(1.2, (iw / bars.length) * 0.62);
  const volTop = padT + priceH + gap;

  const ticks = 4;
  const gridVals = Array.from({ length: ticks + 1 }, (_, i) => min + (rng * i) / ticks);

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    let idx = Math.floor(((px - padL) / iw) * bars.length);
    idx = Math.max(0, Math.min(bars.length - 1, idx));
    setHoverX(idx);
    const b = bars[idx];
    setTip({
      x: e.clientX,
      y: e.clientY,
      title: label ? label(idx) : `#${idx}`,
      rows: [
        { k: "시", v: valueFmt(b.o) },
        { k: "고", v: valueFmt(b.h) },
        { k: "저", v: valueFmt(b.l) },
        { k: "종", v: valueFmt(b.c), c: b.c >= b.o ? "#12c04a" : "#f0555a" },
      ],
    });
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <svg
        width={w}
        height={height}
        onMouseMove={onMove}
        onMouseLeave={() => {
          setTip(null);
          setHoverX(null);
        }}
        style={{ display: "block", cursor: "crosshair" }}
      >
        {gridVals.map((gv, i) => (
          <g key={i}>
            <line x1={padL} x2={padL + iw} y1={Y(gv)} y2={Y(gv)} stroke={GRID} strokeWidth={1} />
            <text x={padL + iw + 6} y={Y(gv) + 3.5} fill={AX} fontSize={10.5} className="tnum">
              {valueFmt(gv)}
            </text>
          </g>
        ))}
        {overlays.map((o, k) => {
          const seg: string[] = [];
          let started = false;
          o.values.forEach((v, i) => {
            if (v == null) {
              started = false;
              return;
            }
            seg.push(`${started ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`);
            started = true;
          });
          return <path key={k} d={seg.join(" ")} fill="none" stroke={o.color} strokeWidth={1.5} opacity={0.9} />;
        })}
        {bars.map((b, i) => {
          const up = b.c >= b.o;
          const col = up ? "#12c04a" : "#f0555a";
          const x = X(i);
          const yO = Y(b.o);
          const yC = Y(b.c);
          const bodyTop = Math.min(yO, yC);
          const bodyH = Math.max(1, Math.abs(yC - yO));
          const vh = (b.v / maxVol) * volH;
          return (
            <g key={i}>
              <line x1={x} x2={x} y1={Y(b.h)} y2={Y(b.l)} stroke={col} strokeWidth={1} opacity={0.85} />
              <rect x={x - cw / 2} y={bodyTop} width={cw} height={bodyH} fill={col} rx={0.5} />
              <rect
                x={x - cw / 2}
                y={volTop + volH - vh}
                width={cw}
                height={vh}
                fill={col}
                opacity={0.28}
                rx={0.5}
              />
            </g>
          );
        })}
        <line x1={padL} x2={padL + iw} y1={volTop + volH} y2={volTop + volH} stroke={GRID} strokeWidth={1} />
        {hoverX != null && (
          <line x1={X(hoverX)} x2={X(hoverX)} y1={padT} y2={volTop + volH} stroke={AX} strokeWidth={1} opacity={0.5} />
        )}
      </svg>
      {overlays.length > 0 && (
        <div className="legend" style={{ marginTop: 6 }}>
          {overlays.map((o) => (
            <span className="l" key={o.name}>
              <span className="dot" style={{ background: o.color }} /> {o.name}
            </span>
          ))}
        </div>
      )}
      <Tip tip={tip} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Donut                                                              */
/* ------------------------------------------------------------------ */
export function Donut({
  segments,
  size = 200,
  thickness = 26,
  centerLabel,
  centerValue,
}: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const [tip, setTip] = useState<TipState | null>(null);
  const [hi, setHi] = useState<number | null>(null);
  const total = segments.reduce((a, b) => a + b.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = size / 2;
  const circ = 2 * Math.PI * r;
  let off = 0;
  const gapDeg = 2;
  return (
    <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
      <div style={{ position: "relative", width: size, height: size, flex: "none" }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          {segments.map((s, i) => {
            const frac = s.value / total;
            const len = circ * frac;
            const gap = (gapDeg / 360) * circ;
            const dash = `${Math.max(0, len - gap)} ${circ - Math.max(0, len - gap)}`;
            const el = (
              <circle
                key={i}
                cx={c}
                cy={c}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={hi === i ? thickness + 4 : thickness}
                strokeDasharray={dash}
                strokeDashoffset={-off}
                onMouseMove={(e) =>
                  setTip({
                    x: e.clientX,
                    y: e.clientY,
                    rows: [
                      { k: s.label, v: `${((frac) * 100).toFixed(1)}%`, c: s.color },
                    ],
                  })
                }
                onMouseEnter={() => setHi(i)}
                onMouseLeave={() => {
                  setHi(null);
                  setTip(null);
                }}
                style={{ transition: "stroke-width .1s", cursor: "pointer" }}
              />
            );
            off += len;
            return el;
          })}
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            textAlign: "center",
          }}
        >
          <div>
            {centerLabel && <div className="muted" style={{ fontSize: 11 }}>{centerLabel}</div>}
            {centerValue && <div style={{ fontSize: 20, fontWeight: 650 }} className="tnum">{centerValue}</div>}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 150, flex: 1 }}>
        {segments.map((s, i) => (
          <div
            key={i}
            style={{ display: "flex", alignItems: "center", gap: 9, opacity: hi == null || hi === i ? 1 : 0.5 }}
            onMouseEnter={() => setHi(i)}
            onMouseLeave={() => setHi(null)}
          >
            <span className="dot" style={{ background: s.color }} />
            <span style={{ fontSize: 12.5, flex: 1 }}>{s.label}</span>
            <span className="tnum muted" style={{ fontSize: 12.5 }}>
              {((s.value / total) * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
      <Tip tip={tip} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Horizontal bars (signed / diverging supported)                    */
/* ------------------------------------------------------------------ */
export function BarsH({
  items,
  signed = false,
  fmt = (v) => v.toFixed(2),
  height = 34,
}: {
  items: { label: string; value: number; color?: string; sub?: string }[];
  signed?: boolean;
  fmt?: (v: number) => string;
  height?: number;
}) {
  const maxAbs = Math.max(...items.map((i) => Math.abs(i.value)), 0.0001);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {items.map((it, i) => {
        const frac = Math.abs(it.value) / maxAbs;
        const color = it.color ?? (it.value >= 0 ? "#12c04a" : "#f0555a");
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, height }}>
            <div style={{ width: 92, fontSize: 12.5, flex: "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {it.label}
              {it.sub && <div className="muted" style={{ fontSize: 10.5 }}>{it.sub}</div>}
            </div>
            <div style={{ flex: 1, position: "relative", height: 20 }}>
              {signed && <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 1, background: "#383835" }} />}
              <div
                style={{
                  position: "absolute",
                  top: 3,
                  height: 14,
                  borderRadius: 4,
                  background: color,
                  ...(signed
                    ? it.value >= 0
                      ? { left: "50%", width: `${(frac * 50).toFixed(1)}%` }
                      : { right: "50%", width: `${(frac * 50).toFixed(1)}%` }
                    : { left: 0, width: `${(frac * 100).toFixed(1)}%` }),
                }}
              />
            </div>
            <div className="tnum" style={{ width: 62, textAlign: "right", fontSize: 12.5, color, fontWeight: 600 }}>
              {fmt(it.value)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Radial gauge (0–100)                                               */
/* ------------------------------------------------------------------ */
export function Gauge({
  value,
  size = 132,
  label,
  color = "#3987e5",
  suffix = "",
}: {
  value: number;
  size?: number;
  label?: string;
  color?: string;
  suffix?: string;
}) {
  const stroke = 11;
  const r = (size - stroke) / 2 - 2;
  const c = size / 2;
  const startA = 135;
  const sweep = 270;
  const rad = (a: number) => (a * Math.PI) / 180;
  const pt = (a: number) => [c + r * Math.cos(rad(a)), c + r * Math.sin(rad(a))];
  const arc = (a0: number, a1: number) => {
    const [x0, y0] = pt(a0);
    const [x1, y1] = pt(a1);
    const large = a1 - a0 > 180 ? 1 : 0;
    return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  };
  const v = Math.max(0, Math.min(100, value));
  const endA = startA + (sweep * v) / 100;
  return (
    <div style={{ width: size, textAlign: "center" }}>
      <svg width={size} height={size * 0.82} viewBox={`0 0 ${size} ${size * 0.82}`}>
        <path d={arc(startA, startA + sweep)} fill="none" stroke="#26261f" strokeWidth={stroke} strokeLinecap="round" />
        <path d={arc(startA, endA)} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" />
        <text x={c} y={c - 2} textAnchor="middle" fontSize={26} fontWeight={650} fill="#fff" className="tnum">
          {value.toFixed(0)}
          <tspan fontSize={13} fill="#898781">
            {suffix}
          </tspan>
        </text>
        {label && (
          <text x={c} y={c + 18} textAnchor="middle" fontSize={11} fill="#898781">
            {label}
          </text>
        )}
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Correlation heatmap                                                */
/* ------------------------------------------------------------------ */
export function Heatmap({
  labels,
  matrix,
}: {
  labels: string[];
  matrix: number[][];
}) {
  const [tip, setTip] = useState<TipState | null>(null);
  const n = labels.length;
  const cell = 40;
  const lab = 52;
  const size = lab + n * cell;
  // diverging blue(neg)↔red(pos), gray midpoint
  const colorFor = (v: number) => {
    const t = Math.max(-1, Math.min(1, v));
    if (t >= 0) {
      const a = t;
      return `rgb(${Math.round(56 + 174 * a)},${Math.round(56 + 20 * a)},${Math.round(53 + 20 * a)})`;
    }
    const a = -t;
    return `rgb(${Math.round(56 + 1 * a)},${Math.round(56 + 79 * a)},${Math.round(53 + 176 * a)})`;
  };
  return (
    <div style={{ position: "relative", overflowX: "auto" }}>
      <svg width={size} height={size}>
        {labels.map((l, i) => (
          <text key={"c" + i} x={lab + i * cell + cell / 2} y={lab - 8} textAnchor="middle" fontSize={11} fill={AX}>
            {l}
          </text>
        ))}
        {labels.map((l, i) => (
          <text key={"r" + i} x={lab - 8} y={lab + i * cell + cell / 2 + 4} textAnchor="end" fontSize={11} fill={AX}>
            {l}
          </text>
        ))}
        {matrix.map((row, i) =>
          row.map((v, j) => (
            <g key={`${i}-${j}`}>
              <rect
                x={lab + j * cell + 2}
                y={lab + i * cell + 2}
                width={cell - 4}
                height={cell - 4}
                rx={5}
                fill={colorFor(v)}
                onMouseMove={(e) =>
                  setTip({
                    x: e.clientX,
                    y: e.clientY,
                    rows: [{ k: `${labels[i]} · ${labels[j]}`, v: v.toFixed(2) }],
                  })
                }
                onMouseLeave={() => setTip(null)}
                style={{ cursor: "pointer" }}
              />
              <text
                x={lab + j * cell + cell / 2}
                y={lab + i * cell + cell / 2 + 4}
                textAnchor="middle"
                fontSize={10.5}
                fill={Math.abs(v) > 0.55 ? "#fff" : "#c3c2b7"}
                className="tnum"
                style={{ pointerEvents: "none" }}
              >
                {v.toFixed(2)}
              </text>
            </g>
          ))
        )}
      </svg>
      <Tip tip={tip} />
    </div>
  );
}
