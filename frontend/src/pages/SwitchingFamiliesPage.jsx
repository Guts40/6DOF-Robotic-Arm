import React, { useState } from 'react';
import { LabHeader, EquationsPanel } from '../components/LabWidgets';
import { evalMosfetSwitch } from '../utils/labMath';

const FAMILIES = [
  { family: 'TTL (74LS)', vcc: '5.0 V', vil: '0.8 V', vih: '2.0 V', vol: '0.4 V', voh: '2.7 V', nmL: '0.4 V', nmH: '0.7 V' },
  { family: 'CMOS (3.3 V ESP32)', vcc: '3.3 V', vil: '0.99 V', vih: '2.31 V', vol: '0.33 V', voh: '2.97 V', nmL: '0.66 V', nmH: '0.66 V' },
  { family: 'CMOS (5 V)', vcc: '5.0 V', vil: '1.5 V', vih: '3.5 V', vol: '0.5 V', voh: '4.5 V', nmL: '1.0 V', nmH: '1.0 V' },
  { family: 'ECL (10K)', vcc: '-5.2 V', vil: '-1.48 V', vih: '-1.13 V', vol: '-1.75 V', voh: '-0.90 V', nmL: '0.27 V', nmH: '0.23 V' },
];

export default function SwitchingFamiliesPage() {
  const [vIn, setVIn] = useState(3.3);
  const [rLoad, setRLoad] = useState(220);

  const sw = evalMosfetSwitch(vIn, 1.8, 5.0, rLoad);
  const espHighOk = 3.3 >= 2.0; // ESP32 3.3V VOH vs 5V TTL VIH (2.0V)
  const espTo5vCmosOk = 3.3 >= 3.5; // 3.3V vs 5V CMOS VIH (3.5V)

  return (
    <div className="space-y-3">
      <LabHeader
        title="Switching & Logic Families Lab (Unit VI)"
        subtitle="MOSFET/BJT switching regions, noise margins, and 3.3 V ESP32 vs 5 V PCA9685 level check"
        badge="SIMULATION"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* MOSFET Switch */}
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">MOSFET Switch Drive</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono-num uppercase bg-[#15221E] text-[#34D399] border border-[#34D399]/30">
              {sw.region}
            </span>
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Gate Drive Vin</span><span className="text-[#34D399]">{vIn.toFixed(2)} V</span>
            </div>
            <input type="range" min="0" max="5" step="0.1" value={vIn} onChange={(e) => setVIn(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono-num mb-1">
              <span className="text-slate-400">Load R</span><span className="text-[#22D3EE]">{rLoad} Ω</span>
            </div>
            <input type="range" min="47" max="1000" step="10" value={rLoad} onChange={(e) => setRLoad(Number(e.target.value))} className="robo-slider w-full" />
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono-num text-xs">
            <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D]">
              <div className="text-[10px] text-slate-500">LOAD CURRENT</div>
              <div className="text-[#34D399] font-semibold">{sw.iLoadMa.toFixed(1)} mA</div>
            </div>
            <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D]">
              <div className="text-[10px] text-slate-500">TURN-ON DELAY</div>
              <div className="text-[#22D3EE] font-semibold">{sw.tOnNs} ns</div>
            </div>
            <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D]">
              <div className="text-[10px] text-slate-500">TURN-OFF DELAY</div>
              <div className="text-amber-300 font-semibold">{sw.tOffNs} ns</div>
            </div>
          </div>
        </div>

        {/* 3.3V ESP32 vs 5V Level Check */}
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            3.3 V ESP32 vs 5 V Logic Level Compatibility
          </div>
          <div className="p-3 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-400">ESP32 (3.3 V) → 5 V TTL (VIH = 2.0 V)</span>
              <span className={espHighOk ? 'text-[#34D399]' : 'text-red-400'}>{espHighOk ? 'COMPATIBLE' : 'FAIL'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">ESP32 (3.3 V) → 5 V CMOS (VIH = 3.5 V)</span>
              <span className={espTo5vCmosOk ? 'text-[#34D399]' : 'text-amber-300'}>NEEDS LEVEL SHIFTER</span>
            </div>
            <div className="text-[11px] text-slate-400 pt-1 border-t border-[#1F242D]">
              Hardware note: Powering PCA9685 VCC from ESP32 3.3 V keeps I2C SDA/SCL at safe 3.3 V levels while V+ supplies 5–6 V to servos.
            </div>
          </div>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 overflow-x-auto">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-2">
          Logic Families Comparison (TTL, CMOS, ECL)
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
          'NML = VIL(max) − VOL(max)',
          'NMH = VOH(min) − VIH(min)',
          'Saturation: Vgs > Vth and Vds < Vgs − Vth',
        ]}
      />
    </div>
  );
}
