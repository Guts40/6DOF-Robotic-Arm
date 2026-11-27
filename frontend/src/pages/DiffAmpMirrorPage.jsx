import React, { useMemo, useState } from 'react';
import { LabHeader, EquationsPanel, WaveformChart } from '../components/LabWidgets';
import { calcDiffAmp, calcCurrentMirror } from '../utils/labMath';

export default function DiffAmpMirrorPage() {
  // Differential Amplifier
  const [v1Amp, setV1Amp] = useState(0.05);
  const [v2Amp, setV2Amp] = useState(-0.05);
  const [vcm, setVcm] = useState(1.0);
  const [rcK, setRcK] = useState(10);
  const [reK, setReK] = useState(5);

  // Current Mirror
  const [iRefMa, setIRefMa] = useState(2.0);
  const [ratio, setRatio] = useState(1.0);
  const [vEarly, setVEarly] = useState(50);

  const daMetrics = calcDiffAmp(v1Amp + vcm, v2Amp + vcm, rcK * 1000, reK * 1000, 0.02);

  const daWave = useMemo(() => {
    const n = 120;
    const v1Arr = [];
    const v2Arr = [];
    const voutArr = [];
    for (let i = 0; i <= n; i++) {
      const th = (i / n) * 4 * Math.PI;
      const in1 = vcm + v1Amp * Math.sin(th);
      const in2 = vcm + v2Amp * Math.sin(th);
      const res = calcDiffAmp(in1, in2, rcK * 1000, reK * 1000, 0.02);
      v1Arr.push(in1);
      v2Arr.push(in2);
      voutArr.push(Math.max(-12, Math.min(12, res.vout)));
    }
    return { v1Arr, v2Arr, voutArr };
  }, [v1Amp, v2Amp, vcm, rcK, reK]);

  const mirrorWave = useMemo(() => {
    const ideal = [];
    const actual = [];
    for (let v = 0; v <= 10; v += 0.5) {
      const m = calcCurrentMirror(iRefMa, ratio, v, vEarly);
      ideal.push(m.iIdealMa);
      actual.push(m.iActualMa);
    }
    return { ideal, actual };
  }, [iRefMa, ratio, vEarly]);

  const mirrorSample = calcCurrentMirror(iRefMa, ratio, 5.0, vEarly);

  return (
    <div className="space-y-3">
      <LabHeader
        title="Differential Amplifier & Current Mirror Lab (Unit IV · CO4)"
        subtitle="Differential/common-mode gain, CMRR (dB), and Early-effect current mirror"
        badge="SIMULATION"
      />

      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg px-4 py-2.5 text-xs">
        <span className="font-mono-num text-[#34D399] font-semibold mr-2">WHERE THIS APPEARS IN THE ARM:</span>
        <span className="text-slate-300">
          Differential amplifiers reject common-mode motor noise when sensing small shunt voltages across servo power rails, while current mirrors bias internal analog/comparator stages.
        </span>
      </div>

      {/* Differential Amplifier */}
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-3">
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Differential Amplifier
          </div>
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">V1 (AC peak)</span><span className="text-[#34D399]">{(v1Amp * 1000).toFixed(0)} mV</span>
            </div>
            <input type="range" min="-0.1" max="0.1" step="0.005" value={v1Amp} onChange={(e) => setV1Amp(Number(e.target.value))} className="robo-slider w-full" />
          </div>
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">V2 (AC peak)</span><span className="text-[#22D3EE]">{(v2Amp * 1000).toFixed(0)} mV</span>
            </div>
            <input type="range" min="-0.1" max="0.1" step="0.005" value={v2Amp} onChange={(e) => setV2Amp(Number(e.target.value))} className="robo-slider w-full" />
          </div>
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Common-Mode Vcm</span><span className="text-amber-300">{vcm.toFixed(2)} V</span>
            </div>
            <input type="range" min="0" max="3" step="0.1" value={vcm} onChange={(e) => setVcm(Number(e.target.value))} className="robo-slider w-full" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex justify-between text-[11px] font-mono-num"><span className="text-slate-400">RC</span><span>{rcK} kΩ</span></div>
              <input type="range" min="1" max="20" step="1" value={rcK} onChange={(e) => setRcK(Number(e.target.value))} className="robo-slider w-full" />
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-mono-num"><span className="text-slate-400">RE</span><span>{reK} kΩ</span></div>
              <input type="range" min="1" max="20" step="1" value={reK} onChange={(e) => setReK(Number(e.target.value))} className="robo-slider w-full" />
            </div>
          </div>
          <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs space-y-1">
            <div>Ad = <span className="text-[#34D399]">{daMetrics.ad.toFixed(1)}</span> &nbsp;|&nbsp; Acm = <span className="text-amber-300">{daMetrics.acm.toFixed(2)}</span></div>
            <div>CMRR = <span className="text-[#22D3EE] font-semibold">{daMetrics.cmrrDb.toFixed(1)} dB</span></div>
          </div>
        </div>

        <WaveformChart
          title="Differential Inputs (V1, V2) & Amplified Output"
          xMinLabel="0"
          xMaxLabel="2 cycles"
          yUnit="V"
          series={[
            { name: 'V1', data: daWave.v1Arr, color: '#34D399', width: 1.5 },
            { name: 'V2', data: daWave.v2Arr, color: '#22D3EE', width: 1.5 },
            { name: 'Vout (clamped ±12V)', data: daWave.voutArr, color: '#F59E0B', width: 2.2 },
          ]}
        />
      </div>

      {/* Current Mirror */}
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-3">
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            BJT / MOS Current Mirror
          </div>
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Reference Iref</span><span className="text-[#34D399]">{iRefMa.toFixed(2)} mA</span>
            </div>
            <input type="range" min="0.5" max="10" step="0.25" value={iRefMa} onChange={(e) => setIRefMa(Number(e.target.value))} className="robo-slider w-full" />
          </div>
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Mirror Ratio (W/L)</span><span className="text-[#22D3EE]">{ratio.toFixed(1)}×</span>
            </div>
            <input type="range" min="0.5" max="4" step="0.5" value={ratio} onChange={(e) => setRatio(Number(e.target.value))} className="robo-slider w-full" />
          </div>
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Early Voltage VA</span><span className="text-amber-300">{vEarly} V</span>
            </div>
            <input type="range" min="15" max="120" step="5" value={vEarly} onChange={(e) => setVEarly(Number(e.target.value))} className="robo-slider w-full" />
          </div>
          <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs space-y-1">
            <div>Ideal Iout = <span className="text-[#34D399]">{mirrorSample.iIdealMa.toFixed(2)} mA</span></div>
            <div>Actual @ 5V = <span className="text-[#22D3EE]">{mirrorSample.iActualMa.toFixed(2)} mA</span></div>
          </div>
        </div>

        <WaveformChart
          title="Current Mirror Iout vs Vout (Early Effect)"
          xMinLabel="0 V"
          xMaxLabel="10 V"
          yUnit=" mA"
          series={[
            { name: 'Ideal Iout', data: mirrorWave.ideal, color: '#64748B', dash: '4 4', width: 1.5 },
            { name: 'Actual Iout (with VA)', data: mirrorWave.actual, color: '#34D399', width: 2.2 },
          ]}
        />
      </div>

      <EquationsPanel
        equations={[
          'Ad = gm × RC   |   Acm = RC / (2 × RE)',
          'CMRR (dB) = 20 log10(Ad / Acm)',
          'Ideal Mirror: Iout = (W/L)ratio × Iref',
          'Early Effect: Iout = Iideal × (1 + Vout / VA)',
        ]}
      />
    </div>
  );
}
