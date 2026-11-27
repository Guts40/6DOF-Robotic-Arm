import React, { useState } from 'react';
import { LabHeader, EquationsPanel } from '../components/LabWidgets';
import { evalLogicGate, evalSafetyInterlock } from '../utils/labMath';

const GATES = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR'];

export default function LogicGatesPage({ state }) {
  const [gate, setGate] = useState('AND');
  const [inA, setInA] = useState(1);
  const [inB, setInB] = useState(0);

  // NAND as universal gate target
  const [uniTarget, setUniTarget] = useState('NOT'); // 'NOT' | 'AND' | 'OR'
  const [familyGate, setFamilyGate] = useState('DL_AND'); // 'DL_AND' | 'DL_OR' | 'RTL_NOT' | 'RTL_NOR' | 'DTL_NAND'
  const out = evalLogicGate(gate, inA, inB) ? 1 : 0;

  let uniOut = 0;
  let uniExpr = '';
  if (uniTarget === 'NOT') {
    uniOut = evalLogicGate('NAND', inA, inA) ? 1 : 0;
    uniExpr = 'NOT(A) = NAND(A, A)';
  } else if (uniTarget === 'AND') {
    const t = evalLogicGate('NAND', inA, inB);
    uniOut = evalLogicGate('NAND', t, t) ? 1 : 0;
    uniExpr = 'AND(A,B) = NAND(NAND(A,B), NAND(A,B))';
  } else {
    const na = evalLogicGate('NAND', inA, inA);
    const nb = evalLogicGate('NAND', inB, inB);
    uniOut = evalLogicGate('NAND', na, nb) ? 1 : 0;
    uniExpr = 'OR(A,B) = NAND(NAND(A,A), NAND(B,B))';
  }

  // Real Safety Interlock from robot state
  const estopActive = state?.control_mode === 'E-STOP';
  const connected = Boolean(state?.esp32_connected);
  const j = state?.joints || { waist: 90, shoulder: 90, elbow: 90, wrist_pitch: 90, wrist_roll: 90, gripper: 45 };
  const withinLimits =
    j.waist >= 0 && j.waist <= 180 &&
    j.shoulder >= 0 && j.shoulder <= 80 &&
    j.elbow >= 0 && j.elbow <= 180 &&
    j.wrist_pitch >= 50 && j.wrist_pitch <= 180 &&
    j.wrist_roll >= 0 && j.wrist_roll <= 180 &&
    j.gripper >= 0 && j.gripper <= 90;
  const motionAllowed = evalSafetyInterlock(estopActive, connected, withinLimits);

  const truthRows = gate === 'NOT'
    ? [[0, '-', evalLogicGate('NOT', 0, 0) ? 1 : 0], [1, '-', evalLogicGate('NOT', 1, 0) ? 1 : 0]]
    : [0, 1].flatMap((a) => [0, 1].map((b) => [a, b, evalLogicGate(gate, a, b) ? 1 : 0]));

  return (
    <div className="space-y-3">
      <LabHeader
        title="Logic Gates & Safety Interlock Lab (Units V & VI)"
        subtitle="Interactive Boolean gates, NAND universal synthesis, and live hardware safety interlock"
        badge="SIMULATION"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Gate Simulator + Truth Table */}
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {GATES.map((g) => (
              <button
                key={g}
                onClick={() => setGate(g)}
                className={`px-2.5 py-1 rounded text-xs font-mono-num border ${
                  gate === g ? 'bg-[#15221E] border-[#34D399]/40 text-[#34D399]' : 'bg-[#090B0E] border-[#1F242D] text-slate-400'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 font-mono-num text-xs">
            <button
              onClick={() => setInA((v) => (v ? 0 : 1))}
              className={`px-3 py-1.5 rounded border ${inA ? 'bg-[#15221E] border-[#34D399] text-[#34D399]' : 'bg-[#090B0E] border-[#1F242D] text-slate-400'}`}
            >
              A = {inA}
            </button>
            {gate !== 'NOT' && (
              <button
                onClick={() => setInB((v) => (v ? 0 : 1))}
                className={`px-3 py-1.5 rounded border ${inB ? 'bg-[#15221E] border-[#34D399] text-[#34D399]' : 'bg-[#090B0E] border-[#1F242D] text-slate-400'}`}
              >
                B = {inB}
              </button>
            )}
            <span className="text-slate-500">→</span>
            <span className={`px-3 py-1.5 rounded border font-semibold ${out ? 'bg-[#15221E] border-[#34D399] text-[#34D399]' : 'bg-[#090B0E] border-[#1F242D] text-slate-400'}`}>
              Y = {out}
            </span>
          </div>

          <table className="w-full text-xs font-mono-num text-left border-t border-[#1F242D]">
            <thead className="text-slate-400 border-b border-[#1F242D]">
              <tr><th className="py-1.5">A</th><th>B</th><th>Y ({gate})</th></tr>
            </thead>
            <tbody className="divide-y divide-[#1F242D]/60">
              {truthRows.map(([a, b, y], idx) => (
                <tr key={idx} className={a === inA && (gate === 'NOT' || b === inB) ? 'bg-[#15221E]/60' : ''}>
                  <td className="py-1 text-slate-200">{a}</td>
                  <td className="text-slate-200">{b}</td>
                  <td className={y ? 'text-[#34D399] font-semibold' : 'text-slate-400'}>{y}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* NAND Universal Gate + Safety Interlock */}
        <div className="space-y-3">
          <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              NAND as Universal Gate
            </div>
            <div className="flex gap-1.5">
              {['NOT', 'AND', 'OR'].map((t) => (
                <button
                  key={t}
                  onClick={() => setUniTarget(t)}
                  className={`px-2.5 py-1 rounded text-xs font-mono-num border ${
                    uniTarget === t ? 'bg-[#15221E] border-[#22D3EE]/40 text-[#22D3EE]' : 'bg-[#090B0E] border-[#1F242D] text-slate-400'
                  }`}
                >
                  Build {t}
                </button>
              ))}
            </div>
            <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs">
              <div className="text-[#22D3EE]">{uniExpr}</div>
              <div className="text-slate-300 mt-1">Output with current A={inA}, B={inB}: <span className="text-[#34D399] font-semibold">{uniOut}</span></div>
            </div>
          </div>

          {/* Safety Interlock Gate Diagram */}
          <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Live Safety Interlock Gate Diagram
            </div>
            <svg viewBox="0 0 460 130" className="w-full h-auto bg-[#090B0E] rounded border border-[#1F242D]">
              <text x="12" y="28" fill={estopActive ? '#EF4444' : '#34D399'} fontSize="10" fontFamily="JetBrains Mono">
                E-STOP ({estopActive ? 1 : 0})
              </text>
              <line x1="95" y1="25" x2="145" y2="25" stroke="#64748B" strokeWidth="1.5" />
              <rect x="145" y="13" width="46" height="24" rx="4" fill="#11141A" stroke="#22D3EE" />
              <text x="168" y="28" textAnchor="middle" fill="#22D3EE" fontSize="10" fontFamily="JetBrains Mono">NOT</text>
              <line x1="191" y1="25" x2="255" y2="48" stroke={!estopActive ? '#34D399' : '#EF4444'} strokeWidth="1.5" />

              <text x="12" y="68" fill={connected ? '#34D399' : '#F59E0B'} fontSize="10" fontFamily="JetBrains Mono">
                CONNECTED ({connected ? 1 : 0})
              </text>
              <line x1="115" y1="65" x2="255" y2="65" stroke={connected ? '#34D399' : '#64748B'} strokeWidth="1.5" />

              <text x="12" y="108" fill={withinLimits ? '#34D399' : '#EF4444'} fontSize="10" fontFamily="JetBrains Mono">
                IN_LIMITS ({withinLimits ? 1 : 0})
              </text>
              <line x1="115" y1="105" x2="255" y2="82" stroke={withinLimits ? '#34D399' : '#EF4444'} strokeWidth="1.5" />

              <rect x="255" y="38" width="66" height="54" rx="8" fill="#11141A" stroke="#34D399" />
              <text x="288" y="68" textAnchor="middle" fill="#34D399" fontSize="11" fontFamily="JetBrains Mono">AND</text>

              <line x1="321" y1="65" x2="355" y2="65" stroke={motionAllowed ? '#34D399' : '#EF4444'} strokeWidth="2" />
              <text x="362" y="68" fill={motionAllowed ? '#34D399' : '#EF4444'} fontSize="10" fontFamily="JetBrains Mono">
                ALLOW ({motionAllowed ? 1 : 0})
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* DL / RTL / DTL Realisation */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            DL / RTL / DTL Gate Realisation (Unit V)
          </span>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-num">
            {[
              ['DL_AND', 'DL AND'],
              ['DL_OR', 'DL OR'],
              ['RTL_NOT', 'RTL NOT'],
              ['RTL_NOR', 'RTL NOR'],
              ['DTL_NAND', 'DTL NAND'],
            ].map(([id, lbl]) => (
              <button
                key={id}
                onClick={() => setFamilyGate(id)}
                className={`px-2 py-1 rounded border ${
                  familyGate === id ? 'bg-[#15221E] border-[#34D399] text-[#34D399]' : 'bg-[#090B0E] border-[#1F242D] text-slate-400'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-3 items-center">
          <svg viewBox="0 0 420 130" className="w-full h-auto bg-[#090B0E] rounded border border-[#1F242D]">
            <text x="14" y="22" fill="#22D3EE" fontSize="10" fontFamily="JetBrains Mono">
              {familyGate.replace('_', ' ')} CIRCUIT
            </text>
            <text x="14" y="48" fill="#E2E8F0" fontSize="10" fontFamily="JetBrains Mono">A ({inA})</text>
            <line x1="55" y1="45" x2="150" y2="45" stroke={inA ? '#34D399' : '#64748B'} strokeWidth="1.5" />
            {familyGate !== 'RTL_NOT' && (
              <>
                <text x="14" y="88" fill="#E2E8F0" fontSize="10" fontFamily="JetBrains Mono">B ({inB})</text>
                <line x1="55" y1="85" x2="150" y2="85" stroke={inB ? '#34D399' : '#64748B'} strokeWidth="1.5" />
              </>
            )}
            <rect x="150" y="30" width="120" height="70" rx="6" fill="#11141A" stroke="#34D399" />
            <text x="210" y="60" textAnchor="middle" fill="#34D399" fontSize="10" fontFamily="JetBrains Mono">
              {familyGate.startsWith('DL') ? 'Diode Network' : familyGate.startsWith('RTL') ? 'R-BJT Stage' : 'Diode + BJT'}
            </text>
            <text x="210" y="78" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="JetBrains Mono">
              {familyGate === 'DL_AND' ? '+Vcc Pull-Up R' : familyGate === 'DL_OR' ? 'GND Pull-Down R' : 'Vcc=5V, Rc=1kΩ'}
            </text>
            <line x1="270" y1="65" x2="340" y2="65" stroke="#22D3EE" strokeWidth="2" />
            <text x="348" y="68" fill="#34D399" fontSize="10" fontFamily="JetBrains Mono">
              Y={
                (familyGate === 'DL_AND' ? (inA && inB ? 1 : 0) :
                 familyGate === 'DL_OR' ? (inA || inB ? 1 : 0) :
                 familyGate === 'RTL_NOT' ? (inA ? 0 : 1) :
                 familyGate === 'RTL_NOR' ? (!(inA || inB) ? 1 : 0) :
                 (!(inA && inB) ? 1 : 0))
              }
            </text>
          </svg>

          <div className="p-3 rounded bg-[#090B0E] border border-[#1F242D] text-xs space-y-1.5">
            <div className="font-mono-num text-[#34D399]">
              {familyGate === 'DL_AND' && 'Diode AND: Output pulls low if any input is 0.'}
              {familyGate === 'DL_OR' && 'Diode OR: Output pulls high if any input is 1.'}
              {familyGate === 'RTL_NOT' && 'RTL Inverter: Base resistor drives BJT into saturation.'}
              {familyGate === 'RTL_NOR' && 'RTL NOR: Parallel BJTs pull collector low when A or B = 1.'}
              {familyGate === 'DTL_NAND' && 'DTL NAND: Diode AND stage + level-shift diodes + BJT inverter.'}
            </div>
            <div className="text-amber-300 font-mono-num text-[11px]">
              Limitation: Diode Logic (DL) has voltage drop (0.7 V/stage) and zero current gain, causing severe fan-in &amp; loading degradation when cascaded without BJT/TTL buffers.
            </div>
          </div>
        </div>
      </div>

      <EquationsPanel
        equations={[
          'motion_allowed = NOT(E-STOP) ∧ connected ∧ within_joint_limits',
          'De Morgan: A + B = NAND(NAND(A, A), NAND(B, B))',
        ]}
      />
    </div>
  );
}
