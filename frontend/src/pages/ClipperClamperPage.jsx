import React, { useState } from 'react';
import { LabHeader, EquationsPanel, WaveformChart } from '../components/LabWidgets';
import { simulateClipperClamper } from '../utils/labMath';

const CIRCUITS = [
  { id: 'shunt_pos', name: 'Shunt Positive Clipper' },
  { id: 'shunt_neg', name: 'Shunt Negative Clipper' },
  { id: 'series_pos', name: 'Series Positive Clipper' },
  { id: 'double_ended', name: 'Double-Ended Clipper' },
  { id: 'pos_clamper', name: 'Positive Clamper' },
  { id: 'neg_clamper', name: 'Negative Clamper' },
  { id: 'biased_clamper', name: 'Biased Clamper' },
  { id: 'comparator', name: 'Voltage Comparator' },
];

export default function ClipperClamperPage() {
  const [circuitType, setCircuitType] = useState('double_ended');
  const [amp, setAmp] = useState(5);
  const [freqHz, setFreqHz] = useState(500);
  const [vRef, setVRef] = useState(2.0);
  const [vDiode, setVDiode] = useState(0.7);

  const sim = simulateClipperClamper(circuitType, amp, freqHz, vRef, vDiode);
  const activeName = CIRCUITS.find((c) => c.id === circuitType)?.name || circuitType;

  return (
    <div className="space-y-3">
      <LabHeader
        title="Clipper, Clamper & Comparator Lab (Unit III)"
        subtitle="Diode wave-shaping circuits with configurable bias reference and forward drop"
        badge="SIMULATION"
      />

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-3">
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
          <div>
            <label className="block text-[10px] font-mono-num text-slate-400 mb-1">CIRCUIT TOPOLOGY</label>
            <select
              value={circuitType}
              onChange={(e) => setCircuitType(e.target.value)}
              className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs text-slate-200"
            >
              {CIRCUITS.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Input Amplitude</span><span className="text-[#34D399]">{amp.toFixed(1)} V</span>
            </div>
            <input type="range" min="1" max="12" step="0.5" value={amp} onChange={(e) => setAmp(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Frequency</span><span className="text-slate-200">{freqHz} Hz</span>
            </div>
            <input type="range" min="50" max="2000" step="50" value={freqHz} onChange={(e) => setFreqHz(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Reference Vref</span><span className="text-[#22D3EE]">{vRef.toFixed(1)} V</span>
            </div>
            <input type="range" min="-5" max="5" step="0.1" value={vRef} onChange={(e) => setVRef(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Diode Drop Vd</span><span className="text-amber-300">{vDiode.toFixed(2)} V</span>
            </div>
            <input type="range" min="0" max="1.2" step="0.05" value={vDiode} onChange={(e) => setVDiode(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] text-xs font-mono-num text-[#34D399]">
            Active: {activeName}
          </div>
        </div>

        <WaveformChart
          title={`${activeName} — Input vs Output`}
          xMinLabel="0 ms"
          xMaxLabel={`${(sim.duration * 1000).toFixed(2)} ms`}
          yUnit="V"
          height={260}
          series={[
            { name: 'Vin', data: sim.vIn, color: '#64748B', dash: '4 4', width: 1.5 },
            { name: 'Vout', data: sim.vOut, color: '#34D399', width: 2.3 },
          ]}
        />
      </div>

      <EquationsPanel
        equations={[
          'Shunt Clipper: Vout = min(Vin, Vref + Vd)',
          'Double-Ended: Vout = clamp(Vin, −(Vref + Vd), +(Vref + Vd))',
          'Clamper Shift: Vout = Vin ± (Vm − Vd) + Vbias',
          'Comparator: Vout = Vhigh if Vin ≥ Vref else 0',
        ]}
      />
    </div>
  );
}
