import React, { useEffect, useRef, useState } from 'react';
import { LabHeader, EquationsPanel } from '../components/LabWidgets';
import { calcPwmMetrics, PCA9685_PERIOD_US, PCA9685_TICK_US } from '../utils/labMath';

const JOINTS_CFG = [
  { key: 'waist', code: 'J1', name: 'Waist', maxRange: 180 },
  { key: 'shoulder', code: 'J2', name: 'Shoulder', maxRange: 180 },
  { key: 'elbow', code: 'J3', name: 'Elbow', maxRange: 180 },
  { key: 'wrist_pitch', code: 'J4', name: 'Wrist Pitch', maxRange: 180 },
  { key: 'wrist_roll', code: 'J5', name: 'Wrist Roll', maxRange: 180 },
  { key: 'gripper', code: 'J6', name: 'Gripper', maxRange: 90 },
];

export default function PwmElectronicsPage({ state, onChangeJoint }) {
  const [minUs, setMinUs] = useState(500);
  const [maxUs, setMaxUs] = useState(2500);
  const [selectedJoint, setSelectedJoint] = useState('waist');
  const canvasRef = useRef(null);

  const joints = state?.joints || {
    waist: 90, shoulder: 90, elbow: 90, wrist_pitch: 90, wrist_roll: 90, gripper: 45,
  };

  const rows = JOINTS_CFG.map((j) => ({
    ...j,
    ...calcPwmMetrics(joints[j.key] ?? 90, j.maxRange, minUs, maxUs),
  }));

  const activeRow = rows.find((r) => r.key === selectedJoint) || rows[0];

  // Live Canvas PWM Waveform
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Background & grid
    ctx.fillStyle = '#090B0E';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1F242D';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += w / 10) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 20; y < h; y += 30) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const padL = 42;
    const padR = 20;
    const plotW = w - padL - padR;
    const yLow = h - 38;
    const yHigh = 34;

    // Show 1.25 periods (25 ms) so 20 ms period + pulse width are clearly visible
    const totalWindowUs = 25000;
    const periodX = padL + (PCA9685_PERIOD_US / totalWindowUs) * plotW;
    const pulseX = padL + (activeRow.pulseUs / totalWindowUs) * plotW;

    // Draw PWM square wave
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(padL, yLow);
    ctx.lineTo(padL, yHigh);
    ctx.lineTo(pulseX, yHigh);
    ctx.lineTo(pulseX, yLow);
    ctx.lineTo(periodX, yLow);
    ctx.lineTo(periodX, yHigh);
    const secondPulseX = Math.min(w - padR, periodX + (activeRow.pulseUs / totalWindowUs) * plotW);
    ctx.lineTo(secondPulseX, yHigh);
    if (secondPulseX < w - padR) {
      ctx.lineTo(secondPulseX, yLow);
      ctx.lineTo(w - padR, yLow);
    }
    ctx.stroke();

    // Markers for pulse width & period
    ctx.strokeStyle = '#22D3EE';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(pulseX, yHigh - 10); ctx.lineTo(pulseX, yLow + 14); ctx.stroke();
    ctx.strokeStyle = '#F59E0B';
    ctx.beginPath(); ctx.moveTo(periodX, yHigh - 10); ctx.lineTo(periodX, yLow + 14); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#22D3EE';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText(`PW: ${activeRow.pulseUs.toFixed(0)} µs (${activeRow.dutyPct.toFixed(2)}%)`, padL + 4, 20);

    ctx.fillStyle = '#F59E0B';
    ctx.fillText('T = 20 ms (50 Hz)', periodX - 115, h - 10);

    ctx.fillStyle = '#94A3B8';
    ctx.fillText('3.3V', 8, yHigh + 4);
    ctx.fillText('0V', 14, yLow + 4);
  }, [activeRow]);

  return (
    <div className="space-y-3">
      <LabHeader
        title="PWM Electronics & PCA9685 Timing"
        subtitle="Live 50 Hz servo pulse-width modulation, 12-bit PCA9685 counts, and hardware signal path"
        badge="SIMULATION"
      />

      {/* Config + Quick Slider */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3.5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-[10px] font-mono-num text-slate-400 mb-1">MIN PULSE (µs)</label>
          <input
            type="number"
            min="300"
            max="1200"
            step="50"
            value={minUs}
            onChange={(e) => setMinUs(Number(e.target.value))}
            className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs font-mono-num text-slate-200"
          />
        </div>
        <div>
          <label className="block text-[10px] font-mono-num text-slate-400 mb-1">MAX PULSE (µs)</label>
          <input
            type="number"
            min="1800"
            max="3000"
            step="50"
            value={maxUs}
            onChange={(e) => setMaxUs(Number(e.target.value))}
            className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs font-mono-num text-slate-200"
          />
        </div>
        <div>
          <label className="block text-[10px] font-mono-num text-slate-400 mb-1">WAVEFORM JOINT</label>
          <select
            value={selectedJoint}
            onChange={(e) => setSelectedJoint(e.target.value)}
            className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs font-mono-num text-slate-200"
          >
            {JOINTS_CFG.map((j) => (
              <option key={j.key} value={j.key}>{j.code} · {j.name}</option>
            ))}
          </select>
        </div>
        <div>
          <div className="flex justify-between text-[10px] font-mono-num text-slate-400 mb-1">
            <span>TEST {activeRow.code} ANGLE</span>
            <span className="text-[#34D399]">{activeRow.angle}°</span>
          </div>
          <input
            type="range"
            min="0"
            max={activeRow.maxRange}
            value={activeRow.angle}
            onChange={(e) => onChangeJoint(activeRow.key, Number(e.target.value))}
            className="robo-slider w-full"
          />
        </div>
      </div>

      {/* Live Canvas Waveform */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3.5">
        <div className="flex items-center justify-between mb-2 text-xs font-mono-num">
          <span className="font-semibold text-slate-200 uppercase font-sans tracking-wider">
            Live PWM Scope ({activeRow.code} · {activeRow.name})
          </span>
          <span className="text-[#34D399]">
            Count: {activeRow.count} / 4096 &nbsp;|&nbsp; Tick: {PCA9685_TICK_US.toFixed(3)} µs
          </span>
        </div>
        <canvas ref={canvasRef} width={760} height={180} className="w-full h-44 rounded border border-[#1F242D]" />
      </div>

      {/* Live J1-J6 Table */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3.5 overflow-x-auto">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-200 mb-2">
          Live J1–J6 PCA9685 Register Table
        </div>
        <table className="w-full text-xs font-mono-num text-left">
          <thead className="text-slate-400 border-b border-[#1F242D]">
            <tr>
              <th className="py-1.5">Joint</th>
              <th>Angle (°)</th>
              <th>Pulse Width (µs)</th>
              <th>Period</th>
              <th>Duty Cycle</th>
              <th>12-Bit Count</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F242D]/60">
            {rows.map((r) => (
              <tr
                key={r.key}
                onClick={() => setSelectedJoint(r.key)}
                className={`cursor-pointer hover:bg-[#151921] ${r.key === selectedJoint ? 'bg-[#15221E]/60' : ''}`}
              >
                <td className="py-1.5 text-slate-200">{r.code} · {r.name}</td>
                <td className="text-[#34D399]">{r.angle}°</td>
                <td className="text-[#22D3EE]">{r.pulseUs.toFixed(1)} µs</td>
                <td className="text-slate-400">20 ms (50 Hz)</td>
                <td className="text-slate-200">{r.dutyPct.toFixed(2)}%</td>
                <td className="text-amber-300">{r.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Block Diagram */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3.5 space-y-2.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
          Hardware Signal &amp; Power Architecture
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
          {['Web UI (WS)', 'ESP32', 'I2C (400 kHz)', 'PCA9685 (0x40)', 'Servos (CH0–5)'].map((blk, i, arr) => (
            <React.Fragment key={blk}>
              <div className="px-3 py-1.5 rounded bg-[#090B0E] border border-[#34D399]/30 text-[#34D399]">{blk}</div>
              {i < arr.length - 1 && <span className="text-slate-500">→</span>}
            </React.Fragment>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
          {['Battery / 6V Supply', '5V–6V Regulator (V+)', 'Servo Power Rail (High Current)'].map((blk, i, arr) => (
            <React.Fragment key={blk}>
              <div className="px-3 py-1.5 rounded bg-[#090B0E] border border-amber-400/30 text-amber-300">{blk}</div>
              {i < arr.length - 1 && <span className="text-slate-500">→</span>}
            </React.Fragment>
          ))}
        </div>
      </div>

      <EquationsPanel
        equations={[
          'pulse_us = min_us + (angle / range) × (max_us − min_us)',
          'tick = 20000 µs / 4096 = 4.8828 µs',
          'count = round(pulse_us / tick)',
          'duty_% = (pulse_us / 20000) × 100%',
        ]}
      />
    </div>
  );
}
