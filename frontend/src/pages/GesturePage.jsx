import React, { useState } from 'react';
import {
  Hand,
  Play,
  Square,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Grab,
  RotateCw,
  Home,
} from 'lucide-react';
import { apiPost } from '../api';

export default function GesturePage({ state, gestureFrame }) {
  const [camIndex, setCamIndex] = useState(state?.webcam_index ?? 0);
  const [stepDeg, setStepDeg] = useState(2);
  const [gripStep, setGripStep] = useState(5);
  const [cooldown, setCooldown] = useState(0.6);
  const [err, setErr] = useState('');

  const running = state?.gesture_running;

  const gestureCards = [
    { icon: Grab, name: 'Fist', desc: 'Close gripper', cmd: `gripper +${gripStep}°` },
    { icon: Hand, name: 'Open Hand', desc: 'Open gripper', cmd: `gripper -${gripStep}°` },
    { icon: ArrowUp, name: 'Index Up', desc: 'Shoulder up', cmd: `shoulder +${stepDeg}°` },
    { icon: ArrowDown, name: 'Index Down', desc: 'Shoulder down', cmd: `shoulder -${stepDeg}°` },
    { icon: ArrowRight, name: 'Point Right', desc: 'Waist right', cmd: `waist +${stepDeg}°` },
    { icon: ArrowLeft, name: 'Point Left', desc: 'Waist left', cmd: `waist -${stepDeg}°` },
    { icon: ArrowUp, name: 'Peace Sign', desc: 'Extend elbow', cmd: `elbow +${stepDeg}°` },
    { icon: ArrowDown, name: 'Three Fingers', desc: 'Retract elbow', cmd: `elbow -${stepDeg}°` },
    { icon: RotateCw, name: 'Hang Loose', desc: 'Wrist roll right', cmd: `wrist_roll +${stepDeg}°` },
    { icon: Home, name: 'Thumbs Up', desc: 'Home position', cmd: 'all → home' },
  ];

  const handleStart = async () => {
    setErr('');
    try {
      await apiPost('/api/gesture/start', {
        index: camIndex,
        step_deg: stepDeg,
        grip_step: gripStep,
        cooldown,
      });
    } catch (e) {
      setErr(e.message);
    }
  };

  const handleStop = async () => {
    await apiPost('/api/gesture/stop');
  };

  return (
    <div className="space-y-3">
      {/* Config Row */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-[11px] font-mono-num text-slate-400 mb-1">WEBCAM INDEX</label>
          <input
            type="number"
            min="0"
            max="5"
            value={camIndex}
            onChange={(e) => setCamIndex(Number(e.target.value))}
            className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-3 py-1.5 text-xs font-mono-num text-slate-200"
          />
        </div>
        <div>
          <div className="flex justify-between text-[11px] font-mono-num text-slate-400 mb-1">
            <span>JOINT STEP</span>
            <span className="text-[#34D399]">{stepDeg}°</span>
          </div>
          <input type="range" min="1" max="10" value={stepDeg} onChange={(e) => setStepDeg(Number(e.target.value))} className="robo-slider w-full" />
        </div>
        <div>
          <div className="flex justify-between text-[11px] font-mono-num text-slate-400 mb-1">
            <span>GRIPPER STEP</span>
            <span className="text-[#22D3EE]">{gripStep}°</span>
          </div>
          <input type="range" min="2" max="15" value={gripStep} onChange={(e) => setGripStep(Number(e.target.value))} className="robo-slider w-full" />
        </div>
        <div>
          <div className="flex justify-between text-[11px] font-mono-num text-slate-400 mb-1">
            <span>COOLDOWN</span>
            <span className="text-slate-200">{cooldown.toFixed(1)}s</span>
          </div>
          <input type="range" min="0.2" max="2.0" step="0.1" value={cooldown} onChange={(e) => setCooldown(Number(e.target.value))} className="robo-slider w-full" />
        </div>
      </div>

      {/* Gesture Map */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {gestureCards.map(({ icon: Icon, name, desc, cmd }) => (
          <div key={name} className="bg-[#11141A] border border-[#1F242D] rounded-lg p-3 text-center">
            <Icon className="w-5 h-5 text-[#34D399] mx-auto mb-1.5" />
            <div className="text-xs font-medium text-slate-200">{name}</div>
            <div className="text-[11px] text-slate-400">{desc}</div>
            <div className="text-[10px] font-mono-num text-[#22D3EE] mt-1">{cmd}</div>
          </div>
        ))}
      </div>

      {/* Live Webcam Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-3">
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Live Laptop Webcam (MediaPipe HandLandmarker)
            </span>
            <div className="flex gap-2">
              <button
                onClick={handleStart}
                disabled={running}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#15221E] border border-[#34D399]/40 text-xs text-[#34D399] disabled:opacity-40"
              >
                <Play className="w-3.5 h-3.5" /> Start
              </button>
              <button
                onClick={handleStop}
                disabled={!running}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1F1518] border border-red-500/40 text-xs text-red-400 disabled:opacity-40"
              >
                <Square className="w-3.5 h-3.5" /> Stop
              </button>
            </div>
          </div>

          {err && <div className="text-xs text-red-400 font-mono-num">{err}</div>}

          <div className="aspect-video bg-[#090B0E] border border-[#1F242D] rounded flex items-center justify-center overflow-hidden">
            {gestureFrame ? (
              <img src={`data:image/jpeg;base64,${gestureFrame}`} alt="Webcam Feed" className="w-full h-full object-contain" />
            ) : (
              <div className="text-xs font-mono-num text-slate-500">
                {running ? 'Waiting for camera frames...' : 'Click Start to stream laptop webcam'}
              </div>
            )}
          </div>
        </div>

        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3 font-mono-num">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Live Gesture Telemetry
          </div>
          <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D]">
            <div className="text-[10px] text-slate-500">DETECTED GESTURE</div>
            <div className="text-base text-[#34D399] font-semibold mt-0.5">{state?.gesture_last_name || 'None'}</div>
          </div>
          <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D]">
            <div className="text-[10px] text-slate-500">LAST ACTION</div>
            <div className="text-xs text-slate-200 mt-0.5">{state?.gesture_last_action || 'Idle'}</div>
          </div>
          <div className="space-y-1 text-xs text-slate-300 pt-1">
            <div>Waist: <span className="text-[#34D399]">{state?.joints?.waist}°</span></div>
            <div>Shoulder: <span className="text-[#34D399]">{state?.joints?.shoulder}°</span></div>
            <div>Elbow: <span className="text-[#34D399]">{state?.joints?.elbow}°</span></div>
            <div>Wrist Pitch: <span className="text-[#34D399]">{state?.joints?.wrist_pitch}°</span></div>
            <div>Wrist Roll: <span className="text-[#34D399]">{state?.joints?.wrist_roll}°</span></div>
            <div>Gripper: <span className="text-[#34D399]">{state?.joints?.gripper}°</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
