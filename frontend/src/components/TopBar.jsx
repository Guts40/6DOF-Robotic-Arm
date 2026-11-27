import React from 'react';
import { Home, OctagonAlert, Radio } from 'lucide-react';

const PAGE_TITLES = {
  dashboard: 'DASHBOARD / TELEMETRY',
  manual: 'MANUAL CONTROL / SERVOS',
  pid: 'PID TUNING / CLOSED-LOOP',
  gesture: 'GESTURE / WEBCAM VISION',
  voice: 'VOICE / SPEECH API',
  motion: 'MOTION RECORDER / REPLAY',
  kinematics: 'KINEMATICS / JACOBIAN',
  connections: 'CONNECTIONS / HARDWARE',
  pwm_lab: 'LAB / PWM ELECTRONICS',
  rc_lab: 'LAB / RC FILTER',
  clipper_lab: 'LAB / CLIPPER & CLAMPER',
  timer_555: 'LAB / 555 TIMER',
  diff_amp: 'LAB / DIFF AMP & MIRROR',
  logic_lab: 'LAB / LOGIC GATES',
  switching_lab: 'LAB / SWITCHING & FAMILIES',
  measurements: 'LAB / MEASUREMENTS GALLERY',
  syllabus_map: 'LAB / ECE176 SYLLABUS MAP',
  dsa_arrays: 'DSA / ARRAYS & COMPLEXITY',
  dsa_linked: 'DSA / LINKED LISTS',
  dsa_stacks: 'DSA / STACKS (UNDO & REDO)',
  dsa_queues: 'DSA / QUEUES & HEAPS',
  dsa_hash: 'DSA / HASH TABLES',
  dsa_trees: 'DSA / TREES & KINEMATICS',
  dsa_graphs: 'DSA / GRAPHS & PATH PLAN',
  dsa_sort: 'DSA / SORTING & SEARCHING',
  dsa_dp: 'DSA / RECURSION & DP',
  dsa_syllabus: 'DSA / CSE256 SYLLABUS MAP',
};

export default function TopBar({ activePage, state, onHome, onEstop }) {
  const pose = state?.kinematics?.pose_mm || { x: 0, y: 0, z: 0 };

  return (
    <header className="h-14 shrink-0 bg-[#0D1015] border-b border-[#1F242D] px-4 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-[10px] font-mono-num uppercase tracking-widest text-slate-400">
          ROBO-ARM / {PAGE_TITLES[activePage] || 'TELEMETRY'}
        </div>
        <div className="text-sm font-semibold text-slate-100 truncate">
          Robotic Arm Digital Twin &amp; Control Suite
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <div className="hidden xl:flex items-center gap-3 px-3 py-1.5 rounded-md bg-[#11141A] border border-[#1F242D] font-mono-num text-xs">
          <span className="text-slate-400 text-[10px] tracking-wider">TCP POSE</span>
          <span className="text-slate-200">X: {pose.x.toFixed(1)} mm</span>
          <span className="text-slate-200">Y: {pose.y.toFixed(1)} mm</span>
          <span className="text-slate-200">Z: {pose.z.toFixed(1)} mm</span>
        </div>

        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#11141A] border border-[#1F242D] font-mono-num text-[11px] text-[#22D3EE]">
          <Radio className="w-3.5 h-3.5" />
          <span>{state?.control_mode || 'Manual'}</span>
        </div>

        <button
          onClick={onHome}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#151921] hover:bg-[#1E2430] border border-[#1F242D] text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
        >
          <Home className="w-3.5 h-3.5 text-[#34D399]" />
          <span>Home All</span>
        </button>

        <button
          onClick={onEstop}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-bold tracking-wide text-white shadow-[0_0_12px_rgba(220,38,38,0.4)] transition-colors whitespace-nowrap"
        >
          <OctagonAlert className="w-3.5 h-3.5 text-white" />
          <span>E-STOP</span>
        </button>
      </div>
    </header>
  );
}
