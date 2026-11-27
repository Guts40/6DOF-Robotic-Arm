import React from 'react';
import { ArrowRight } from 'lucide-react';
import { LabHeader, EquationsPanel } from '../components/LabWidgets';

const SYLLABUS_ROWS = [
  { unit: 'Unit I', co: 'CO1', topic: 'Linear Wave Shaping I — RC Low-Pass / Integrator (sine, step, pulse, square, ramp, exp)', pageId: 'rc_lab', pageName: 'RC Filter Lab' },
  { unit: 'Unit II', co: 'CO2', topic: 'Linear Wave Shaping II — RC High-Pass / Differentiator & RL/RLC Circuits', pageId: 'rc_lab', pageName: 'RC Filter Lab' },
  { unit: 'Unit III', co: 'CO3', topic: 'Non-Linear Wave Shaping — Clippers, Clampers & Comparators', pageId: 'clipper_lab', pageName: 'Clipper & Clamper Lab' },
  { unit: 'Unit IV', co: 'CO4', topic: '555 Timer (Astable & Monostable) + 555-to-Servo Timing', pageId: 'timer_555', pageName: '555 Timer Lab' },
  { unit: 'Unit IV', co: 'CO4', topic: 'Differential Amplifier (CMRR) & Current Mirrors', pageId: 'diff_amp', pageName: 'Diff Amp & Current Mirror' },
  { unit: 'Unit IV / Lab', co: 'CO4', topic: 'PCA9685 50 Hz PWM Electronics & Live J1–J6 Registers', pageId: 'pwm_lab', pageName: 'PWM Electronics' },
  { unit: 'Unit V', co: 'CO5', topic: 'Logic Gates (OR, AND, NOT, NAND/NOR Universal, XOR/XNOR) & DL/RTL/DTL', pageId: 'logic_lab', pageName: 'Logic Gates Lab' },
  { unit: 'Unit VI', co: 'CO6', topic: 'Diode / BJT / MOSFET Switching & Digital IC Families (TTL, ECL, MOS, CMOS)', pageId: 'switching_lab', pageName: 'Switching & Families' },
  { unit: 'Hardware Lab', co: 'CO1–CO6', topic: 'Oscilloscope & Logic Analyzer Verification Captures', pageId: 'measurements', pageName: 'Measurements Gallery' },
];

export default function SyllabusMapPage({ onNavigate }) {
  return (
    <div className="space-y-3">
      <LabHeader
        title="ECE176 Pulse and Switching Circuits Syllabus Map"
        subtitle="Direct mapping from ECE176 Units I–VI & Course Outcomes (CO1–CO6) to ROBO-ARM OS labs"
        badge="SIMULATION"
      />

      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 overflow-x-auto">
        <table className="w-full text-xs font-mono-num text-left">
          <thead className="text-slate-400 border-b border-[#1F242D]">
            <tr>
              <th className="py-2">Unit</th>
              <th>CO</th>
              <th>Topic</th>
              <th>Lab Page</th>
              <th className="text-right">Open</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F242D]/60">
            {SYLLABUS_ROWS.map((r, i) => (
              <tr key={i} className="hover:bg-[#151921]">
                <td className="py-2 text-[#22D3EE] font-semibold whitespace-nowrap">{r.unit}</td>
                <td className="text-amber-300">{r.co}</td>
                <td className="text-slate-200 font-sans">{r.topic}</td>
                <td className="text-[#34D399] whitespace-nowrap">{r.pageName}</td>
                <td className="text-right">
                  <button
                    onClick={() => onNavigate(r.pageId)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#15221E] border border-[#34D399]/30 text-[#34D399] hover:bg-[#1C2E28]"
                  >
                    <span>Launch</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <EquationsPanel
        equations={[
          'PWM: pulse_us = min_us + (angle / range) × (max_us − min_us)',
          'RC: τ = R × C   |   fc = 1 / (2π R C)   |   555 Astable: f = 1.44 / ((R1 + 2R2) C)',
        ]}
      />
    </div>
  );
}
