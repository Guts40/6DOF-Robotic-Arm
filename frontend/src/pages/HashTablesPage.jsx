import React, { useRef, useState } from 'react';
import { DsaHeader, WhereUsedCard, ComplexityPanel, CodePanel } from '../components/DsaWidgets';
import { HashTableChaining } from '../utils/dsaCore';

const HASH_CODE = `hash(key) {
  let sum = 0;
  for (let i = 0; i < key.length; i++)
    sum = (sum * 31 + key.charCodeAt(i)) % this.bucketCount;
  return sum;
}`;

const INITIAL_MAP = [
  ['FIST', 'gripper +5°'],
  ['OPEN', 'gripper -5°'],
  ['INDEX_UP', 'shoulder +2°'],
  ['PEACE', 'elbow +2°'],
  ['THUMBS_UP', 'HOME'],
  ['go home', 'HOME'],
  ['close gripper', 'G090'],
  ['stop', 'STOP'],
];

export default function HashTablesPage() {
  const htRef = useRef(null);
  if (!htRef.current) {
    const ht = new HashTableChaining(8);
    INITIAL_MAP.forEach(([k, v]) => ht.set(k, v));
    htRef.current = ht;
  }
  const [buckets, setBuckets] = useState([...htRef.current.buckets]);
  const [keyInput, setKeyInput] = useState('INDEX_DOWN');
  const [valInput, setValInput] = useState('shoulder -2°');
  const [activeBucket, setActiveBucket] = useState(-1);
  const [msg, setMsg] = useState('');

  const refresh = () => setBuckets(htRef.current.buckets.map((b) => [...b]));

  const handleSet = () => {
    const r = htRef.current.set(keyInput, valInput);
    setActiveBucket(r.bucket);
    setMsg(`Inserted "${keyInput}" → bucket ${r.bucket}${r.collision ? ' (chaining collision!)' : ''}`);
    refresh();
  };

  const handleGet = () => {
    const r = htRef.current.get(keyInput);
    setActiveBucket(r.bucket);
    setMsg(r.value ? `Lookup "${keyInput}" in bucket ${r.bucket} → ${r.value}` : `Not found in bucket ${r.bucket}`);
  };

  const handleDel = () => {
    const ok = htRef.current.delete(keyInput);
    setActiveBucket(htRef.current.hash(keyInput));
    setMsg(ok ? `Deleted "${keyInput}"` : `"${keyInput}" not found`);
    refresh();
  };

  return (
    <div className="space-y-3">
      <DsaHeader
        title="Hash Tables & Chaining — Gesture & Voice Maps"
        subtitle="O(1) average lookup for Gesture -> Action and Voice -> Command dictionaries"
        badge="LIVE IN ROBOT CODE"
      />
      <WhereUsedCard text="gesture_server.py (GESTURE_MAP) and VoicePage.jsx (VOICE_COMMANDS) use hash maps to resolve gestures/phrases to servo actions in O(1)." />

      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          <input value={keyInput} onChange={(e) => setKeyInput(e.target.value)} className="bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs font-mono-num text-slate-200" placeholder="Key" />
          <input value={valInput} onChange={(e) => setValInput(e.target.value)} className="bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs font-mono-num text-slate-200" placeholder="Action" />
          <button onClick={handleSet} className="px-3 py-1.5 rounded bg-[#15221E] border border-[#34D399]/40 text-xs text-[#34D399]">Insert</button>
          <button onClick={handleGet} className="px-3 py-1.5 rounded bg-[#151921] border border-[#22D3EE]/40 text-xs text-[#22D3EE]">Lookup</button>
          <button onClick={handleDel} className="px-3 py-1.5 rounded bg-[#1F1518] border border-red-500/40 text-xs text-red-400">Delete</button>
        </div>

        {msg && <div className="text-xs font-mono-num text-[#34D399]">{msg}</div>}

        <div className="space-y-1.5 font-mono-num text-xs">
          {buckets.map((chain, idx) => (
            <div key={idx} className={`flex items-center gap-2 p-2 rounded border ${idx === activeBucket ? 'bg-[#15221E]/60 border-[#34D399]' : 'bg-[#090B0E] border-[#1F242D]'}`}>
              <span className="w-16 text-slate-400">Bucket {idx}</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {chain.length === 0 ? <span className="text-slate-600">∅</span> :
                  chain.map((e, i) => (
                    <React.Fragment key={e.key}>
                      <span className="px-2 py-0.5 rounded bg-[#11141A] border border-[#1F242D] text-[#22D3EE]">
                        {e.key} → <span className="text-[#34D399]">{e.value}</span>
                      </span>
                      {i < chain.length - 1 && <span className="text-slate-500">→</span>}
                    </React.Fragment>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <ComplexityPanel
        rows={[
          { op: 'Insert / Lookup / Delete', best: 'O(1)', avg: 'O(1)', worst: 'O(n)', space: 'O(n)' },
        ]}
      />
      <CodePanel code={HASH_CODE} />
    </div>
  );
}
