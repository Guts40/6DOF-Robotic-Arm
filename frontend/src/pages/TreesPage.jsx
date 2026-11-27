import React, { useRef, useState } from 'react';
import { DsaHeader, WhereUsedCard, ComplexityPanel, CodePanel } from '../components/DsaWidgets';
import { BinarySearchTree } from '../utils/dsaCore';

const BST_CODE = `traverse(order = 'inorder') {
  const res = [];
  const dfs = (n) => {
    if (!n) return;
    if (order === 'preorder') res.push(n.val);
    dfs(n.left);
    if (order === 'inorder') res.push(n.val);
    dfs(n.right);
    if (order === 'postorder') res.push(n.val);
  };
  dfs(this.root);
  return res;
}`;

function collectLayout(node, x, y, dx, nodes = [], edges = []) {
  if (!node) return { nodes, edges };
  nodes.push({ val: node.val, x, y });
  if (node.left) {
    edges.push([x, y, x - dx, y + 48]);
    collectLayout(node.left, x - dx, y + 48, dx * 0.52, nodes, edges);
  }
  if (node.right) {
    edges.push([x, y, x + dx, y + 48]);
    collectLayout(node.right, x + dx, y + 48, dx * 0.52, nodes, edges);
  }
  return { nodes, edges };
}

export default function TreesPage({ state }) {
  const bstRef = useRef(null);
  if (!bstRef.current) {
    const b = new BinarySearchTree();
    [90, 45, 135, 30, 60, 110, 160].forEach((v) => b.insert(v));
    bstRef.current = b;
  }
  const [valInput, setValInput] = useState(75);
  const [order, setOrder] = useState('inorder');
  const [trav, setTrav] = useState(bstRef.current.traverse('inorder'));
  const [highlight, setHighlight] = useState(null);
  const [, setTick] = useState(0);

  const layout = collectLayout(bstRef.current.root, 240, 26, 105);
  const joints = state?.joints || { waist: 90, shoulder: 90, elbow: 90, wrist_pitch: 90, wrist_roll: 90, gripper: 45 };
  const chain = [
    'Base', `J1 Waist (${joints.waist}°)`, `J2 Shldr (${joints.shoulder}°)`,
    `J3 Elbow (${joints.elbow}°)`, `J4 Pitch (${joints.wrist_pitch}°)`,
    `J5 Roll (${joints.wrist_roll}°)`, `J6 Grip (${joints.gripper}°)`
  ];

  const animateTrav = async (ord) => {
    setOrder(ord);
    const seq = bstRef.current.traverse(ord);
    setTrav(seq);
    for (const v of seq) {
      setHighlight(v);
      await new Promise((r) => setTimeout(r, 320));
    }
    setHighlight(null);
  };

  return (
    <div className="space-y-3">
      <DsaHeader
        title="Trees — Binary Search Tree & 6-DOF Kinematic Chain"
        subtitle="BST insert/search/delete/traversals and live parent-child kinematic tree"
        badge="LIVE IN ROBOT CODE"
      />
      <WhereUsedCard text="ArmViewport3D.jsx organizes the 6-DOF CAD model as a scene-graph tree (Base → Waist → Shoulder → Elbow → Wrist Pitch → Wrist Roll → Gripper)." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <input type="number" value={valInput} onChange={(e) => setValInput(Number(e.target.value))} className="w-20 bg-[#090B0E] border border-[#1F242D] rounded px-2 py-1 text-xs font-mono-num text-slate-200" />
            <button onClick={() => { bstRef.current.insert(valInput); setTrav(bstRef.current.traverse(order)); setTick((t) => t + 1); }} className="px-2.5 py-1 rounded bg-[#15221E] border border-[#34D399]/40 text-xs text-[#34D399]">Insert</button>
            <button onClick={() => { bstRef.current.delete(valInput); setTrav(bstRef.current.traverse(order)); setTick((t) => t + 1); }} className="px-2.5 py-1 rounded bg-[#1F1518] border border-red-500/40 text-xs text-red-400">Delete</button>
            <button onClick={() => setHighlight(bstRef.current.search(valInput).found ? valInput : null)} className="px-2.5 py-1 rounded bg-[#151921] border border-[#22D3EE]/40 text-xs text-[#22D3EE]">Search</button>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-num">
            {['inorder', 'preorder', 'postorder', 'level'].map((o) => (
              <button key={o} onClick={() => animateTrav(o)} className={`px-2 py-1 rounded border ${order === o ? 'bg-[#15221E] border-[#34D399] text-[#34D399]' : 'bg-[#090B0E] border-[#1F242D] text-slate-400'}`}>
                {o}
              </button>
            ))}
          </div>

          <svg viewBox="0 0 480 220" className="w-full h-auto bg-[#090B0E] rounded border border-[#1F242D]">
            {layout.edges.map(([x1, y1, x2, y2], i) => (
              <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1F242D" strokeWidth="1.5" />
            ))}
            {layout.nodes.map((n, i) => (
              <g key={i}>
                <circle cx={n.x} cy={n.y} r="15" fill={highlight === n.val ? '#34D399' : '#11141A'} stroke="#34D399" strokeWidth="1.5" />
                <text x={n.x} y={n.y + 4} textAnchor="middle" fill={highlight === n.val ? '#090B0E' : '#E2E8F0'} fontSize="10" fontFamily="JetBrains Mono">
                  {n.val}
                </text>
              </g>
            ))}
          </svg>
          <div className="text-xs font-mono-num text-[#22D3EE]">{order}: [{trav.join(', ')}]</div>
        </div>

        {/* Kinematic Tree */}
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Live 6-DOF Kinematic Chain Tree
          </div>
          <div className="space-y-1.5 font-mono-num text-xs">
            {chain.map((lbl, idx) => (
              <div key={lbl} style={{ marginLeft: `${idx * 14}px` }} className="px-2.5 py-1.5 rounded bg-[#090B0E] border border-[#1F242D] text-slate-200 flex items-center gap-2">
                <span className="text-[#34D399]">└─</span>
                <span>{lbl}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ComplexityPanel
        rows={[
          { op: 'BST Search / Insert / Delete', best: 'O(log n)', avg: 'O(log n)', worst: 'O(n)', space: 'O(n)' },
          { op: 'Tree Traversal (DFS / BFS)', best: 'O(n)', avg: 'O(n)', worst: 'O(n)', space: 'O(h)/O(w)' },
        ]}
      />
      <CodePanel code={BST_CODE} />
    </div>
  );
}
