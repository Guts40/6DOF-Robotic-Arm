import React, { useMemo, useState } from 'react';
import { Zap } from 'lucide-react';
import { LabHeader, EquationsPanel, WaveformChart } from '../components/LabWidgets';
import { calc555Astable, calc555Monostable } from '../utils/labMath';

export default function Timer555Page({ state, onChangeJoint }) {
  const [mode, setMode] = useState('astable'); // 'astable' | 'monostable' | 'servo'
  const [r1K, setR1K] = useState(10);
  const [r2K, setR2K] = useState(100);
  const [cUf, setCUf] = useState(1);
  const [triggeredAt, setTriggeredAt] = useState(0);

  const astable = calc555Astable(r1K * 1000, r2K * 1000, cUf * 1e-6, 5);
  const monoT = calc555Monostable(r1K * 1000, cUf * 1e-6);

  // Build true exponential astable Vc & Vout waveforms (2 cycles)
  const astableWave = useMemo(() => {
    const n = 200;
    const vc = [];
    const vout = [];
    const vcc = 5;
    const dutyFrac = astable.dutyPct / 100;
    const tauChg = (r1K + r2K) * 1000 * (cUf * 1e-6);
    const tauDis = r2K * 1000 * (cUf * 1e-6);
    for (let i = 0; i <= n; i++) {
      const cyc = ((i / n) * 2) % 1;
      if (cyc < dutyFrac) {
        const tChg = (cyc / dutyFrac) * astable.tHigh;
        vc.push(vcc - (vcc - astable.vLow) * Math.exp(-tChg / Math.max(1e-9, tauChg)));
        vout.push(vcc);
      } else {
        const tDis = ((cyc - dutyFrac) / Math.max(0.01, 1 - dutyFrac)) * astable.tLow;
        vc.push(astable.vHigh * Math.exp(-tDis / Math.max(1e-9, tauDis)));
        vout.push(0);
      }
    }
    return { vc, vout };
  }, [astable, r1K, r2K, cUf]);

  const monoWave = useMemo(() => {
    const n = 160;
    const vout = [];
    const vc = [];
    const vcc = 5;
    const tau = Math.max(1e-9, r1K * 1000 * (cUf * 1e-6));
    const trigStart = 0.15;
    const pulseFrac = 0.55;
    for (let i = 0; i <= n; i++) {
      const p = i / n;
      if (p < trigStart) {
        vout.push(0);
        vc.push(0);
      } else if (p < trigStart + pulseFrac) {
        const t = ((p - trigStart) / pulseFrac) * monoT;
        vout.push(triggeredAt >= 0 ? vcc : 0);
        vc.push(vcc * (1 - Math.exp(-t / tau)));
      } else {
        vout.push(0);
        vc.push(0);
      }
    }
    return { vout, vc };
  }, [triggeredAt, monoT, r1K, cUf]);

  // 555-to-Servo mapping: map T_high (or monoT) clamped 500-2500 us -> 0-180 deg
  const pulseUs = Math.min(2500, Math.max(500, monoT * 1e6));
  const mappedAngle = Math.round(((pulseUs - 500) / 2000) * 180);

  return (
    <div className="space-y-3">
      <LabHeader
        title="555 Timer Lab (Unit IV)"
        subtitle="Astable multivibrator, monostable one-shot, and 555-to-servo pulse width demo"
        badge="SIMULATION"
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'astable', label: 'Astable Mode' },
          { id: 'monostable', label: 'Monostable Mode' },
          { id: 'servo', label: '555 to Servo' },
        ].map((m) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={`px-3 py-1.5 rounded text-xs font-mono-num border ${
              mode === m.id
                ? 'bg-[#15221E] border-[#34D399]/40 text-[#34D399]'
                : 'bg-[#11141A] border-[#1F242D] text-slate-400'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-3">
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">R1</span><span className="text-[#34D399]">{r1K} kΩ</span>
            </div>
            <input type="range" min="0.5" max="100" step="0.5" value={r1K} onChange={(e) => setR1K(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          {mode === 'astable' && (
            <div>
              <div className="flex justify-between text-xs font-mono-num mb-1">
                <span className="text-slate-400">R2</span><span className="text-[#22D3EE]">{r2K} kΩ</span>
              </div>
              <input type="range" min="1" max="200" step="1" value={r2K} onChange={(e) => setR2K(Number(e.target.value))} className="robo-slider w-full" />
            </div>
          )}

          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Capacitance C</span><span className="text-amber-300">{cUf} µF</span>
            </div>
            <input type="range" min="0.01" max="10" step="0.01" value={cUf} onChange={(e) => setCUf(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          {mode === 'astable' && (
            <div className="space-y-2">
              <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs space-y-1">
                <div>Freq f = <span className="text-[#34D399]">{astable.freqHz.toFixed(2)} Hz</span></div>
                <div>Duty = <span className="text-[#22D3EE]">{astable.dutyPct.toFixed(1)}%</span></div>
                <div>tH = 0.693(R1+R2)C = <span className="text-slate-200">{(astable.tHigh * 1000).toFixed(2)} ms</span></div>
                <div>tL = 0.693·R2·C = <span className="text-slate-200">{(astable.tLow * 1000).toFixed(2)} ms</span></div>
                <div>Vc: {astable.vLow.toFixed(2)}V ↔ {astable.vHigh.toFixed(2)}V</div>
              </div>
              <div className="p-2 rounded bg-amber-500/10 border border-amber-500/30 text-[11px] font-mono-num text-amber-300">
                Astable duty is always above 50% with a plain 555. Servo-style 5–10% duty needs a diode across R2 or the monostable mode.
              </div>
            </div>
          )}

          {mode === 'monostable' && (
            <div className="space-y-2">
              <button
                onClick={() => setTriggeredAt(Date.now())}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded bg-[#15221E] border border-[#34D399]/40 text-xs font-semibold text-[#34D399]"
              >
                <Zap className="w-3.5 h-3.5" /> Trigger One-Shot
              </button>
              <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs">
                Pulse T = 1.1RC = <span className="text-[#34D399]">{(monoT * 1000).toFixed(2)} ms</span>
              </div>
            </div>
          )}

          {mode === 'servo' && (
            <div className="space-y-2.5">
              <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs space-y-1">
                <div>1.1RC = <span className="text-slate-200">{(monoT * 1000).toFixed(3)} ms</span></div>
                <div>Clamped PW = <span className="text-[#22D3EE]">{pulseUs.toFixed(0)} µs</span></div>
                <div>Mapped Target = <span className="text-[#34D399]">{mappedAngle}°</span></div>
                <div>Live Arm J1 Waist = <span className="text-amber-300">{state?.joints?.waist ?? 90}°</span></div>
              </div>
              <button
                onClick={() => onChangeJoint('waist', mappedAngle, 'Manual')}
                className="w-full py-2 rounded bg-[#15221E] border border-[#34D399]/40 text-xs font-semibold text-[#34D399]"
              >
                Apply {mappedAngle}° to J1 Waist
              </button>
              <div className="text-[11px] text-amber-300 font-mono-num">
                Note: Your real 6-DOF arm uses the I2C PCA9685 PWM driver (50 Hz) rather than a 555 timer.
              </div>
            </div>
          )}
        </div>

        <WaveformChart
          title={mode === 'astable' ? 'Astable Vc (1/3–2/3 Vcc) & Output' : 'Monostable Output Pulse'}
          xMinLabel="0"
          xMaxLabel={mode === 'astable' ? `${(astable.period * 2000).toFixed(1)} ms` : `${(monoT * 1800).toFixed(1)} ms`}
          yUnit="V"
          series={
            mode === 'astable'
              ? [
                  { name: 'Vc(t)', data: astableWave.vc, color: '#22D3EE', width: 2 },
                  { name: 'Vout', data: astableWave.vout, color: '#34D399', width: 2 },
                ]
              : [
                  { name: 'Vc(t)', data: monoWave.vc, color: '#22D3EE', width: 1.8 },
                  { name: 'Vout', data: monoWave.vout, color: '#34D399', width: 2.2 },
                ]
          }
        />
      </div>

      <EquationsPanel
        equations={[
          'Astable: f = 1.44 / ((R1 + 2 R2) C)',
          'Duty = (R1 + R2) / (R1 + 2 R2)',
          'Monostable: T = 1.1 × R × C',
          'Thresholds: 1/3 Vcc (Trigger) and 2/3 Vcc (Threshold)',
        ]}
      />
    </div>
  );
}
