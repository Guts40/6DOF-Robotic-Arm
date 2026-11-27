import React, { useState } from 'react';
import { Sliders, Minus, Plus } from 'lucide-react';

const SERVO_ROWS = [
  { key: 'waist', code: 'J1', name: 'Waist', min: 0, max: 180 },
  { key: 'shoulder', code: 'J2', name: 'Shldr', min: 0, max: 180 },
  { key: 'elbow', code: 'J3', name: 'Elbow', min: 0, max: 180 },
  { key: 'wrist_pitch', code: 'J4', name: 'Pitch', min: 0, max: 180 },
  { key: 'wrist_roll', code: 'J5', name: 'Roll', min: 0, max: 180 },
  { key: 'gripper', code: 'J6', name: 'Grip', min: 0, max: 90 },
];

export default function JointControlPanel({ joints, onChangeJoint, onHome, lastCmd, espConnected }) {
  const [jogStep, setJogStep] = useState(2);

  const cycleJog = () => {
    setJogStep((s) => (s === 1 ? 2 : s === 2 ? 5 : 1));
  };

  return (
    <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3.5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-200 uppercase">
          <Sliders className="w-4 h-4 text-[#34D399]" />
          <span>Real-Time Joint Servo Control</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={onHome}
            className="px-2.5 py-1 rounded bg-[#151921] hover:bg-[#1E2430] border border-[#1F242D] text-[11px] font-mono-num text-slate-300"
          >
            Home
          </button>
          <button
            onClick={cycleJog}
            className="px-2.5 py-1 rounded bg-[#15221E] border border-[#34D399]/30 text-[11px] font-mono-num text-[#34D399]"
            title="Click to cycle jog step"
          >
            Jog {jogStep}°
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {SERVO_ROWS.map(({ key, code, name, min, max }) => {
          const val = joints?.[key] ?? (key === 'gripper' ? 45 : 90);
          return (
            <div key={key} className="grid grid-cols-[64px_24px_1fr_24px_54px] items-center gap-2">
              <div className="text-[11px] font-mono-num text-slate-400">
                <span className="text-slate-200 font-semibold">{code}</span> {name}
              </div>
              <button
                onClick={() => onChangeJoint(key, Math.max(min, val - jogStep))}
                className="w-6 h-6 rounded bg-[#151921] hover:bg-[#1F242D] border border-[#1F242D] flex items-center justify-center text-slate-300"
              >
                <Minus className="w-3 h-3" />
              </button>
              <input
                type="range"
                min={min}
                max={max}
                value={val}
                onChange={(e) => onChangeJoint(key, Number(e.target.value))}
                className="robo-slider w-full"
              />
              <button
                onClick={() => onChangeJoint(key, Math.min(max, val + jogStep))}
                className="w-6 h-6 rounded bg-[#151921] hover:bg-[#1F242D] border border-[#1F242D] flex items-center justify-center text-slate-300"
              >
                <Plus className="w-3 h-3" />
              </button>
              <div className="px-2 py-1 rounded bg-[#090B0E] border border-[#1F242D] text-right text-xs font-mono-num text-[#34D399]">
                {val}°
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 pt-2.5 border-t border-[#1F242D] flex items-center justify-between text-[10px] font-mono-num">
        <span className="flex items-center gap-1.5 text-slate-400">
          <span className={`w-1.5 h-1.5 rounded-full ${espConnected ? 'bg-[#34D399]' : 'bg-amber-400'}`} />
          {espConnected ? 'ESP32 Serial Active' : 'Simulation Mode'}
        </span>
        <span className="text-slate-400 truncate max-w-[180px]" title={lastCmd}>
          {lastCmd || 'SET,90,90,90,90,90,45'}
        </span>
      </div>
    </div>
  );
}
