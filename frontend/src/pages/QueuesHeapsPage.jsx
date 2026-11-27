import React, { useRef, useState } from 'react';
import { DsaHeader, WhereUsedCard, ComplexityPanel, CodePanel } from '../components/DsaWidgets';
import { MaxPriorityQueue } from '../utils/dsaCore';

const HEAP_CODE = `class MaxPriorityQueue {
  enqueue(item) { this.heap.push(item); this._siftUp(this.heap.length - 1); }
  dequeue() {
    const top = this.heap[0], last = this.heap.pop();
    if (this.heap.length) { this.heap[0] = last; this._siftDown(0); }
    return top;
  }
}`;

export default function QueuesHeapsPage({ cmdQueue }) {
  const pqRef = useRef(null);
  if (!pqRef.current) {
    const pq = new MaxPriorityQueue();
    pq.enqueue({ cmd: 'JOG W+2', priority: 20 });
    pq.enqueue({ cmd: 'GESTURE S+2', priority: 30 });
    pq.enqueue({ cmd: 'VOICE HOME', priority: 40 });
    pqRef.current = pq;
  }
  const [heapArr, setHeapArr] = useState(pqRef.current.toArray());
  const [served, setServed] = useState('None');
  const [deque, setDeque] = useState(['SET,90,90', 'SET,92,90']);

  const addPq = (cmd, priority) => {
    pqRef.current.enqueue({ cmd, priority });
    setHeapArr(pqRef.current.toArray());
  };

  const popPq = () => {
    const top = pqRef.current.dequeue();
    setServed(top ? `${top.cmd} (prio ${top.priority})` : 'Empty');
    setHeapArr(pqRef.current.toArray());
  };

  return (
    <div className="space-y-3">
      <DsaHeader
        title="FIFO Command Queue, Priority Heap & Deque"
        subtitle="Live ESP32 serial FIFO log + binary max-heap where E-STOP preempts all commands"
        badge="LIVE IN ROBOT CODE"
      />
      <WhereUsedCard text="App.jsx records every serial command in a live FIFO queue; safety arbitration prioritizes E-STOP (100) above Voice (40), Gesture (30), and Jog (20)." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Live FIFO Queue */}
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Live Serial FIFO Queue ({cmdQueue.length})
          </div>
          <div className="space-y-1 max-h-48 overflow-y-auto font-mono-num text-[11px]">
            {cmdQueue.length === 0 ? <div className="text-slate-500">Move a joint to enqueue serial commands</div> :
              cmdQueue.map((c, i) => (
                <div key={i} className="px-2.5 py-1 rounded bg-[#090B0E] border border-[#1F242D] flex justify-between">
                  <span className="text-[#34D399]">{c.cmd}</span>
                  <span className="text-slate-500">{c.t}</span>
                </div>
              ))}
          </div>

          <div className="pt-2 border-t border-[#1F242D] space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">Deque (Double-Ended)</div>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-num">
              <button onClick={() => setDeque((d) => ['FRONT_CMD', ...d])} className="px-2 py-1 rounded bg-[#15221E] text-[#34D399]">Push Front</button>
              <button onClick={() => setDeque((d) => [...d, 'BACK_CMD'])} className="px-2 py-1 rounded bg-[#15221E] text-[#22D3EE]">Push Back</button>
              <button onClick={() => setDeque((d) => d.slice(1))} className="px-2 py-1 rounded bg-[#151921] text-slate-300">Pop Front</button>
              <button onClick={() => setDeque((d) => d.slice(0, -1))} className="px-2 py-1 rounded bg-[#151921] text-slate-300">Pop Back</button>
            </div>
            <div className="p-2 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-[11px] text-slate-300">
              [{deque.join('  |  ')}]
            </div>
          </div>
        </div>

        {/* Binary Max-Heap Priority Queue */}
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Priority Queue (Binary Max-Heap)
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs font-mono-num">
            <button onClick={() => addPq('E-STOP', 100)} className="px-2.5 py-1 rounded bg-[#DC2626] text-white font-bold">+ E-STOP (100)</button>
            <button onClick={() => addPq('VOICE', 40)} className="px-2.5 py-1 rounded bg-[#15221E] border border-[#34D399]/30 text-[#34D399]">+ Voice (40)</button>
            <button onClick={() => addPq('JOG', 20)} className="px-2.5 py-1 rounded bg-[#151921] border border-[#1F242D] text-slate-300">+ Jog (20)</button>
            <button onClick={popPq} className="px-2.5 py-1 rounded bg-[#15221E] border border-[#22D3EE]/40 text-[#22D3EE]">Dequeue Max</button>
          </div>
          <div className="text-xs font-mono-num text-amber-300">Last Served: {served}</div>

          {/* Heap Tree SVG */}
          <svg viewBox="0 0 420 135" className="w-full h-auto bg-[#090B0E] rounded border border-[#1F242D]">
            {heapArr.slice(0, 7).map((item, idx) => {
              const lvl = Math.floor(Math.log2(idx + 1));
              const posInLvl = idx - (2 ** lvl - 1);
              const cols = 2 ** lvl;
              const x = ((posInLvl + 0.5) / cols) * 420;
              const y = 26 + lvl * 42;
              const pIdx = Math.floor((idx - 1) / 2);
              const pLvl = Math.floor(Math.log2(pIdx + 1));
              const pX = ((pIdx - (2 ** pLvl - 1) + 0.5) / 2 ** pLvl) * 420;
              const pY = 26 + pLvl * 42;
              return (
                <g key={idx}>
                  {idx > 0 && <line x1={pX} y1={pY} x2={x} y2={y} stroke="#1F242D" strokeWidth="1.5" />}
                  <rect x={x - 38} y={y - 13} width="76" height="26" rx="4" fill="#11141A" stroke={item.priority >= 100 ? '#EF4444' : '#34D399'} />
                  <text x={x} y={y + 3} textAnchor="middle" fill="#E2E8F0" fontSize="9" fontFamily="JetBrains Mono">
                    {item.cmd}({item.priority})
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="text-[11px] font-mono-num text-slate-400">
            Heap Array: [{heapArr.map((x) => `${x.cmd}:${x.priority}`).join(', ')}]
          </div>
        </div>
      </div>

      <ComplexityPanel
        rows={[
          { op: 'FIFO Queue enqueue / dequeue', best: 'O(1)', avg: 'O(1)', worst: 'O(1)/O(n)', space: 'O(n)' },
          { op: 'Binary Heap enqueue / dequeue', best: 'O(1)', avg: 'O(log n)', worst: 'O(log n)', space: 'O(n)' },
        ]}
      />
      <CodePanel code={HEAP_CODE} />
    </div>
  );
}
