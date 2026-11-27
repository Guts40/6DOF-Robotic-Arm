import React from 'react';
import {
  LayoutGrid,
  Sliders,
  Activity,
  Hand,
  Mic,
  Disc,
  Share2,
  Plug,
  Cpu,
  Waves,
  Scissors,
  Timer,
  Binary,
  ToggleRight,
  Image,
  BookOpen,
  Database,
  Link2,
  Layers,
  ListOrdered,
  Hash,
  GitFork,
  Route,
  ArrowUpDown,
  Repeat,
  GraduationCap,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'manual', label: 'Manual Control', icon: Sliders },
  { id: 'pid', label: 'PID Tuning', icon: Activity },
  { id: 'gesture', label: 'Gesture', icon: Hand },
  { id: 'voice', label: 'Voice', icon: Mic },
  { id: 'motion', label: 'Motion Recorder', icon: Disc },
  { id: 'kinematics', label: 'Kinematics', icon: Share2 },
  { id: 'connections', label: 'Connections', icon: Plug },
];

const LAB_ITEMS = [
  { id: 'pwm_lab', label: 'PWM Electronics', icon: Cpu },
  { id: 'rc_lab', label: 'RC Filter Lab', icon: Waves },
  { id: 'clipper_lab', label: 'Clipper & Clamper', icon: Scissors },
  { id: 'timer_555', label: '555 Timer Lab', icon: Timer },
  { id: 'diff_amp', label: 'Diff Amp & Mirror', icon: Activity },
  { id: 'logic_lab', label: 'Logic Gates Lab', icon: Binary },
  { id: 'switching_lab', label: 'Switching & Families', icon: ToggleRight },
  { id: 'measurements', label: 'Measurements Gallery', icon: Image },
  { id: 'syllabus_map', label: 'Syllabus Map', icon: BookOpen },
];

const DSA_ITEMS = [
  { id: 'dsa_arrays', label: 'Arrays & Complexity', icon: Database },
  { id: 'dsa_linked', label: 'Linked Lists', icon: Link2 },
  { id: 'dsa_stacks', label: 'Stacks (Undo/Redo)', icon: Layers },
  { id: 'dsa_queues', label: 'Queues & Heaps', icon: ListOrdered },
  { id: 'dsa_hash', label: 'Hash Tables', icon: Hash },
  { id: 'dsa_trees', label: 'Trees & Kinematic Tree', icon: GitFork },
  { id: 'dsa_graphs', label: 'Graphs & Path Plan', icon: Route },
  { id: 'dsa_sort', label: 'Sorting & Searching', icon: ArrowUpDown },
  { id: 'dsa_dp', label: 'Recursion & DP', icon: Repeat },
  { id: 'dsa_syllabus', label: 'DSA Syllabus Map', icon: GraduationCap },
];

export default function Sidebar({ activePage, onSelect, state }) {
  const espOnline = state?.esp32_connected;
  const camOnline = state?.cam_connected;

  return (
    <aside className="w-60 shrink-0 bg-[#0D1015] border-r border-[#1F242D] flex flex-col justify-between select-none">
      <div>
        {/* Brand Header with inline SVG Robotic Arm mark */}
        <div className="px-4 py-4 border-b border-[#1F242D] flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#151921] border border-[#1F242D] flex items-center justify-center shrink-0">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#34D399" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 20h14" />
              <path d="M8 20v-3h8v3" />
              <path d="M12 17l-4-6 5-5 4 2" />
              <circle cx="8" cy="11" r="1.5" fill="#34D399" />
              <circle cx="13" cy="6" r="1.5" fill="#22D3EE" />
              <path d="M17 8l2-1.5M17 8l2 1.5" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold tracking-wider text-slate-100 whitespace-nowrap">
              ROBO-ARM OS
            </div>
            <div className="text-[11px] font-mono-num text-slate-400">
              v2.4 · 6-DOF
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-2.5 space-y-1 overflow-y-auto max-h-[calc(100vh-200px)]">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                onClick={() => onSelect(id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#15221E] text-[#34D399] border border-[#34D399]/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#151921] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}

          <div className="pt-3 pb-1 px-3 text-[10px] font-mono-num uppercase tracking-widest text-slate-500">
            Pulse &amp; Circuits Lab
          </div>
          {LAB_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                onClick={() => onSelect(id)}
                className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#15221E] text-[#34D399] border border-[#34D399]/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#151921] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}

          <div className="pt-3 pb-1 px-3 text-[10px] font-mono-num uppercase tracking-widest text-slate-500">
            DSA Lab (CSE256)
          </div>
          {DSA_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                onClick={() => onSelect(id)}
                className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#15221E] text-[#34D399] border border-[#34D399]/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#151921] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Hardware Status */}
      <div className="p-3 m-2.5 rounded-lg bg-[#11141A] border border-[#1F242D] space-y-2">
        <div className="flex items-center justify-between text-[11px] font-mono-num">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                espOnline ? 'bg-[#34D399] shadow-[0_0_8px_#34D399]' : 'bg-amber-400'
              }`}
            />
            <span className={espOnline ? 'text-[#34D399] font-semibold' : 'text-amber-400 font-semibold'}>
              {espOnline ? 'ESP32 LIVE' : 'SIMULATION'}
            </span>
          </div>
          <span className="text-slate-400">{state?.latency_ms ?? 0}ms</span>
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-400">
          <span>PORT: {state?.esp32_port || 'Simulation'}</span>
          <span>{state?.baud_rate || 115200} BAUD</span>
        </div>

        <div className="pt-1.5 border-t border-[#1F242D] flex items-center justify-between text-[10px] font-mono-num">
          <span className="text-slate-400">LAPTOP WEBCAM</span>
          <span className={camOnline ? 'text-[#34D399]' : 'text-slate-500'}>
            {camOnline ? `IDX ${state?.webcam_index ?? 0} READY` : 'STANDBY'}
          </span>
        </div>
      </div>
    </aside>
  );
}
