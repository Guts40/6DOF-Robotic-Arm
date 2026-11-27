import React from 'react';

const JOINTS_META = [
  { key: 'waist', code: 'J1', name: 'WAIST', min: 0, max: 180 },
  { key: 'shoulder', code: 'J2', name: 'SHOULDER', min: 0, max: 90 },
  { key: 'elbow', code: 'J3', name: 'ELBOW', min: 0, max: 180 },
  { key: 'wrist_pitch', code: 'J4', name: 'WRIST P', min: 50, max: 180 },
  { key: 'wrist_roll', code: 'J5', name: 'WRIST R', min: 0, max: 180 },
  { key: 'gripper', code: 'J6', name: 'GRIPPER', min: 0, max: 90 },
];

export default function JointTelemetryStrip({ joints }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
      {JOINTS_META.map(({ key, code, name, min, max }) => {
        const val = joints?.[key] ?? (key === 'gripper' ? 45 : 90);
        const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
        return (
          <div
            key={key}
            className="bg-[#11141A] border border-[#1F242D] rounded-lg px-3 py-2.5 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-[10px] font-mono-num">
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
                {code} · {name}
              </span>
              <span className="text-slate-500">
                {min}°–{max}°
              </span>
            </div>

            <div className="mt-1.5 flex items-baseline justify-between">
              <span className="text-xl font-semibold font-mono-num text-slate-100">
                {val}°
              </span>
              <span className="text-[10px] font-mono-num text-slate-400">
                {pct.toFixed(0)}%
              </span>
            </div>

            <div className="mt-2 h-1 w-full bg-[#1F242D] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#34D399] transition-all duration-150"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
