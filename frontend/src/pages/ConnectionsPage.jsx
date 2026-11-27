import React, { useEffect, useState } from 'react';
import { Plug, RefreshCw, RotateCcw, Unplug, Camera } from 'lucide-react';
import { apiGet, apiPost } from '../api';

export default function ConnectionsPage({ state }) {
  const [ports, setPorts] = useState([]);
  const [selectedPort, setSelectedPort] = useState('COM6');
  const [baud, setBaud] = useState(115200);
  const [camIndex, setCamIndex] = useState(state?.webcam_index ?? 0);
  const [statusMsg, setStatusMsg] = useState('');
  const [camMsg, setCamMsg] = useState('');

  const refreshPorts = () => {
    apiGet('/api/connections/ports')
      .then((res) => {
        const list = res.ports || [];
        setPorts(list);
        const preferred = list.find((p) => /CH9102|CP210|COM6/i.test(`${p.device} ${p.description}`));
        if (preferred) setSelectedPort(preferred.device);
        else if (list[0]) setSelectedPort(list[0].device);
      })
      .catch(console.error);
  };

  useEffect(() => {
    refreshPorts();
  }, []);

  const handleConnect = async () => {
    try {
      const res = await apiPost('/api/connections/esp32/connect', { port: selectedPort, baud });
      setStatusMsg(`Connected to ${res.esp32_port} @ ${res.baud_rate} (${res.last_serial_resp})`);
    } catch (e) {
      setStatusMsg(`Error: ${e.message}`);
    }
  };

  const handleTestCam = async () => {
    try {
      await apiPost('/api/connections/webcam/test', { index: camIndex });
      setCamMsg(`Laptop webcam (index ${camIndex}) ready`);
    } catch (e) {
      setCamMsg(`Error: ${e.message}`);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
      {/* ESP32 + PCA9685 */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            ESP32 + PCA9685 (Serial)
          </div>
          <button onClick={refreshPorts} className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" /> Scan
          </button>
        </div>

        <div>
          <label className="block text-[11px] font-mono-num text-slate-400 mb-1">SERIAL PORT</label>
          <select
            value={selectedPort}
            onChange={(e) => setSelectedPort(e.target.value)}
            className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-3 py-2 text-xs font-mono-num text-slate-200"
          >
            {ports.length === 0 ? (
              <option value="COM6">COM6 (No USB serial detected)</option>
            ) : (
              ports.map((p) => (
                <option key={p.device} value={p.device}>
                  {p.device} ({p.description})
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-mono-num text-slate-400 mb-1">BAUD RATE</label>
          <select
            value={baud}
            onChange={(e) => setBaud(Number(e.target.value))}
            className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-3 py-2 text-xs font-mono-num text-slate-200"
          >
            <option value={115200}>115200</option>
            <option value={9600}>9600</option>
          </select>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={handleConnect}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-[#15221E] border border-[#34D399]/40 text-xs text-[#34D399] font-medium"
          >
            <Plug className="w-3.5 h-3.5" /> Connect
          </button>
          <button
            onClick={() => apiPost('/api/connections/esp32/reset')}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-[#151921] border border-[#1F242D] text-xs text-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Home
          </button>
          <button
            onClick={() => apiPost('/api/connections/esp32/disconnect')}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-[#1F1518] border border-red-500/30 text-xs text-red-400"
          >
            <Unplug className="w-3.5 h-3.5" /> Disconnect
          </button>
        </div>

        {statusMsg && <div className="text-xs font-mono-num text-[#34D399]">{statusMsg}</div>}
      </div>

      {/* Laptop Webcam */}
      <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
          Laptop Webcam (Gesture Control)
        </div>

        <div>
          <label className="block text-[11px] font-mono-num text-slate-400 mb-1">CAMERA INDEX</label>
          <input
            type="number"
            min="0"
            max="5"
            value={camIndex}
            onChange={(e) => setCamIndex(Number(e.target.value))}
            className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-3 py-2 text-xs font-mono-num text-slate-200"
          />
        </div>

        <button
          onClick={handleTestCam}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-[#15221E] border border-[#34D399]/40 text-xs text-[#34D399] font-medium"
        >
          <Camera className="w-3.5 h-3.5" /> Test Laptop Webcam
        </button>

        {camMsg && <div className="text-xs font-mono-num text-[#34D399]">{camMsg}</div>}
      </div>
    </div>
  );
}
