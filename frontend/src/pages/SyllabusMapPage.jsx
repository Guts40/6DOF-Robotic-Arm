import React from 'react';
import { ArrowRight } from 'lucide-react';
import { LabHeader, EquationsPanel } from '../components/LabWidgets';

const SYLLABUS_ROWS = [
  { unit: 'Unit I', topic: 'Linear Wave Shaping (RC High-Pass / Differentiator)', pageId: 'rc_lab', pageName: 'RC Filter Lab' },
  { unit: 'Unit II', topic: 'RC Low-Pass / Integrator & RL/RLC Step Response', pageId: 'rc_lab', pageName: 'RC Filter Lab' },
  { unit: 'Unit III', topic: 'Non-Linear Wave Shaping (Clippers, Clampers, Comparators)', pageId: 'clipper_lab', pageName: 'Clipper & Clamper Lab' },
  { unit: 'Unit IV', topic: '555 Timer (Astable, Monostable) & Servo PWM Timing', pageId: 'timer_555', pageName: '555 Timer Lab' },
  { unit: 'Unit IV / Lab', topic: 'PCA9685 50 Hz PWM Electronics & Live J1–J6 Registers', pageId: 'pwm_lab', pageName: 'PWM Electronics' },
  { unit: 'Unit V', topic: 'Logic Gates, Truth Tables & NAND Universal Synthesis', pageId: 'logic_lab', pageName: 'Logic Gates Lab' },
  { unit: 'Unit VI', topic: 'MOSFET Switching, Logic Families (TTL/CMOS/ECL) & Interlocks', pageId: 'switching_lab', pageName: 'Switching & Families' },
  { unit: 'Hardware Lab', topic: 'Oscilloscope & Logic Analyzer Verification Captures', pageId: 'measurements', pageName: 'Measurements Gallery' },
];

export default function SyllabusMapPage({ onNavigate }) {
  return (
    <div className="space-y-3">
      <LabHeader
        title="ECE176 Pulse & Digital Circuits Syllabus Map"
        subtitle="Direct mapping from course units I–VI to interactive ROBO-ARM OS lab modules"
        badge="SIMULATION"
      />

      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 overflow-x-auto">
        <table className="w-full text-xs font-mono-num text-left">
          <thead className="text-slate-400 border-b border-[#1F242D]">
            <tr>
              <th className="py-2">ECE176 Unit</th>
              <th>Topic</th>
              <th>Interactive Lab Page</th>
              <th className="text-right">Open</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F242D]/60">
            {SYLLABUS_ROWS.map((r, i) => (
              <tr key={i} className="hover:bg-[#151921]">
                <td className="py-2 text-[#22D3EE] font-semibold">{r.unit}</td>
                <td className="text-slate-200 font-sans">{r.topic}</td>
                <td className="text-[#34D399]">{r.pageName}</td>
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
          'RC: τ = R × C   |   555 Astable: f = 1.44 / ((R1 + 2R2) C)',
        ]}
      />
    </div>
  );
}
