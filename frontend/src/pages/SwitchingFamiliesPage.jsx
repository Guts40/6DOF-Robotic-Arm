import React, { useState } from 'react';
import { LabHeader, EquationsPanel } from '../components/LabWidgets';
import { evalMosfetSwitch } from '../utils/labMath';

const FAMILIES = [
  { family: 'TTL (74LS)', vcc: '5.0 V', vil: '0.8 V', vih: '2.0 V', vol: '0.4 V', voh: '2.7 V', nmL: '0.4 V', nmH: '0.7 V' },
  { family: 'MOS (NMOS)', vcc: '5.0 V', vil: '1.0 V', vih: '3.2 V', vol: '0.4 V', voh: '4.2 V', nmL: '0.6 V', nmH: '1.0 V' },
  { family: 'CMOS (3.3 V ESP32)', vcc: '3.3 V', vil: '0.99 V', vih: '2.31 V', vol: '0.33 V', voh: '2.97 V', nmL: '0.66 V', nmH: '0.66 V' },
  { family: 'CMOS (5 V)', vcc: '5.0 V', vil: '1.5 V', vih: '3.5 V', vol: '0.5 V', voh: '4.5 V', nmL: '1.0 V', nmH: '1.0 V' },
  { family: 'ECL (10K)', vcc: '-5.2 V', vil: '-1.48 V', vih: '-1.13 V', vol: '-1.75 V', voh: '-0.90 V', nmL: '0.27 V', nmH: '0.23 V' },
];

