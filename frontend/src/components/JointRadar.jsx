import React from 'react';
import { Radar } from 'lucide-react';

const AXES = [
  { key: 'waist', label: 'J1 WAIST', max: 180 },
  { key: 'shoulder', label: 'J2 SHLDR', max: 180 },
  { key: 'elbow', label: 'J3 ELBOW', max: 180 },
  { key: 'wrist_pitch', label: 'J4 WRIST P', max: 180 },
  { key: 'wrist_roll', label: 'J5 WRIST R', max: 180 },
  { key: 'gripper', label: 'J6 GRIPPER', max: 90 },
];

export default function JointRadar({ joints, kinematics, controlMode }) {
  const cx = 130;
  const cy = 115;
  const radius = 74;

  const pointsForRatio = (ratios) =>
    ratios
      .map((r, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / AXES.length;
        const x = cx + Math.cos(angle) * radius * r;
        const y = cy + Math.sin(angle) * radius * r;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const currentRatios = AXES.map(({ key, max }) => {
    const val = joints?.[key] ?? 0;
    return Math.max(0.05, Math.min(1, val / max));
  });

  const manip = kinematics?.manipulability ?? 0;
  const nearSing = kinematics?.near_singularity;

  return (
    <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3.5 flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-200 uppercase">
          <Radar className="w-4 h-4 text-[#34D399]" />
          <span>Joint Envelope Radar</span>
        </div>
        <span className="text-[10px] font-mono-num text-[#34D399]">● Normalized 0–100%</span>
      </div>

      <div className="flex justify-center my-1">
        <svg width="260" height="225" viewBox="0 0 260 230">
          {[0.25, 0.5, 0.75, 1].map((lvl) => (
            <polygon
              key={lvl}
              points={pointsForRatio(AXES.map(() => lvl))}
              fill="none"
              stroke="#1F242D"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          ))}
          {AXES.map((ax, i) => {
            const angle = -Math.PI / 2 + (i * 2 * Math.PI) / AXES.length;
            const x2 = cx + Math.cos(angle) * radius;
            const y2 = cy + Math.sin(angle) * radius;
            const lx = cx + Math.cos(angle) * (radius + 22);
            const ly = cy + Math.sin(angle) * (radius + 16);
            return (
              <g key={ax.key}>
                <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#1F242D" strokeWidth="1" />
                <text
                  x={lx}
                  y={ly}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#94A3B8"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {ax.label}
                </text>
              </g>
            );
          })}
          <polygon
            points={pointsForRatio(currentRatios)}
            fill="rgba(52, 211, 153, 0.16)"
            stroke="#34D399"
            strokeWidth="2"
          />
          {currentRatios.map((r, i) => {
            const angle = -Math.PI / 2 + (i * 2 * Math.PI) / AXES.length;
            return (
              <circle
                key={i}
                cx={cx + Math.cos(angle) * radius * r}
                cy={cy + Math.sin(angle) * radius * r}
                r="3.2"
                fill="#34D399"
              />
            );
          })}
        </svg>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1F242D] text-[10px] font-mono-num">
        <div>
          <div className="text-slate-500">ACTIVE MODE</div>
          <div className="text-[#22D3EE] font-semibold mt-0.5">{controlMode || 'Manual'}</div>
        </div>
        <div>
          <div className="text-slate-500">MANIPULABILITY</div>
          <div className="text-slate-200 font-semibold mt-0.5">{manip.toFixed(4)}</div>
        </div>
        <div>
          <div className="text-slate-500">SAFETY ENVELOPE</div>
          <div className={`font-semibold mt-0.5 ${nearSing ? 'text-amber-400' : 'text-[#34D399]'}`}>
            {nearSing ? 'SINGULARITY' : 'NOMINAL'}
          </div>
        </div>
      </div>
    </div>
  );
}
