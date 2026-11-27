import React from 'react';

export function DsaHeader({ title, subtitle, badge = 'DEMO / SIMULATION' }) {
  const isLive = badge.toUpperCase().includes('LIVE');
  return (
    <div className="bg-[#11141A] border border-[#1F242D] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="text-sm font-semibold text-slate-100">{title}</div>
        <div className="text-xs text-slate-400 mt-0.5">{subtitle}</div>
      </div>
      <span
        className={`px-2.5 py-1 rounded text-[11px] font-mono-num font-semibold tracking-wider border ${
          isLive
            ? 'bg-emerald-500/15 text-[#34D399] border-[#34D399]/40'
            : 'bg-amber-500/15 text-amber-300 border-amber-400/40'
        }`}
      >
        {badge}
      </span>
    </div>
  );
}

export function WhereUsedCard({ text }) {
  return (
    <div className="bg-[#11141A] border border-[#1F242D] rounded-lg px-4 py-2.5 text-xs">
      <span className="font-mono-num text-[#34D399] font-semibold mr-2">WHERE THIS IS USED IN THE ARM:</span>
      <span className="text-slate-300">{text}</span>
    </div>
  );
}

export function ComplexityPanel({ rows = [] }) {
  return (
    <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3.5 overflow-x-auto">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-2">
        Complexity (Time &amp; Space)
      </div>
      <table className="w-full text-xs font-mono-num text-left">
        <thead className="text-slate-400 border-b border-[#1F242D]">
          <tr>
            <th className="py-1">Operation</th>
            <th>Best</th>
            <th>Average</th>
            <th>Worst</th>
            <th>Space</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1F242D]/60">
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="py-1 text-slate-200">{r.op}</td>
              <td className="text-[#34D399]">{r.best}</td>
              <td className="text-[#22D3EE]">{r.avg}</td>
              <td className="text-amber-300">{r.worst}</td>
              <td className="text-slate-300">{r.space}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CodePanel({ title = 'Implementation', code }) {
  return (
    <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3.5">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-2">
        {title}
      </div>
      <pre className="p-3 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-[11px] text-slate-300 overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}
