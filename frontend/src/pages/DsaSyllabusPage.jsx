import React from 'react';
import { ArrowRight } from 'lucide-react';
import { DsaHeader, WhereUsedCard, ComplexityPanel, CodePanel } from '../components/DsaWidgets';

const CSE256_ROWS = [
  { unit: 'Unit I (Fill exact title)', topic: 'Arrays, Asymptotic Complexity & Ring Buffers', pageId: 'dsa_arrays', pageName: 'Arrays & Complexity', where: 'App.jsx (6-joint array + 24-sample RingBuffer)' },
  { unit: 'Unit II (Fill exact title)', topic: 'Singly / Doubly Linked Lists', pageId: 'dsa_linked', pageName: 'Linked Lists', where: 'Motion Recorder waypoint sequence model' },
  { unit: 'Unit III (Fill exact title)', topic: 'Stacks & Queues / Priority Heaps / Deques', pageId: 'dsa_stacks', pageName: 'Stacks & Queues', where: 'Manual Control Undo/Redo & ESP32 Command FIFO' },
  { unit: 'Unit IV (Fill exact title)', topic: 'Hash Tables, Trees & Binary Search Trees', pageId: 'dsa_hash', pageName: 'Hash Tables & Trees', where: 'gesture_server.py GESTURE_MAP & ArmViewport3D scene tree' },
  { unit: 'Unit V (Fill exact title)', topic: 'Graphs, BFS/DFS, Shortest Path (Dijkstra / A*)', pageId: 'dsa_graphs', pageName: 'Graphs & Path Planning', where: 'Workcell obstacle avoidance → arm waypoints' },
  { unit: 'Unit VI (Fill exact title)', topic: 'Sorting, Searching, Recursion & Dynamic Programming', pageId: 'dsa_sort', pageName: 'Sorting & DP', where: 'Saved Motion Library sort/binary-search & task DP' },
];

export default function DsaSyllabusPage({ onNavigate }) {
  return (
    <div className="space-y-3">
      <DsaHeader
        title="CSE256 Data Structures & Algorithms — Syllabus Map"
        subtitle="Mapping CSE256 units to ROBO-ARM OS interactive DSA modules (edit unit titles as needed)"
        badge="DEMO / SIMULATION"
      />
      <WhereUsedCard text="Connects every CSE256 topic directly to the file and data structure in ROBO-ARM OS." />

      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 overflow-x-auto">
        <table className="w-full text-xs font-mono-num text-left">
          <thead className="text-slate-400 border-b border-[#1F242D]">
            <tr>
              <th className="py-2">CSE256 Unit</th>
              <th>Topic</th>
              <th>Where Used in Arm</th>
              <th className="text-right">Open</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F242D]/60">
            {CSE256_ROWS.map((r, i) => (
              <tr key={i} className="hover:bg-[#151921]">
                <td className="py-2 text-[#22D3EE]">{r.unit}</td>
                <td className="text-slate-200 font-sans">{r.topic}</td>
                <td className="text-slate-400 font-sans">{r.where}</td>
                <td className="text-right">
                  <button
                    onClick={() => onNavigate(r.pageId)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#15221E] border border-[#34D399]/30 text-[#34D399]"
                  >
                    <span>{r.pageName}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ComplexityPanel rows={[{ op: 'Overall Suite', best: 'O(1)', avg: 'O(log n)–O(n log n)', worst: 'O(n²)', space: 'O(n)' }]} />
      <CodePanel title="Syllabus Mapping Note" code={`// Edit CSE256_ROWS in frontend/src/pages/DsaSyllabusPage.jsx to match your exact syllabus unit names.`} />
    </div>
  );
}
