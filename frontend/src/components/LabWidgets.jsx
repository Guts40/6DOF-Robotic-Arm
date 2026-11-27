import React from 'react';

export function LabHeader({ title, subtitle, badge = 'SIMULATION' }) {
  const isMeasured = badge.toUpperCase().includes('MEASURED');
  return (
    <div className="bg-[#11141A] border border-[#1F242D] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="text-sm font-semibold text-slate-100">{title}</div>
        <div className="text-xs text-slate-400 mt-0.5">{subtitle}</div>
      </div>
      <span
        className={`px-2.5 py-1 rounded text-[11px] font-mono-num font-semibold tracking-wider border ${
          isMeasured
            ? 'bg-emerald-500/15 text-[#34D399] border-[#34D399]/40'
            : 'bg-amber-500/15 text-amber-300 border-amber-400/40'
        }`}
      >
        {badge}
      </span>
    </div>
  );
}

export function EquationsPanel({ equations = [] }) {
  return (
    <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3.5">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-2">
        Equations
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {equations.map((eq, i) => (
          <div
            key={i}
            className="px-3 py-1.5 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs text-[#22D3EE]"
          >
            {eq}
          </div>
        ))}
      </div>
    </div>
  );
}

export function WaveformChart({ title, series, xMinLabel = '0', xMaxLabel = 'T', yUnit = 'V', height = 220 }) {
  const w = 620;
  const h = height;
  const pad = { l: 46, r: 16, t: 18, b: 26 };
  const plotW = w - pad.l - pad.r;
  const plotH = h - pad.t - pad.b;

  const allVals = series.flatMap((s) => s.data);
  const minY = Math.min(...allVals, 0);
  const maxY = Math.max(...allVals, 1);
  const spanY = maxY - minY || 1;

  const toPath = (arr) => {
    const n = Math.max(1, arr.length - 1);
    return arr
      .map((v, i) => {
        const x = pad.l + (i / n) * plotW;
        const y = pad.t + plotH - ((v - minY) / spanY) * plotH;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  return (
    <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">{title}</span>
        <div className="flex items-center gap-3 text-[10px] font-mono-num">
          {series.map((s) => (
            <span key={s.name} className="flex items-center gap-1.5 text-slate-400">
              <span className="w-2.5 h-0.5 inline-block" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto bg-[#090B0E] rounded border border-[#1F242D]">
        {[0, 0.25, 0.5, 0.75, 1].map((r) => {
          const y = pad.t + r * plotH;
          const val = maxY - r * spanY;
          return (
            <g key={r}>
              <line x1={pad.l} y1={y} x2={w - pad.r} y2={y} stroke="#1F242D" strokeWidth="1" />
              <text x={pad.l - 6} y={y + 3} textAnchor="end" fill="#64748B" fontSize="9" fontFamily="JetBrains Mono">
                {val.toFixed(1)}{yUnit}
              </text>
            </g>
          );
        })}
        {series.map((s) => (
          <path
            key={s.name}
            d={toPath(s.data)}
            fill="none"
            stroke={s.color}
            strokeWidth={s.width || 2}
            strokeDasharray={s.dash || undefined}
          />
        ))}
        <text x={pad.l} y={h - 6} fill="#64748B" fontSize="9" fontFamily="JetBrains Mono">
          {xMinLabel}
        </text>
        <text x={w - pad.r} y={h - 6} textAnchor="end" fill="#64748B" fontSize="9" fontFamily="JetBrains Mono">
          {xMaxLabel}
        </text>
      </svg>
    </div>
  );
}
