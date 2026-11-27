import React, { useState } from 'react';
import { LabHeader, EquationsPanel, WaveformChart } from '../components/LabWidgets';
import { simulateRcResponse, simulateRlcStep, calcRcCutoffHz } from '../utils/labMath';

export default function RcFilterLabPage() {
  const [rOhm, setROhm] = useState(10000);
  const [cNf, setCNf] = useState(100);
  const [freqHz, setFreqHz] = useState(100);
  const [waveform, setWaveform] = useState('square');
  const [mode, setMode] = useState('lowpass');

  // RLC section
  const [rlcR, setRlcR] = useState(100);
  const [rlcLmH, setRlcLmH] = useState(10);
  const [rlcCuF, setRlcCuF] = useState(1);

  const cFarad = cNf * 1e-9;
  const rc = simulateRcResponse(mode, waveform, rOhm, cFarad, freqHz, 5);
  const fcHz = calcRcCutoffHz(rOhm, cFarad);

  let regimeText = 'τ ≈ T: transition / filtering';
  if (rc.tau < rc.period / 5) {
    regimeText =
      mode === 'lowpass'
        ? 'τ ≪ T: output follows input with rounded edges'
        : 'τ ≪ T: high-pass acts as differentiator (spikes at edges)';
  } else if (rc.tau > 5 * rc.period) {
    regimeText =
      mode === 'lowpass'
        ? 'τ ≫ T: low-pass acts as integrator (triangle-like output)'
        : 'τ ≫ T: high-pass passes AC waveform with minimal tilt';
  }

  const rlc = simulateRlcStep(rlcR, rlcLmH * 1e-3, rlcCuF * 1e-6);

  return (
    <div className="space-y-3">
      <LabHeader
        title="RC Filter, Integrator & Differentiator Lab (Units I & II)"
        subtitle="Explore first-order RC time constant τ = RC and second-order RLC damping regimes"
        badge="SIMULATION"
      />

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-3">
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Resistance R</span>
              <span className="text-[#34D399]">{(rOhm / 1000).toFixed(1)} kΩ</span>
            </div>
            <input type="range" min="100" max="100000" step="100" value={rOhm} onChange={(e) => setROhm(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Capacitance C</span>
              <span className="text-[#22D3EE]">{cNf} nF</span>
            </div>
            <input type="range" min="1" max="1000" step="1" value={cNf} onChange={(e) => setCNf(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Input Frequency</span>
              <span className="text-slate-200">{freqHz} Hz</span>
            </div>
            <input type="range" min="10" max="2000" step="10" value={freqHz} onChange={(e) => setFreqHz(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          <div>
            <label className="block text-[10px] font-mono-num text-slate-400 mb-1">INPUT WAVEFORM</label>
            <select
              value={waveform}
              onChange={(e) => setWaveform(e.target.value)}
              className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs text-slate-200"
            >
              {['sine', 'step', 'pulse', 'square', 'ramp', 'exponential'].map((w) => (
                <option key={w} value={w}>{w.toUpperCase()}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setMode('lowpass')}
              className={`py-1.5 rounded text-xs font-mono-num border ${
                mode === 'lowpass' ? 'bg-[#15221E] border-[#34D399]/40 text-[#34D399]' : 'bg-[#090B0E] border-[#1F242D] text-slate-400'
              }`}
            >
              Low-Pass (Int)
            </button>
            <button
              onClick={() => setMode('highpass')}
              className={`py-1.5 rounded text-xs font-mono-num border ${
                mode === 'highpass' ? 'bg-[#15221E] border-[#34D399]/40 text-[#34D399]' : 'bg-[#090B0E] border-[#1F242D] text-slate-400'
              }`}
            >
              High-Pass (Diff)
            </button>
          </div>

          <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs space-y-1">
            <div>τ = RC = <span className="text-[#34D399]">{(rc.tau * 1000).toFixed(3)} ms</span> &nbsp;|&nbsp; fc = <span className="text-[#22D3EE]">{fcHz.toFixed(1)} Hz</span></div>
            <div>T = 1/f = <span className="text-[#22D3EE]">{(rc.period * 1000).toFixed(2)} ms</span></div>
            <div className="text-amber-300 text-[11px] pt-1">{regimeText}</div>
          </div>
        </div>

        <WaveformChart
          title={`RC ${mode === 'lowpass' ? 'Low-Pass / Integrator' : 'High-Pass / Differentiator'} Response`}
          xMinLabel="0 ms"
          xMaxLabel={`${(rc.duration * 1000).toFixed(1)} ms`}
          yUnit="V"
          series={[
            { name: 'Vin', data: rc.vIn, color: '#64748B', dash: '4 4', width: 1.5 },
            { name: 'Vout', data: rc.vOut, color: '#34D399', width: 2.2 },
          ]}
        />
      </div>

      {/* RL / RLC Step Response */}
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-3">
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">RLC Step Damping</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono-num bg-[#15221E] text-[#34D399] border border-[#34D399]/30 uppercase">
              {rlc.damping}
            </span>
          </div>
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">R</span><span className="text-[#34D399]">{rlcR} Ω</span>
            </div>
            <input type="range" min="10" max="600" step="5" value={rlcR} onChange={(e) => setRlcR(Number(e.target.value))} className="robo-slider w-full" />
          </div>
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">L</span><span className="text-[#22D3EE]">{rlcLmH} mH</span>
            </div>
            <input type="range" min="1" max="50" step="1" value={rlcLmH} onChange={(e) => setRlcLmH(Number(e.target.value))} className="robo-slider w-full" />
          </div>
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">C</span><span className="text-amber-300">{rlcCuF} µF</span>
            </div>
            <input type="range" min="0.2" max="10" step="0.2" value={rlcCuF} onChange={(e) => setRlcCuF(Number(e.target.value))} className="robo-slider w-full" />
          </div>
          <div className="text-xs font-mono-num text-slate-400 space-y-1">
            <div>ζ = <span className="text-slate-100">{rlc.zeta.toFixed(3)}</span> &nbsp;|&nbsp; ωn = <span className="text-slate-100">{rlc.omegaN.toFixed(0)} rad/s</span></div>
            <div>Overshoot: <span className="text-amber-300">{rlc.overshootPct.toFixed(1)}%</span> &nbsp;|&nbsp; Ts ≈ <span className="text-[#34D399]">{(rlc.settlingTimeS * 1000).toFixed(2)} ms</span></div>
          </div>
        </div>

        <WaveformChart
          title="RLC Normalized Step Response"
          xMinLabel="0 ms"
          xMaxLabel={`${(rlc.duration * 1000).toFixed(2)} ms`}
          yUnit=""
          series={[
            { name: 'Step Target', data: rlc.y.map(() => 1), color: '#F59E0B', dash: '4 4', width: 1.5 },
            { name: 'Vc(t)', data: rlc.y, color: '#22D3EE', width: 2.2 },
          ]}
        />
      </div>

      <EquationsPanel
        equations={[
          'τ = R × C',
          'fc = 1 / (2π R C)',
          'Vout_LP(t) = Vc(t),  dVc/dt = (Vin − Vc) / τ',
          'ζ = (R / 2) × √(C / L)',
        ]}
      />
    </div>
  );
}
