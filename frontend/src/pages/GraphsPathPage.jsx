import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { DsaHeader, WhereUsedCard, ComplexityPanel, CodePanel } from '../components/DsaWidgets';
import { gridPathfind } from '../utils/dsaCore';

const GRAPH_CODE = `// A* heuristic: Manhattan distance |r1-r2| + |c1-c2|
const h = Math.abs(nr - goal[0]) + Math.abs(nc - goal[1]);
pq.push({ pos: [nr, nc], f: tentG + h });`;

export default function GraphsPathPage({ onChangeJoint }) {
  const rows = 7;
  const cols = 10;
  const start = [5, 1];
  const goal = [1, 8];
  const [algo, setAlgo] = useState('astar');
  const [obstacles, setObstacles] = useState(new Set(['2,4', '3,4', '4,4', '5,4', '2,6', '3,6']));
  const [visited, setVisited] = useState([]);
  const [path, setPath] = useState([]);

  const toggleObs = (r, c) => {
    if ((r === start[0] && c === start[1]) || (r === goal[0] && c === goal[1])) return;
    const k = `${r},${c}`;
    setObstacles((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  };

  const runSearch = async () => {
    const res = gridPathfind(rows, cols, start, goal, obstacles, algo);
    setPath([]);
    for (let i = 1; i <= res.visitedOrder.length; i++) {
      setVisited(res.visitedOrder.slice(0, i));
      await new Promise((r) => setTimeout(r, 25));
    }
    setPath(res.path);
  };

  const replayPathOnArm = async () => {
    for (const [r, c] of path) {
      const waist = Math.round(40 + (c / (cols - 1)) * 100);
      const shoulder = Math.round(20 + ((rows - 1 - r) / (rows - 1)) * 60);
      onChangeJoint('waist', waist, 'PathPlan');
      onChangeJoint('shoulder', shoulder, 'PathPlan');
      await new Promise((res) => setTimeout(res, 220));
    }
  };

  const visSet = new Set(visited.map(([r, c]) => `${r},${c}`));
  const pathSet = new Set(path.map(([r, c]) => `${r},${c}`));

  return (
    <div className="space-y-3">
      <DsaHeader
        title="Graphs & Path Planning (BFS, DFS, Dijkstra, A*)"
        subtitle="Click cells to toggle obstacles, animate search, and replay path waypoints on the arm"
        badge="DEMO / SIMULATION"
      />
      <WhereUsedCard text="Simulates collision-free end-effector path planning across a discretized workcell grid, converting cells to Waist/Shoulder waypoints." />

      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {['bfs', 'dfs', 'dijkstra', 'astar'].map((a) => (
            <button key={a} onClick={() => setAlgo(a)} className={`px-2.5 py-1 rounded text-xs font-mono-num uppercase border ${algo === a ? 'bg-[#15221E] border-[#34D399] text-[#34D399]' : 'bg-[#090B0E] border-[#1F242D] text-slate-400'}`}>
              {a}
            </button>
          ))}
          <button onClick={runSearch} className="flex items-center gap-1 px-3 py-1 rounded bg-[#15221E] border border-[#34D399]/40 text-xs text-[#34D399]">
            <Play className="w-3.5 h-3.5" /> Run Search
          </button>
          {path.length > 0 && (
            <button onClick={replayPathOnArm} className="px-3 py-1 rounded bg-[#151921] border border-[#22D3EE]/40 text-xs text-[#22D3EE]">
              Replay {path.length} Waypoints on Arm
            </button>
          )}
          <span className="ml-auto text-xs font-mono-num text-slate-400">
            Visited: <span className="text-[#22D3EE]">{visited.length}</span> &nbsp;|&nbsp; Path: <span className="text-[#34D399]">{path.length}</span>
          </span>
        </div>

        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((__, c) => {
              const k = `${r},${c}`;
              const isStart = r === start[0] && c === start[1];
              const isGoal = r === goal[0] && c === goal[1];
              const isObs = obstacles.has(k);
              const isPath = pathSet.has(k);
              const isVis = visSet.has(k);
              let bg = 'bg-[#090B0E]';
              if (isStart) bg = 'bg-[#22D3EE] text-[#090B0E]';
              else if (isGoal) bg = 'bg-[#F59E0B] text-[#090B0E]';
              else if (isObs) bg = 'bg-slate-700';
              else if (isPath) bg = 'bg-[#34D399] text-[#090B0E]';
              else if (isVis) bg = 'bg-[#15221E]';
              return (
                <button
                  key={k}
                  onClick={() => toggleObs(r, c)}
                  className={`h-8 rounded border border-[#1F242D] text-[10px] font-mono-num ${bg}`}
                >
                  {isStart ? 'S' : isGoal ? 'G' : ''}
                </button>
              );
            })
          )}
        </div>
      </div>

      <ComplexityPanel
        rows={[
          { op: 'BFS / DFS', best: 'O(V+E)', avg: 'O(V+E)', worst: 'O(V+E)', space: 'O(V)' },
          { op: 'Dijkstra / A*', best: 'O(E)', avg: 'O(E log V)', worst: 'O(E log V)', space: 'O(V)' },
        ]}
      />
      <CodePanel code={GRAPH_CODE} />
    </div>
  );
}
