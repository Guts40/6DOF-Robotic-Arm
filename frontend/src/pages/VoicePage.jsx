import React, { useRef, useState } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { apiPost } from '../api';

const VOICE_COMMANDS = [
  { phrase: 'go home', cmd: 'HOME', desc: 'All joints → home' },
  { phrase: 'close gripper', cmd: 'G090', desc: 'Gripper → 90°' },
  { phrase: 'open gripper', cmd: 'G000', desc: 'Gripper → 0°' },
  { phrase: 'shoulder up', cmd: 'S+15', desc: 'Shoulder +15°' },
  { phrase: 'shoulder down', cmd: 'S-15', desc: 'Shoulder -15°' },
  { phrase: 'elbow up', cmd: 'E+15', desc: 'Elbow +15°' },
  { phrase: 'elbow down', cmd: 'E-15', desc: 'Elbow -15°' },
  { phrase: 'rotate left', cmd: 'W-15', desc: 'Waist -15°' },
  { phrase: 'rotate right', cmd: 'W+15', desc: 'Waist +15°' },
  { phrase: 'stop', cmd: 'STOP', desc: 'Emergency stop' },
];

export default function VoicePage() {
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('—');
  const [matched, setMatched] = useState('');
  const recRef = useRef(null);

  const sendVoiceCmd = async (cmd, label) => {
    setMatched(`${cmd} (${label})`);
    await apiPost('/api/voice', { cmd });
  };

  const toggleListening = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMatched('Web Speech API requires Chrome/Edge');
      return;
    }
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const r = new SpeechRec();
    r.continuous = true;
    r.interimResults = true;
    r.onstart = () => setListening(true);
    r.onend = () => setListening(false);
    r.onresult = (e) => {
      const txt = e.results[e.results.length - 1][0].transcript.toLowerCase().trim();
      setHeard(txt);
      if (e.results[e.results.length - 1].isFinal) {
        const hit = VOICE_COMMANDS.find((c) => txt.includes(c.phrase));
        if (hit) sendVoiceCmd(hit.cmd, hit.phrase);
      }
    };
    recRef.current = r;
    r.start();
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-8 text-center space-y-4">
        <button
          onClick={toggleListening}
          className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center border-2 transition-all ${
            listening
              ? 'bg-red-500/20 border-red-500 text-red-400 shadow-[0_0_25px_rgba(239,68,68,0.35)]'
              : 'bg-[#15221E] border-[#34D399] text-[#34D399] hover:bg-[#1C2E28]'
          }`}
        >
          {listening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
        </button>

        <div className="text-xs font-mono-num text-slate-400">
          {listening ? 'LISTENING (WEB SPEECH API)...' : 'CLICK MICROPHONE TO START VOICE CONTROL'}
        </div>
        <div className="text-lg font-mono-num text-[#22D3EE]">{heard}</div>
        {matched && <div className="text-xs font-mono-num text-[#34D399]">DISPATCHED: {matched}</div>}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {VOICE_COMMANDS.map((c) => (
          <button
            key={c.cmd}
            onClick={() => sendVoiceCmd(c.cmd, c.phrase)}
            className="bg-[#11141A] hover:bg-[#151921] border border-[#1F242D] rounded-lg p-3 text-left transition-colors"
          >
            <div className="flex items-center justify-between text-xs font-mono-num text-amber-400">
              <span>"{c.phrase}"</span>
              <Volume2 className="w-3.5 h-3.5 text-slate-500" />
            </div>
            <div className="text-[11px] text-slate-400 mt-1">{c.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
