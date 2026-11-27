import React, { useEffect, useState } from 'react';
import { apiPost } from '../api';

const KIN_SLIDERS = [
  { key: 'waist', label: 'Waist', min: 0, max: 180 },
  { key: 'shoulder', label: 'Shoulder', min: 0, max: 180 },
  { key: 'elbow', label: 'Elbow', min: 0, max: 180 },
  { key: 'wrist_pitch', label: 'Wrist Pitch', min: 0, max: 180 },
  { key: 'wrist_roll', label: 'Wrist Roll', min: 0, max: 180 },
  { key: 'gripper', label: 'Gripper', min: 0, max: 90 },
];

export default function KinematicsPage({ state, onChangeJoint }) {
  const [omegas, setOmegas] = useState([10, 0, 0, 0, 0]);
  const [velKin, setVelKin] = useState(null);

  useEffect(() => {
    apiPost('/api/kinematics/velocity', { omegas_deg: omegas })
      .then(setVelKin)
      .catch(console.error);
  }, [omegas, state?.joints]);

  const kin = velKin || state?.kinematics;
  const pose = kin?.pose_mm || { x: 0, y: 0, z: 0, reach: 0 };

  return (
    <div className="space-y-3">
      {/* DH Table */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 overflow-x-auto">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-2.5">
          6-DOF Denavit–Hartenberg Parameters
        </div>
        <table className="w-full text-xs font-mono-num text-left">
          <thead className="text-slate-400 border-b border-[#1F242D]">
            <tr>
              <th className="py-1.5">Joint</th>
              <th>Name</th>
              <th>d (m)</th>
              <th>a (m)</th>
              <th>α (rad)</th>
              <th>Angle (°)</th>
              <th>θ (rad)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F242D]/60">
            {kin?.dh_table?.map((r) => (
              <tr key={r.joint}>
                <td className="py-1.5 text-slate-400">J{r.joint + 1}</td>
                <td className="text-slate-200">{r.name}</td>
                <td className="text-slate-300">{r.d.toFixed(2)}</td>
                <td className="text-slate-300">{r.a.toFixed(2)}</td>
                <td className="text-slate-300">{r.alpha}</td>
                <td className="text-[#34D399]">{r.angle}°</td>
                <td className="text-[#22D3EE]">{r.theta.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Live Joint Sliders */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-3">
          Live Joint Sliders (Move Arm &amp; Update Kinematics)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {KIN_SLIDERS.map(({ key, label, min, max }) => {
            const val = state?.joints?.[key] ?? 90;
            return (
              <div key={key} className="bg-[#090B0E] border border-[#1F242D] rounded p-2.5">
                <div className="flex justify-between text-xs font-mono-num mb-1.5">
                  <span className="text-slate-400">{label}</span>
                  <span className="text-[#34D399]">{val}°</span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  value={val}
                  onChange={(e) => onChangeJoint(key, Number(e.target.value), 'Kinematics')}
                  className="robo-slider w-full"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Jacobian & Velocity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Target Angular Velocities (°/s)
          </div>
          {['Waist ω1', 'Shoulder ω2', 'Elbow ω3', 'Wrist Pitch ω4', 'Wrist Roll ω5'].map((lbl, idx) => (
            <div key={lbl}>
              <div className="flex justify-between text-xs font-mono-num mb-1">
                <span className="text-slate-400">{lbl}</span>
                <span className="text-[#22D3EE]">{omegas[idx]} °/s</span>
              </div>
              <input
                type="range"
                min="-90"
                max="90"
                value={omegas[idx]}
                onChange={(e) => {
                  const next = [...omegas];
                  next[idx] = Number(e.target.value);
                  setOmegas(next);
                }}
                className="robo-slider w-full"
              />
            </div>
          ))}
        </div>

        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3 font-mono-num">
          <div className="p-3 rounded bg-[#090B0E] border border-[#1F242D]">
            <div className="text-[10px] text-slate-400">END EFFECTOR POSE (X, Y, Z)</div>
            <div className="text-lg text-[#34D399] font-semibold mt-1">
              {pose.x.toFixed(1)}, {pose.y.toFixed(1)}, {pose.z.toFixed(1)} mm
            </div>
          </div>
          <div className="p-3 rounded bg-[#090B0E] border border-[#1F242D]">
            <div className="text-[10px] text-slate-400">LINEAR VELOCITY</div>
            <div className="text-lg text-[#22D3EE] font-semibold mt-1">
              {(kin?.linear_velocity_mms ?? 0).toFixed(2)} mm/s
            </div>
          </div>
          <div className="p-3 rounded bg-[#090B0E] border border-[#1F242D]">
            <div className="text-[10px] text-slate-400">MANIPULABILITY INDEX</div>
            <div className="text-lg text-amber-400 font-semibold mt-1">
              {(kin?.manipulability ?? 0).toFixed(5)}{' '}
              <span className="text-xs text-slate-300">
                {kin?.near_singularity ? 'NEAR SINGULARITY' : 'NOMINAL'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
