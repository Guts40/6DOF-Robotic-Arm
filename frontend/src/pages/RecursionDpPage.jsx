import React, { useState } from 'react';
import { DsaHeader, WhereUsedCard, ComplexityPanel, CodePanel } from '../components/DsaWidgets';
import { fibCompare, solveKnapsack01 } from '../utils/dsaCore';

const DP_CODE = `// 0/1 Knapsack Task Selection DP
for (let i = 1; i <= n; i++) {
  for (let w = 0; w <= capacity; w++) {
    dp[i][w] = dp[i - 1][w];
    if (weight <= w)
      dp[i][w] = Math.max(dp[i][w], dp[i - 1][w - weight] + value);
  }
}`;

const TASKS = [
  { name: 'Pick Bolt', weight: 2, value: 12 },
  { name: 'Inspect', weight: 3, value: 18 },
  { name: 'Weld Seam', weight: 4, value: 25 },
  { name: 'Place Bin', weight: 1, value: 8 },
];

export default function RecursionDpPage() {
  const [fibN, setFibN] = useState(7);
  const [capacity, setCapacity] = useState(6);

  const fib = fibCompare(fibN);
  const ks = solveKnapsack01(TASKS, capacity);

  return (
    <div className="space-y-3">
      <DsaHeader
        title="Recursion, Memoisation & Dynamic Programming"
        subtitle="Plain recursion vs memoisation call-count explosion and 0/1 Knapsack DP table"
        badge="DEMO / SIMULATION"
      />
      <WhereUsedCard text="Demonstrates how memoisation & bottom-up DP optimize multi-step task scheduling and waypoint energy budgeting." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
          <div className="flex justify-between text-xs font-mono-num">
            <span className="font-semibold uppercase text-slate-200 font-sans">Fibonacci Recursion vs Memo</span>
            <span className="text-[#34D399]">n = {fibN} → F(n) = {fib.value}</span>
          </div>
          <input type="range" min="2" max="12" value={fibN} onChange={(e) => setFibN(Number(e.target.value))} className="robo-slider w-full" />
          <div className="grid grid-cols-2 gap-2 font-mono-num text-xs">
            <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D]">
              <div className="text-[10px] text-slate-500">PLAIN RECURSION CALLS</div>
              <div className="text-lg text-amber-300 font-semibold">{fib.plainCalls}</div>
            </div>
            <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D]">
              <div className="text-[10px] text-slate-500">MEMOISED CALLS</div>
              <div className="text-lg text-[#34D399] font-semibold">{fib.memoCalls}</div>
            </div>
          </div>
          <div className="text-[11px] font-mono-num text-slate-400">
            Recursion Trace (first calls): {fib.plainTree.slice(0, 14).map((t) => `F(${t.k})`).join(' → ')}
          </div>
        </div>

        {/* DP Table */}
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3 overflow-x-auto">
          <div className="flex justify-between text-xs font-mono-num">
            <span className="font-semibold uppercase text-slate-200 font-sans">0/1 Knapsack Task Selection</span>
            <span className="text-[#22D3EE]">Max Score: {ks.maxValue} (Cap {capacity}s)</span>
          </div>
          <input type="range" min="2" max="8" value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="robo-slider w-full" />
          <table className="w-full text-[11px] font-mono-num text-center">
            <thead className="text-slate-400 border-b border-[#1F242D]">
              <tr>
                <th className="py-1 text-left">Task</th>
                {Array.from({ length: capacity + 1 }).map((_, w) => <th key={w}>w={w}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F242D]/60">
              {ks.table.map((row, i) => (
                <tr key={i}>
                  <td className="py-1 text-left text-slate-300">{i === 0 ? '∅' : TASKS[i - 1].name}</td>
                  {row.map((val, w) => (
                    <td key={w} className={i === TASKS.length && w === capacity ? 'text-[#34D399] font-bold' : 'text-slate-400'}>
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ComplexityPanel
        rows={[
          { op: 'Plain Fib(n)', best: 'O(1)', avg: 'O(2^n)', worst: 'O(2^n)', space: 'O(n)' },
          { op: 'Memoised Fib(n)', best: 'O(1)', avg: 'O(n)', worst: 'O(n)', space: 'O(n)' },
          { op: '0/1 Knapsack DP', best: 'O(nW)', avg: 'O(nW)', worst: 'O(nW)', space: 'O(nW)' },
        ]}
      />
      <CodePanel code={DP_CODE} />
    </div>
  );
}
