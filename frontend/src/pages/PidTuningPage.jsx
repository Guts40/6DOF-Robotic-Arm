import React, { useEffect, useState } from 'react';
import { Play, Activity } from 'lucide-react';
import { apiPost } from '../api';

const JOINTS = [
  { key: 'waist', label: 'Waist', min: 0, max: 180 },
  { key: 'shoulder', label: 'Shoulder', min: 0, max: 180 },
  { key: 'elbow', label: 'Elbow', min: 0, max: 180 },
  { key: 'wrist_pitch', label: 'Wrist Pitch', min: 0, max: 180 },
  { key: 'wrist_roll', label: 'Wrist Roll', min: 0, max: 180 },
  { key: 'gripper', label: 'Gripper', min: 0, max: 90 },
];

function LineChartSVG({ title, series, xValues, height = 210 }) {
  const w = 560;
  const h = height;
  const pad = { l: 42, r: 16, t: 16, b: 26 };
  const plotW = w - pad.l - pad.r;
  const plotH = h - pad.t - pad.b;

  const allVals = series.flatMap((s) => s.data);
  const minY = Math.min(...allVals, 0);
  const maxY = Math.max(...allVals, 1);
  const spanY = maxY - minY || 1;
  const n = Math.max(1, (xValues?.length || 2) - 1);

  const toPath = (arr) =>
    arr
      .map((v, i) => {
        const x = pad.l + (i / n) * plotW;
        const y = pad.t + plotH - ((v - minY) / spanY) * plotH;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3.5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">{title}</span>
        <div className="flex items-center gap-3 text-[10px] font-mono-num">
          {series.map((s) => (
            <span key={s.name} className="flex items-center gap-1 text-slate-400">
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
                {val.toFixed(0)}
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
        <text x={pad.l} y={h - 6} fill="#64748B" fontSize="9" fontFamily="JetBrains Mono">0.0s</text>
        <text x={w - pad.r} y={h - 6} textAnchor="end" fill="#64748B" fontSize="9" fontFamily="JetBrains Mono">
          {(xValues?.[xValues.length - 1] ?? 2.5).toFixed(1)}s
        </text>
      </svg>
    </div>
  );
}

export default function PidTuningPage({ state }) {
  const [kp, setKp] = useState(state?.pid_gains?.kp ?? 1.2);
  const [ki, setKi] = useState(state?.pid_gains?.ki ?? 0.15);
  const [kd, setKd] = useState(state?.pid_gains?.kd ?? 0.25);
  const [jointKey, setJointKey] = useState('shoulder');
  const [target, setTarget] = useState(120);
  const [dt, setDt] = useState(0.05);
  const [sim, setSim] = useState(null);
  const [executing, setExecuting] = useState(false);

  const jointMeta = JOINTS.find((j) => j.key === jointKey) || JOINTS[0];
  const curAngle = state?.joints?.[jointKey] ?? 90;

  useEffect(() => {
    let active = true;
    apiPost('/api/pid/simulate', { joint: jointKey, target, kp, ki, kd, dt })
      .then((res) => {
        if (active) setSim(res);
      })
      .catch(console.error);
    return () => {
      active = false;
    };
  }, [jointKey, target, kp, ki, kd, dt, curAngle]);

  const handleExecute = async () => {
    setExecuting(true);
    try {
      await apiPost('/api/pid/execute', { joint: jointKey, target, kp, ki, kd, dt });
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-3">
        {/* Gains & Target */}
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-200">
            <Activity className="w-4 h-4 text-[#34D399]" />
            <span>PID Gains &amp; Setpoint</span>
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Proportional (Kp)</span>
              <span className="text-[#34D399]">{kp.toFixed(2)}</span>
            </div>
            <input type="range" min="0" max="5" step="0.05" value={kp} onChange={(e) => setKp(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Integral (Ki)</span>
              <span className="text-[#22D3EE]">{ki.toFixed(2)}</span>
            </div>
            <input type="range" min="0" max="2" step="0.01" value={ki} onChange={(e) => setKi(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Derivative (Kd)</span>
              <span className="text-amber-400">{kd.toFixed(2)}</span>
            </div>
            <input type="range" min="0" max="2" step="0.01" value={kd} onChange={(e) => setKd(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          <div className="pt-2 border-t border-[#1F242D] space-y-2.5">
            <div>
              <label className="block text-[11px] font-mono-num text-slate-400 mb-1">PREVIEW JOINT</label>
              <select
                value={jointKey}
                onChange={(e) => {
                  const k = e.target.value;
                  setJointKey(k);
                  setTarget(state?.joints?.[k] ?? 90);
                }}
                className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs text-slate-200"
              >
                {JOINTS.map((j) => (
                  <option key={j.key} value={j.key}>{j.label}</option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs font-mono-num mb-1">
                <span className="text-slate-400">Target {jointMeta.label}</span>
                <span className="text-slate-100">{curAngle}° → {target}°</span>
              </div>
              <input
                type="range"
                min={jointMeta.min}
                max={jointMeta.max}
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
                className="robo-slider w-full"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono-num text-slate-400 mb-1">LOOP dt (s)</label>
              <select
                value={dt}
                onChange={(e) => setDt(Number(e.target.value))}
                className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs font-mono-num text-slate-200"
              >
                {[0.02, 0.03, 0.05, 0.08, 0.1].map((v) => (
                  <option key={v} value={v}>{v.toFixed(2)}s</option>
                ))}
              </select>
            </div>

            <button
              onClick={handleExecute}
              disabled={executing}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded bg-[#15221E] hover:bg-[#1C2E28] border border-[#34D399]/40 text-xs font-semibold text-[#34D399] disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{executing ? 'Executing Trajectory...' : `Execute PID (${curAngle}° → ${target}°)`}</span>
            </button>
          </div>
        </div>

        {/* Graphs + Metrics */}
        <div className="space-y-3">
          {sim && (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-[#11141A] border border-[#1F242D] rounded-lg px-3 py-2">
                  <div className="text-[10px] font-mono-num text-slate-400">CURRENT → TARGET</div>
                  <div className="text-lg font-mono-num font-semibold text-slate-100">{curAngle}° → {target}°</div>
                </div>
                <div className="bg-[#11141A] border border-[#1F242D] rounded-lg px-3 py-2">
                  <div className="text-[10px] font-mono-num text-slate-400">OVERSHOOT</div>
                  <div className="text-lg font-mono-num font-semibold text-amber-400">{sim.overshoot_pct.toFixed(1)}%</div>
                </div>
                <div className="bg-[#11141A] border border-[#1F242D] rounded-lg px-3 py-2">
                  <div className="text-[10px] font-mono-num text-slate-400">STEADY-STATE ERROR</div>
                  <div className="text-lg font-mono-num font-semibold text-[#34D399]">{sim.steady_error.toFixed(2)}°</div>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                <LineChartSVG
                  title="Step Response & Setpoint"
                  xValues={sim.t}
                  series={[
                    { name: 'Setpoint', data: sim.t.map(() => target), color: '#F59E0B', dash: '4 4', width: 1.5 },
                    { name: 'Angle (°)', data: sim.pos, color: '#34D399', width: 2.2 },
                    { name: 'u(t)', data: sim.u, color: '#22D3EE', width: 1.4 },
                  ]}
                />
                <LineChartSVG
                  title="PID Terms & Error"
                  xValues={sim.t}
                  series={[
                    { name: 'Error', data: sim.err, color: '#EF4444', width: 1.6 },
                    { name: 'P', data: sim.p, color: '#22D3EE', width: 1.6 },
                    { name: 'I', data: sim.i, color: '#F59E0B', width: 1.6 },
                    { name: 'D', data: sim.d, color: '#34D399', width: 1.6 },
                  ]}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3.5 overflow-x-auto">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-2">
            6-DOF PID Configuration Table
          </div>
          <table className="w-full text-xs font-mono-num text-left">
            <thead className="text-slate-400 border-b border-[#1F242D]">
              <tr>
                <th className="py-1.5">Joint</th>
                <th>Current</th>
                <th>Target</th>
                <th>Limits</th>
                <th>Kp / Ki / Kd</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F242D]/60">
              {JOINTS.map((j) => (
                <tr key={j.key}>
                  <td className="py-1.5 text-slate-200">{j.label}</td>
                  <td className="text-[#34D399]">{state?.joints?.[j.key] ?? 90}°</td>
                  <td className="text-slate-300">{j.key === jointKey ? `${target}°` : `${state?.joints?.[j.key] ?? 90}°`}</td>
                  <td className="text-slate-500">{j.min}–{j.max}°</td>
                  <td className="text-slate-400">{kp.toFixed(2)} / {ki.toFixed(2)} / {kd.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3.5 overflow-auto max-h-64">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-2">
            PID Telemetry Time-Series
          </div>
          <table className="w-full text-[11px] font-mono-num text-left">
            <thead className="text-slate-400 border-b border-[#1F242D]">
              <tr>
                <th className="py-1">t (s)</th>
                <th>Angle</th>
                <th>Error</th>
                <th>P</th>
                <th>I</th>
                <th>D</th>
                <th>u(t)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F242D]/60">
              {sim?.t?.map((tv, i) => (
                <tr key={i}>
                  <td className="py-1 text-slate-400">{tv.toFixed(2)}</td>
                  <td className="text-[#34D399]">{sim.pos[i].toFixed(1)}°</td>
                  <td className="text-slate-300">{sim.err[i].toFixed(1)}</td>
                  <td className="text-[#22D3EE]">{sim.p[i].toFixed(1)}</td>
                  <td className="text-amber-400">{sim.i[i].toFixed(1)}</td>
                  <td className="text-[#34D399]">{sim.d[i].toFixed(1)}</td>
                  <td className="text-slate-200">{sim.u[i].toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
