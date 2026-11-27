import React, { useMemo, useState } from 'react';
import { DsaHeader, WhereUsedCard, ComplexityPanel, CodePanel } from '../components/DsaWidgets';
import { WaveformChart } from '../components/LabWidgets';

const RING_CODE = `class RingBuffer {
  constructor(capacity = 24) {
    this.data = new Array(capacity).fill(null);
    this.head = 0; this.size = 0;
  }
  push(item) {
    this.data[this.head] = item;
    this.head = (this.head + 1) % this.capacity;
    if (this.size < this.capacity) this.size++;
  }
}`;

export default function ArraysComplexityPage({ state, telemetryHistory }) {
  const [nVal, setNVal] = useState(32);
  const [selectedJoint, setSelectedJoint] = useState('waist');

  const joints = state?.joints || { waist: 90, shoulder: 90, elbow: 90, wrist_pitch: 90, wrist_roll: 90, gripper: 45 };
  const fixedArr = [joints.waist, joints.shoulder, joints.elbow, joints.wrist_pitch, joints.wrist_roll, joints.gripper];

  const seriesData = useMemo(() => {
    const vals = telemetryHistory.length
      ? telemetryHistory.map((s) => s[selectedJoint] ?? 90)
      : [joints[selectedJoint] ?? 90];
    return vals;
  }, [telemetryHistory, selectedJoint, joints]);

  const bigO = [
    { label: 'O(1)', ops: 1, color: '#34D399' },
    { label: 'O(log n)', ops: Math.round(Math.log2(nVal)), color: '#22D3EE' },
    { label: 'O(n)', ops: nVal, color: '#60A5FA' },
    { label: 'O(n log n)', ops: Math.round(nVal * Math.log2(nVal)), color: '#F59E0B' },
    { label: 'O(n²)', ops: nVal * nVal, color: '#EF4444' },
  ];
  const maxOps = Math.max(...bigO.map((b) => b.ops), 1);

  return (
    <div className="space-y-3">
      <DsaHeader
        title="Arrays, Ring Buffer & Big-O Complexity"
        subtitle="Fixed 6-DOF joint array, circular telemetry ring buffer, and asymptotic growth visualiser"
        badge="LIVE IN ROBOT CODE"
      />
      <WhereUsedCard text="App.jsx stores the 6 joint angles in a fixed 6-element array/map and logs live WebSocket telemetry into a 24-slot RingBuffer." />

      {/* Fixed Array */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
          Fixed Joint Array (O(1) Indexed Access)
        </div>
        <div className="grid grid-cols-6 gap-2 font-mono-num text-xs">
          {fixedArr.map((v, i) => (
            <div key={i} className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] text-center">
              <div className="text-[10px] text-slate-500">idx [{i}]</div>
              <div className="text-base font-semibold text-[#34D399]">{v}°</div>
            </div>
          ))}
        </div>
      </div>

      {/* Ring Buffer + Live Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between bg-[#11141A] border border-[#1F242D] rounded-lg px-3.5 py-2">
            <span className="text-xs font-mono-num text-slate-300">Ring Buffer Samples: {telemetryHistory.length} / 24</span>
            <select
              value={selectedJoint}
              onChange={(e) => setSelectedJoint(e.target.value)}
              className="bg-[#090B0E] border border-[#1F242D] rounded px-2 py-1 text-xs font-mono-num text-slate-200"
            >
              {['waist', 'shoulder', 'elbow', 'wrist_pitch', 'wrist_roll', 'gripper'].map((k) => (
                <option key={k} value={k}>{k}</option>
              ))}
            </select>
          </div>
          <WaveformChart
            title={`Live Circular Buffer (${selectedJoint})`}
            xMinLabel="oldest"
            xMaxLabel="newest"
            yUnit="°"
            series={[{ name: selectedJoint, data: seriesData, color: '#34D399', width: 2.2 }]}
          />
        </div>

        {/* Big-O Visualiser */}
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">Big-O Operation Counter</span>
            <span className="text-xs font-mono-num text-[#22D3EE]">n = {nVal}</span>
          </div>
          <input type="range" min="4" max="64" step="2" value={nVal} onChange={(e) => setNVal(Number(e.target.value))} className="robo-slider w-full" />
          <div className="space-y-2">
            {bigO.map((b) => (
              <div key={b.label} className="space-y-1">
                <div className="flex justify-between text-xs font-mono-num">
                  <span className="text-slate-300">{b.label}</span>
                  <span style={{ color: b.color }}>{b.ops} ops</span>
                </div>
                <div className="h-2 bg-[#090B0E] rounded overflow-hidden">
                  <div className="h-full transition-all" style={{ width: `${Math.max(2, (b.ops / maxOps) * 100)}%`, background: b.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ComplexityPanel
        rows={[
          { op: 'Array Access [i]', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(n)' },
          { op: 'RingBuffer.push()', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(cap)' },
        ]}
      />
      <CodePanel code={RING_CODE} />
    </div>
  );
}