export default function SwitchingFamiliesPage() {
  const [vIn, setVIn] = useState(3.3);
  const [rLoad, setRLoad] = useState(220);

  // BJT switch state
  const [vBase, setVBase] = useState(3.3);
  const [rbK, setRbK] = useState(1.0);
  const [rcOhm, setRcOhm] = useState(220);

  // Diode switch state
  const [vDiodeIn, setVDiodeIn] = useState(3.3);

  const sw = evalMosfetSwitch(vIn, 1.8, 5.0, rLoad);
  const espHighOk = 3.3 >= 2.0;
  const espTo5vCmosOk = 3.3 >= 3.5;

  // BJT switch math (Vcc = 5V, beta = 100, Vbe = 0.7V, Vce_sat = 0.2V)
  const ibMa = vBase > 0.7 ? ((vBase - 0.7) / (rbK * 1000)) * 1000 : 0;
  const icSatMa = ((5.0 - 0.2) / rcOhm) * 1000;
  const icBetaMa = 100 * ibMa;
  let bjtRegion = 'cutoff';
  let icMa = 0;
  let vce = 5.0;
  if (vBase <= 0.7) {
    bjtRegion = 'cutoff';
  } else if (icBetaMa < icSatMa) {
    bjtRegion = 'active';
    icMa = icBetaMa;
    vce = 5.0 - (icMa / 1000) * rcOhm;
  } else {
    bjtRegion = 'saturation';
    icMa = icSatMa;
    vce = 0.2;
  }

  // Diode switch math (Vf = 0.7V, R = 220 Ohm)
  const diodeOn = vDiodeIn > 0.7;
  const diodeIfMa = diodeOn ? ((vDiodeIn - 0.7) / 220) * 1000 : 0;

  return (
    <div className="space-y-3">
      <LabHeader
        title="Switching & Logic Families Lab (Unit VI)"
        subtitle="Diode, BJT, and MOSFET switching regions + TTL, ECL, MOS, CMOS families & 3.3V/5V check"
        badge="SIMULATION"
      />

      {/* 3 Switching Panels: Diode, BJT, MOSFET */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Diode as Switch */}
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">Diode Switch</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono-num uppercase border ${diodeOn ? 'bg-[#15221E] text-[#34D399] border-[#34D399]/30' : 'bg-[#090B0E] text-slate-400 border-[#1F242D]'}`}>
              {diodeOn ? 'FORWARD (ON)' : 'REVERSE (OFF)'}
            </span>
          </div>
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Anode Vin</span><span className="text-[#34D399]">{vDiodeIn.toFixed(1)} V</span>
            </div>
            <input type="range" min="-2" max="5" step="0.1" value={vDiodeIn} onChange={(e) => setVDiodeIn(Number(e.target.value))} className="robo-slider w-full" />
          </div>
          <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs space-y-1">
            <div>IF = <span className="text-[#22D3EE]">{diodeIfMa.toFixed(1)} mA</span></div>
            <div>trr (rev recovery) ≈ <span className="text-amber-300">{diodeOn ? '4 ns' : '0 ns'}</span></div>
          </div>
        </div>

        {/* BJT as Switch */}
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">BJT Switch (NPN)</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono-num uppercase bg-[#15221E] text-[#34D399] border border-[#34D399]/30">
              {bjtRegion}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex justify-between text-[11px] font-mono-num"><span className="text-slate-400">Vbase</span><span>{vBase.toFixed(1)}V</span></div>
              <input type="range" min="0" max="5" step="0.1" value={vBase} onChange={(e) => setVBase(Number(e.target.value))} className="robo-slider w-full" />
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-mono-num"><span className="text-slate-400">Rb</span><span>{rbK.toFixed(1)}kΩ</span></div>
              <input type="range" min="0.5" max="20" step="0.5" value={rbK} onChange={(e) => setRbK(Number(e.target.value))} className="robo-slider w-full" />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[11px] font-mono-num"><span className="text-slate-400">Rc Load</span><span>{rcOhm} Ω</span></div>
            <input type="range" min="100" max="1000" step="20" value={rcOhm} onChange={(e) => setRcOhm(Number(e.target.value))} className="robo-slider w-full" />
          </div>
          <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-[11px] space-y-0.5">
            <div>Ic = <span className="text-[#34D399]">{icMa.toFixed(1)} mA</span> | Vce = <span className="text-[#22D3EE]">{vce.toFixed(2)} V</span></div>
            <div>td ≈ 12ns | ts (storage) ≈ {bjtRegion === 'saturation' ? '35 ns' : '0 ns'}</div>
          </div>
        </div>

        {/* MOSFET Switch */}
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">MOSFET Switch</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono-num uppercase bg-[#15221E] text-[#34D399] border border-[#34D399]/30">
              {sw.region}
            </span>
          </div>
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Gate Vin</span><span className="text-[#34D399]">{vIn.toFixed(1)} V</span>
            </div>
            <input type="range" min="0" max="5" step="0.1" value={vIn} onChange={(e) => setVIn(Number(e.target.value))} className="robo-slider w-full" />
          </div>
          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Load R</span><span className="text-[#22D3EE]">{rLoad} Ω</span>
            </div>
            <input type="range" min="47" max="1000" step="10" value={rLoad} onChange={(e) => setRLoad(Number(e.target.value))} className="robo-slider w-full" />
          </div>
          <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-[11px] space-y-0.5">
            <div>ILoad = <span className="text-[#34D399]">{sw.iLoadMa.toFixed(1)} mA</span></div>
            <div>ton = {sw.tOnNs} ns | toff = {sw.tOffNs} ns</div>
          </div>
        </div>
      </div>

      {/* 3.3V ESP32 vs 5V Level Check */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
          3.3 V ESP32 vs 5 V Logic Level Compatibility
        </div>
        <div className="p-3 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-400">ESP32 (3.3 V) → 5 V TTL (VIH = 2.0 V)</span>
            <span className={espHighOk ? 'text-[#34D399]' : 'text-red-400'}>{espHighOk ? 'COMPATIBLE' : 'FAIL'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">ESP32 (3.3 V) → 5 V CMOS (VIH = 3.5 V)</span>
            <span className={espTo5vCmosOk ? 'text-[#34D399]' : 'text-amber-300'}>NEEDS LEVEL SHIFTER</span>
          </div>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 overflow-x-auto">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-2">
          Logic Families Comparison (TTL, MOS, CMOS, ECL)
        </div>
        <table className="w-full text-xs font-mono-num text-left">
          <thead className="text-slate-400 border-b border-[#1F242D]">
            <tr>
              <th className="py-1.5">Family</th>
              <th>Supply</th>
              <th>VIL(max)</th>
              <th>VIH(min)</th>
              <th>VOL(max)</th>
              <th>VOH(min)</th>
              <th>NML</th>
              <th>NMH</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F242D]/60">
            {FAMILIES.map((f) => (
              <tr key={f.family}>
                <td className="py-1.5 text-slate-200">{f.family}</td>
                <td className="text-slate-400">{f.vcc}</td>
                <td className="text-slate-300">{f.vil}</td>
                <td className="text-slate-300">{f.vih}</td>
                <td className="text-[#22D3EE]">{f.vol}</td>
                <td className="text-[#22D3EE]">{f.voh}</td>
                <td className="text-[#34D399]">{f.nmL}</td>
                <td className="text-[#34D399]">{f.nmH}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <EquationsPanel
        equations={[
          'NML = VIL(max) − VOL(max)   |   NMH = VOH(min) − VIH(min)',
          'BJT Saturation: Ib > Ic(sat) / β,  Vce ≈ 0.2 V',
          'MOSFET Saturation: Vgs > Vth and Vds < Vgs − Vth',
        ]}
      />
    </div>
  );
}
