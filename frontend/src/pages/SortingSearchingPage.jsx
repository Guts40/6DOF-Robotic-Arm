import React, { useEffect, useState } from 'react';
import { Play, Shuffle } from 'lucide-react';
import { DsaHeader, WhereUsedCard, ComplexityPanel, CodePanel } from '../components/DsaWidgets';
import { runSortWithSteps, linearSearch, binarySearch } from '../utils/dsaCore';
import { apiGet } from '../api';

const SORT_CODE = `function binarySearch(sortedArr, target) {
  let lo = 0, hi = sortedArr.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (sortedArr[mid] === target) return mid;
    if (sortedArr[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`;

export default function SortingSearchingPage() {
  const [algo, setAlgo] = useState('quick');
  const [speedMs, setSpeedMs] = useState(40);
  const [arr, setArr] = useState([42, 18, 75, 29, 90, 12, 64, 51, 33, 84, 21, 58]);
  const [active, setActive] = useState([]);
  const [stats, setStats] = useState({ comparisons: 0, swaps: 0 });

  // Real Motion Library Sorting & Binary Search
  const [sequences, setSequences] = useState([]);
  const [sortBy, setSortBy] = useState('name');
  const [searchName, setSearchName] = useState('');
  const [searchRes, setSearchRes] = useState('');

  useEffect(() => {
    apiGet('/api/motion/list').then((r) => setSequences(r.sequences || [])).catch(console.error);
  }, []);

  const shuffle = () => {
    setArr(Array.from({ length: 12 }, () => Math.floor(10 + Math.random() * 85)));
    setActive([]);
    setStats({ comparisons: 0, swaps: 0 });
  };

  const runAnim = async () => {
    const res = runSortWithSteps(arr, algo);
    for (const st of res.steps) {
      setArr(st.array);
      setActive(st.active);
      setStats({ comparisons: st.comparisons, swaps: st.swaps });
      await new Promise((r) => setTimeout(r, speedMs));
    }
    setActive([]);
  };

  const sortedSeqs = [...sequences].sort((a, b) => {
    if (sortBy === 'dur') return (a.dur || 0) - (b.dur || 0);
    return String(a.name).localeCompare(String(b.name));
  });

  const handleSearchSeq = () => {
    const names = sortedSeqs.map((s) => s.name);
    const lin = linearSearch(names, searchName);
    const bin = sortBy === 'name' ? binarySearch(names, searchName) : { index: -1, checks: 0 };
    setSearchRes(`Linear: idx ${lin.index} (${lin.checks} checks) | Binary: idx ${bin.index} (${bin.checks} checks)`);
  };

  return (
    <div className="space-y-3">
      <DsaHeader
        title="Sorting & Searching — Visualiser + Motion Library"
        subtitle="Bubble, Selection, Insertion, Merge, Quick, Heap sort + real Motion Library search"
        badge="LIVE IN ROBOT CODE"
      />
      <WhereUsedCard text="Sorts your saved Motion Recorder sequences (sequences/*.json) by name or duration and compares Linear vs Binary Search." />

      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {['bubble', 'selection', 'insertion', 'merge', 'quick', 'heap'].map((a) => (
            <button key={a} onClick={() => setAlgo(a)} className={`px-2.5 py-1 rounded text-xs font-mono-num uppercase border ${algo === a ? 'bg-[#15221E] border-[#34D399] text-[#34D399]' : 'bg-[#090B0E] border-[#1F242D] text-slate-400'}`}>
              {a}
            </button>
          ))}
          <button onClick={runAnim} className="flex items-center gap-1 px-3 py-1 rounded bg-[#15221E] border border-[#34D399]/40 text-xs text-[#34D399]"><Play className="w-3.5 h-3.5" /> Sort</button>
          <button onClick={shuffle} className="flex items-center gap-1 px-3 py-1 rounded bg-[#151921] border border-[#1F242D] text-xs text-slate-300"><Shuffle className="w-3.5 h-3.5" /> Shuffle</button>
          <div className="ml-auto flex items-center gap-2 text-xs font-mono-num text-slate-400">
            <span>Speed</span>
            <input type="range" min="10" max="150" value={speedMs} onChange={(e) => setSpeedMs(Number(e.target.value))} className="robo-slider w-24" />
            <span>Cmp: {stats.comparisons} | Swp: {stats.swaps}</span>
          </div>
        </div>

        <div className="h-36 bg-[#090B0E] border border-[#1F242D] rounded p-3 flex items-end gap-1.5">
          {arr.map((v, i) => (
            <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
              <div
                className="w-full rounded-t transition-all"
                style={{ height: `${v}%`, background: active.includes(i) ? '#F59E0B' : '#34D399' }}
              />
              <span className="text-[10px] font-mono-num text-slate-400 mt-1">{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Real Motion Library Sort & Search */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">Saved Motion Library ({sortedSeqs.length})</span>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="bg-[#090B0E] border border-[#1F242D] rounded px-2 py-1 text-xs font-mono-num text-slate-200">
            <option value="name">Sort by Name</option>
            <option value="dur">Sort by Duration</option>
          </select>
          <input value={searchName} onChange={(e) => setSearchName(e.target.value)} placeholder="Search sequence name" className="bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1 text-xs font-mono-num text-slate-200" />
          <button onClick={handleSearchSeq} className="px-3 py-1 rounded bg-[#15221E] border border-[#22D3EE]/40 text-xs text-[#22D3EE]">Compare Search</button>
        </div>
        {searchRes && <div className="text-xs font-mono-num text-[#34D399]">{searchRes}</div>}
        <div className="text-xs font-mono-num text-slate-400">
          {sortedSeqs.length === 0 ? 'No saved sequences yet (save one in Motion Recorder).' :
            sortedSeqs.map((s) => `${s.name} (${(s.dur || 0).toFixed(1)}s)`).join('  ·  ')}
        </div>
      </div>

      <ComplexityPanel
        rows={[
          { op: 'Quick / Merge / Heap Sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)/O(n log n)', space: 'O(log n)–O(n)' },
          { op: 'Binary Search vs Linear Search', best: 'O(1)', avg: 'O(log n) vs O(n)', worst: 'O(log n) vs O(n)', space: 'O(1)' },
        ]}
      />
      <CodePanel code={SORT_CODE} />
    </div>
  );
}
