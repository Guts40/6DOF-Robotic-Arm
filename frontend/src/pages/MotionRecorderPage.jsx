import React, { useEffect, useState } from 'react';
import { Circle, Pause, Square, Save, Play, Download, Trash2 } from 'lucide-react';
import { apiGet, apiPost } from '../api';
import ArmViewport3D from '../components/ArmViewport3D';
import JointControlPanel from '../components/JointControlPanel';

export default function MotionRecorderPage({ state, onChangeJoint, onHome }) {
  const [seqName, setSeqName] = useState('sequence_1');
  const [sequences, setSequences] = useState([]);
  const [playing, setPlaying] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const loadList = () => {
    apiGet('/api/motion/list').then((r) => setSequences(r.sequences || [])).catch(console.error);
  };

  useEffect(() => {
    loadList();
  }, []);

  const frames = state?.recorded_frames || [];
  const dur = frames.length ? frames[frames.length - 1].t : 0;

  const handleSave = async () => {
    setStatusMsg('');
    const res = await apiPost('/api/motion/save', { name: seqName || 'sequence' });
    setStatusMsg(`Saved ${res.saved} to sequences library`);
    loadList();
  };

  const handleDownload = (seqObj) => {
    const blob = new Blob([JSON.stringify(seqObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(seqObj.name || 'motion').replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePlay = async (seq) => {
    setPlaying(seq.filename);
    setStatusMsg(`Replaying "${seq.name}" (${seq.count} frames)...`);
    try {
      await apiPost(`/api/motion/play/${seq.filename}`);
      setStatusMsg(`Completed replay of "${seq.name}"`);
    } finally {
      setPlaying('');
    }
  };

  const handleDelete = async (filename) => {
    await fetch(`/api/motion/${filename}`, { method: 'DELETE' });
    loadList();
  };

  return (
    <div className="space-y-3">
      {/* Recording & Stop Menu */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Motion Recording &amp; Stop Menu
          </div>
          {state?.recording && (
            <span className="px-2.5 py-0.5 rounded bg-red-500/20 border border-red-500/40 text-[11px] font-mono-num text-red-400 animate-pulse">
              ● RECORDING LIVE (EVERY SLIDER MOVE AUTO-CAPTURED)
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!state?.recording ? (
            <button
              onClick={() => { setStatusMsg(''); apiPost('/api/motion/start'); }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-semibold text-white"
            >
              <Circle className="w-3.5 h-3.5 fill-white" /> Start Recording
            </button>
          ) : (
            <>
              <button
                onClick={() => apiPost('/api/motion/capture')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#15221E] border border-[#34D399]/40 text-xs font-medium text-[#34D399]"
              >
                <Pause className="w-3.5 h-3.5" /> Capture Keyframe
              </button>
              <button
                onClick={() => apiPost('/api/motion/stop')}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-semibold text-white"
              >
                <Square className="w-3.5 h-3.5 fill-white" /> Stop Recording
              </button>
            </>
          )}

          <div className="ml-auto px-3 py-1.5 rounded bg-[#090B0E] border border-[#1F242D] font-mono-num text-xs text-slate-300">
            FRAMES: <span className="text-[#34D399]">{frames.length}</span> &nbsp;|&nbsp; DUR:{' '}
            <span className="text-[#22D3EE]">{dur.toFixed(1)}s</span>
          </div>
        </div>

        {!state?.recording && frames.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#1F242D]">
            <input
              type="text"
              value={seqName}
              onChange={(e) => setSeqName(e.target.value)}
              className="flex-1 min-w-[180px] bg-[#090B0E] border border-[#1F242D] rounded px-3 py-1.5 text-xs font-mono-num text-slate-200"
              placeholder="Sequence name"
            />
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#15221E] border border-[#34D399]/40 text-xs font-semibold text-[#34D399]"
            >
              <Save className="w-3.5 h-3.5" /> Save to Library
            </button>
            <button
              onClick={() => handleDownload({ name: seqName, frames, count: frames.length, dur })}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#151921] border border-[#1F242D] text-xs text-slate-200"
            >
              <Download className="w-3.5 h-3.5 text-[#22D3EE]" /> Download JSON
            </button>
          </div>
        )}

        {statusMsg && <div className="text-xs font-mono-num text-[#34D399]">{statusMsg}</div>}
      </div>

      {/* Inline Arm Controls + Live 3D Replay Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-3 items-stretch">
        <ArmViewport3D
          joints={state?.joints}
          kinematics={state?.kinematics}
          latencyMs={state?.latency_ms}
        />
        <JointControlPanel
          joints={state?.joints}
          onChangeJoint={(k, v) => onChangeJoint(k, v, state?.recording ? 'Recording' : 'Manual')}
          onHome={onHome}
          lastCmd={state?.last_cmd}
          espConnected={state?.esp32_connected}
        />
      </div>

      {/* Saved Motion Library */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-2.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
          Saved Motion Library ({sequences.length})
        </div>
        {sequences.length === 0 ? (
          <div className="text-xs font-mono-num text-slate-500">
            No saved sequences yet. Click Start Recording, move the sliders above, Stop, and Save!
          </div>
        ) : (
          <div className="divide-y divide-[#1F242D]">
            {sequences.map((s) => (
              <div key={s.filename} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-medium text-slate-200">{s.name}</div>
                  <div className="text-[11px] font-mono-num text-slate-400">
                    {s.count} frames · {(s.dur || 0).toFixed(1)}s · {s.filename}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePlay(s)}
                    disabled={Boolean(playing)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#15221E] border border-[#34D399]/30 text-xs text-[#34D399] disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5" /> {playing === s.filename ? 'Playing...' : 'Play on Arm'}
                  </button>
                  <button
                    onClick={() => handleDownload(s)}
                    className="p-1.5 rounded bg-[#151921] border border-[#1F242D] text-slate-300 hover:text-[#22D3EE]"
                    title="Download JSON"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(s.filename)}
                    className="p-1.5 rounded bg-[#1F1518] border border-red-500/30 text-red-400"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
