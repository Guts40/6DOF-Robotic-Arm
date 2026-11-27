import React, { useRef, useState } from 'react';
import { Plus, Trash2, ArrowLeftRight, Play } from 'lucide-react';
import { DsaHeader, WhereUsedCard, ComplexityPanel, CodePanel } from '../components/DsaWidgets';
import { DoublyLinkedList } from '../utils/dsaCore';

const LL_CODE = `reverse() {
  let cur = this.head, temp = null;
  while (cur) {
    temp = cur.prev;
    cur.prev = cur.next;
    cur.next = temp;
    cur = cur.prev; // move to original next
  }
  [this.head, this.tail] = [this.tail, this.head];
}`;

export default function LinkedListPage({ state, onChangeJoint }) {
  const listRef = useRef(null);
  if (!listRef.current) {
    const ll = new DoublyLinkedList();
    ll.append({ label: 'Home', waist: 90, shoulder: 90, elbow: 90 });
    ll.append({ label: 'Pick', waist: 120, shoulder: 60, elbow: 130 });
    ll.append({ label: 'Lift', waist: 90, shoulder: 50, elbow: 110 });
    listRef.current = ll;
  }
  const [nodes, setNodes] = useState(listRef.current.toArray());
  const [activeIdx, setActiveIdx] = useState(-1);
  const [label, setLabel] = useState('Waypoint');

  const sync = () => setNodes(listRef.current.toArray());

  const handleAppend = () => {
    const j = state?.joints || { waist: 90, shoulder: 90, elbow: 90 };
    listRef.current.append({ label: label || 'WP', waist: j.waist, shoulder: j.shoulder, elbow: j.elbow });
    sync();
  };

  const handlePlay = async () => {
    const arr = listRef.current.toArray();
    for (let i = 0; i < arr.length; i++) {
      setActiveIdx(i);
      const wp = arr[i].value;
      onChangeJoint('waist', wp.waist, 'Replay');
      onChangeJoint('shoulder', wp.shoulder, 'Replay');
      onChangeJoint('elbow', wp.elbow, 'Replay');
      await new Promise((r) => setTimeout(r, 550));
    }
    setActiveIdx(-1);
  };

  return (
    <div className="space-y-3">
      <DsaHeader
        title="Doubly Linked List — Waypoint Sequencer"
        subtitle="Insert, delete, reverse, and traverse arm waypoints with prev/next pointers"
        badge="DEMO / SIMULATION"
      />
      <WhereUsedCard text="Models Motion Recorder waypoint chains where each node links forward (next) and backward (prev) for reverse replay." />

      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs font-mono-num text-slate-200 w-36"
            placeholder="Node label"
          />
          <button onClick={handleAppend} className="flex items-center gap-1 px-3 py-1.5 rounded bg-[#15221E] border border-[#34D399]/40 text-xs text-[#34D399]">
            <Plus className="w-3.5 h-3.5" /> Append Current Pose
          </button>
          <button onClick={() => { listRef.current.reverse(); sync(); }} className="flex items-center gap-1 px-3 py-1.5 rounded bg-[#151921] border border-[#1F242D] text-xs text-slate-200">
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#22D3EE]" /> Reverse List
          </button>
          <button onClick={handlePlay} className="flex items-center gap-1 px-3 py-1.5 rounded bg-[#15221E] border border-[#34D399]/40 text-xs text-[#34D399]">
            <Play className="w-3.5 h-3.5" /> Play Traversal
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2">
          {nodes.map((n, idx) => (
            <React.Fragment key={n.id}>
              <div className={`p-3 rounded-lg border font-mono-num text-xs min-w-[140px] ${
                idx === activeIdx ? 'bg-[#15221E] border-[#34D399]' : 'bg-[#090B0E] border-[#1F242D]'
              }`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[#22D3EE] font-semibold">{n.value.label}</span>
                  <button onClick={() => { listRef.current.deleteAt(idx); sync(); }} className="text-slate-500 hover:text-red-400">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <div className="text-[11px] text-slate-300">W:{n.value.waist}° S:{n.value.shoulder}° E:{n.value.elbow}°</div>
              </div>
              {idx < nodes.length - 1 && <span className="text-[#34D399] font-mono-num text-xs">⇄</span>}
            </React.Fragment>
          ))}
        </div>
      </div>

      <ComplexityPanel
        rows={[
          { op: 'Append / Prepend', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(n)' },
          { op: 'Delete at Index', best: 'O(1)', avg: 'O(n)', worst: 'O(n)', space: 'O(1)' },
          { op: 'Reverse', best: 'O(n)', avg: 'O(n)', worst: 'O(n)', space: 'O(1)' },
        ]}
      />
      <CodePanel code={LL_CODE} />
    </div>
  );
}
