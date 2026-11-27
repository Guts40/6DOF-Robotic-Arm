import React from 'react';
import { Home, PackageOpen, PackageCheck, Lock, Send, OctagonAlert, Undo2, Redo2 } from 'lucide-react';

const JOINT_CARDS = [
  { key: 'waist', code: 'J1', name: 'Waist (Base Rotation)', min: 0, max: 180, desc: 'Horizontal rotation of base platform', color: '#34D399' },
  { key: 'shoulder', code: 'J2', name: 'Shoulder', min: 0, max: 80, desc: 'Main lifting joint', color: '#22D3EE' },
  { key: 'elbow', code: 'J3', name: 'Elbow', min: 0, max: 180, desc: 'Mid-arm reach joint', color: '#F59E0B' },
  { key: 'wrist_pitch', code: 'J4', name: 'Wrist Pitch', min: 50, max: 180, desc: 'Wrist up/down tilt', color: '#34D399' },
  { key: 'wrist_roll', code: 'J5', name: 'Wrist Roll', min: 0, max: 180, desc: 'Wrist axial rotation', color: '#22D3EE' },
  { key: 'gripper', code: 'J6', name: 'Gripper', min: 0, max: 90, desc: 'Open (0°) / Closed (90°)', color: '#34D399' },
];

export default function ManualControlPage({ state, onChangeJoint, onPreset, onSend, onUndo, onRedo, canUndo, canRedo }) {
  const joints = state?.joints || {};

  return (
    <div className="space-y-4">
      {!state?.esp32_connected && (
        <div className="px-4 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono-num">
          ESP32 not connected — running in Simulation Mode. Connect hardware in Connections.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {JOINT_CARDS.map(({ key, code, name, min, max, desc, color }) => {
          const val = joints[key] ?? (key === 'gripper' ? 45 : 90);
          return (
            <div key={key} className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[11px] font-mono-num text-slate-400">
                    {code} · {name}
                  </div>
                  <div className="text-2xl font-semibold font-mono-num mt-0.5" style={{ color }}>
                    {val}°
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{desc}</div>
                </div>
                <div className="text-right font-mono-num text-[11px] text-slate-500">
                  <div>RANGE</div>
                  <div className="text-slate-300">{min}° – {max}°</div>
                </div>
              </div>

              <input
                type="range"
                min={min}
                max={max}
                value={val}
                onChange={(e) => onChangeJoint(key, Number(e.target.value))}
                className="robo-slider w-full"
              />
            </div>
          );
        })}
      </div>

      {/* Presets & Command Bar */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Preset Positions &amp; Serial Dispatch
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onUndo} disabled={!canUndo} className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#151921] border border-[#1F242D] text-xs text-slate-200 disabled:opacity-40">
              <Undo2 className="w-3.5 h-3.5 text-[#34D399]" /> Undo
            </button>
            <button onClick={onRedo} disabled={!canRedo} className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#151921] border border-[#1F242D] text-xs text-slate-200 disabled:opacity-40">
              <Redo2 className="w-3.5 h-3.5 text-[#22D3EE]" /> Redo
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
          <button onClick={() => onPreset('home')} className="flex items-center justify-center gap-2 py-2 px-3 rounded bg-[#151921] hover:bg-[#1E2430] border border-[#1F242D] text-xs text-slate-200">
            <Home className="w-3.5 h-3.5 text-[#34D399]" /> Home
          </button>
          <button onClick={() => onPreset('pickup')} className="flex items-center justify-center gap-2 py-2 px-3 rounded bg-[#151921] hover:bg-[#1E2430] border border-[#1F242D] text-xs text-slate-200">
            <PackageOpen className="w-3.5 h-3.5 text-[#22D3EE]" /> Pick Up
          </button>
          <button onClick={() => onPreset('place')} className="flex items-center justify-center gap-2 py-2 px-3 rounded bg-[#151921] hover:bg-[#1E2430] border border-[#1F242D] text-xs text-slate-200">
            <PackageCheck className="w-3.5 h-3.5 text-[#34D399]" /> Place
          </button>
          <button onClick={() => onPreset('stow')} className="flex items-center justify-center gap-2 py-2 px-3 rounded bg-[#151921] hover:bg-[#1E2430] border border-[#1F242D] text-xs text-slate-200">
            <Lock className="w-3.5 h-3.5 text-amber-400" /> Stow
          </button>
          <button onClick={onSend} className="flex items-center justify-center gap-2 py-2 px-3 rounded bg-[#15221E] hover:bg-[#1C2E28] border border-[#34D399]/30 text-xs text-[#34D399] font-medium">
            <Send className="w-3.5 h-3.5" /> Send Now
          </button>
          <button onClick={() => onPreset('estop')} className="flex items-center justify-center gap-2 py-2 px-3 rounded bg-[#DC2626] hover:bg-[#B91C1C] text-xs text-white font-bold">
            <OctagonAlert className="w-3.5 h-3.5" /> E-STOP
          </button>
        </div>

        <div className="px-3 py-2 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs flex items-center justify-between">
          <span className="text-slate-500">ACTIVE SERIAL FRAME</span>
          <span className="text-[#34D399]">{state?.last_cmd || 'SET,90,90,90,90,90,45'}</span>
        </div>
      </div>
    </div>
  );
}
