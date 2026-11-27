import React, { useEffect, useState } from 'react';
import { Upload, Trash2 } from 'lucide-react';
import { LabHeader, EquationsPanel } from '../components/LabWidgets';
import { apiGet, apiPost } from '../api';

export default function MeasurementsGalleryPage() {
  const [items, setItems] = useState([]);
  const [caption, setCaption] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [unit, setUnit] = useState('Unit I–II (RC / Time Constants)');
  const [badge, setBadge] = useState('MEASURED ON HARDWARE');
  const [imageData, setImageData] = useState('');

  useEffect(() => {
    apiGet('/api/measurements').then((r) => setItems(r.items || [])).catch(console.error);
  }, []);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImageData(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!imageData || !caption.trim()) return;
    const res = await apiPost('/api/measurements', {
      caption: caption.trim(),
      date,
      unit,
      badge,
      image_data: imageData,
    });
    setItems(res.items || []);
    setCaption('');
    setImageData('');
  };

  const handleDelete = async (id) => {
    const res = await fetch(`/api/measurements/${id}`, { method: 'DELETE' }).then((r) => r.json());
    setItems(res.items || []);
  };

  const pageBadge = items.some((x) => x.badge === 'MEASURED ON HARDWARE')
    ? 'MEASURED ON HARDWARE'
    : 'SIMULATION';

  return (
    <div className="space-y-3">
      <LabHeader
        title="Measurements Gallery"
        subtitle="Upload oscilloscope and logic-analyzer captures from your ESP32 + PCA9685 hardware"
        badge={pageBadge}
      />

      <form onSubmit={handleUpload} className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-[10px] font-mono-num text-slate-400 mb-1">CAPTION</label>
          <input
            type="text"
            required
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="e.g. J1 Waist 1500 us scope"
            className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs text-slate-200"
          />
        </div>
        <div>
          <label className="block text-[10px] font-mono-num text-slate-400 mb-1">DATE</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs font-mono-num text-slate-200"
          />
        </div>
        <div>
          <label className="block text-[10px] font-mono-num text-slate-400 mb-1">SYLLABUS UNIT</label>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option>Unit I–II (RC / Time Constants)</option>
            <option>Unit III (Clipper / Clamper)</option>
            <option>Unit IV (555 Timer / PWM)</option>
            <option>Unit V–VI (Logic / Switching)</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-mono-num text-slate-400 mb-1">SCREENSHOT</label>
          <input type="file" accept="image/*" onChange={handleFile} className="w-full text-xs text-slate-400" />
        </div>
        <button
          type="submit"
          disabled={!imageData || !caption.trim()}
          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-[#15221E] border border-[#34D399]/40 text-xs font-semibold text-[#34D399] disabled:opacity-40"
        >
          <Upload className="w-3.5 h-3.5" /> Save Capture
        </button>
      </form>

      {items.length === 0 ? (
        <div className="bg-[#11141A] border border-dashed border-[#1F242D] rounded-lg p-10 text-center">
          <div className="text-sm font-semibold text-slate-300">Upload your first measurement</div>
          <div className="text-xs font-mono-num text-slate-500 mt-1">
            Add oscilloscope or logic-analyzer screenshots above to tag them as MEASURED ON HARDWARE.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item) => (
            <div key={item.id} className="bg-[#11141A] border border-[#1F242D] rounded-lg overflow-hidden">
              <img src={item.image_data} alt={item.caption} className="w-full h-44 object-cover bg-[#090B0E]" />
              <div className="p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200 truncate">{item.caption}</span>
                  <button onClick={() => handleDelete(item.id)} className="text-slate-500 hover:text-red-400">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono-num">
                  <span className="text-slate-400">{item.unit} · {item.date}</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-[#34D399] border border-[#34D399]/30">
                    {item.badge}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <EquationsPanel
        equations={[
          'Storage: measurements.json via /api/measurements (GET, POST, DELETE)',
          'Verification: Compare measured pulse width (µs) against PCA9685 count × 4.8828 µs',
        ]}
      />
    </div>
  );
}
