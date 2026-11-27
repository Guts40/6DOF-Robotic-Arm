import React, { useEffect, useState } from 'react';
import { Circle, Pause, Square, Save, Play } from 'lucide-react';
import { apiGet, apiPost } from '../api';

export default function MotionRecorderPage({ state }) {
  const [seqName, setSeqName] = useState('sequence_1');
  const [sequences, setSequences] = useState([]);
  const [playing, setPlaying] = useState('');

  const loadList = () => {
    apiGet('/api/motion/list').then((r) => setSequences(r.sequences || [])).catch(console.error);
  };

  useEffect(() => {
    loadList();
  }, []);

  const frames = state?.recorded_frames || [];
  const dur = frames.length ? frames[frames.length - 1].t : 0;

  return (
    <div className="space-y-4">
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
          Recording Controls
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {!state?.recording ? (
            <button
              onClick={() => apiPost('/api/motion/start')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#1F1518] border border-red-500/40 text-xs font-medium text-red-400"
            >
              <Circle className="w-3.5 h-3.5 fill-red-500" /> Start Recording
            </button>
          ) : (
            <>
              <button
                onClick={() => apiPost('/api/motion/capture')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#15221E] border border-[#34D399]/40 text-xs font-medium text-[#34D399]"
              >
                <Pause className="w-3.5 h-3.5" /> Capture Frame
              </button>
              <button
                onClick={() => apiPost('/api/motion/stop')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#151921] border border-[#1F242D] text-xs font-medium text-slate-200"
              >
                <Square className="w-3.5 h-3.5" /> Stop
              </button>
            </>
          )}

          <div className="ml-auto px-3 py-1.5 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs text-slate-300">
            FRAMES: <span className="text-[#34D399]">{frames.length}</span> &nbsp;|&nbsp; DUR:{' '}
            <span className="text-[#22D3EE]">{dur.toFixed(1)}s</span>
          </div>
        </div>

        {frames.length > 0 && (
          <div className="flex gap-2 pt-2 border-t border-[#1F242D]">
            <input
              type="text"
              value={seqName}
              onChange={(e) => setSeqName(e.target.value)}
              className="flex-1 bg-[#090B0E] border border-[#1F242D] rounded px-3 py-1.5 text-xs font-mono-num text-slate-200"
              placeholder="Sequence name"
            />
            <button
              onClick={async () => {
                await apiPost('/api/motion/save', { name: seqName });
                loadList();
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#15221E] border border-[#34D399]/40 text-xs text-[#34D399]"
            >
              <Save className="w-3.5 h-3.5" /> Save Sequence
            </button>
          </div>
        )}
      </div>

      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
          Saved Motion Library
        </div>
        {sequences.length === 0 ? (
          <div className="text-xs font-mono-num text-slate-500">No saved sequences yet.</div>
        ) : (
          <div className="divide-y divide-[#1F242D]">
            {sequences.map((s) => (
              <div key={s.filename} className="py-2.5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-slate-200">{s.name}</div>
                  <div className="text-[11px] font-mono-num text-slate-400">
                    {s.count} frames · {(s.dur || 0).toFixed(1)}s
                  </div>
                </div>
                <button
                  onClick={async () => {
                    setPlaying(s.filename);
                    await apiPost(`/api/motion/play/${s.filename}`);
                    setPlaying('');
                  }}
                  disabled={playing === s.filename}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#15221E] border border-[#34D399]/30 text-xs text-[#34D399] disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" /> {playing === s.filename ? 'Playing...' : 'Play'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
