import { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Download, RefreshCw } from 'lucide-react';

export default function QRPanel({ programs }) {
  const [selectedProgram, setSelectedProgram] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const canvasRef = useRef(null);

  const generateQR = async (programId) => {
    if (!programId) { setQrDataUrl(''); return; }
    const url = `${window.location.origin}/register/${programId}`;
    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 300,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
        errorCorrectionLevel: 'H',
      });
      setQrDataUrl(dataUrl);
    } catch (err) {
      console.error('QR generation failed:', err);
    }
  };

  useEffect(() => {
    generateQR(selectedProgram);
  }, [selectedProgram]);

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const prog = programs.find(p => String(p.id) === String(selectedProgram));
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `EDC-QR-${prog?.name?.replace(/\s+/g, '-') || selectedProgram}.png`;
    a.click();
  };

  const program = programs.find(p => String(p.id) === String(selectedProgram));

  return (
    <div className="max-w-lg mx-auto">
      <div className="card p-6">
        <h2 className="text-lg font-bold text-slate-200 mb-1">QR Code Generator</h2>
        <p className="text-sm text-slate-500 mb-5">
          Generate a QR code for a program. Attendees scan it to open a self-registration form on their phone.
        </p>

        <label className="form-label">Select Program</label>
        <select
          className="form-input mb-5"
          value={selectedProgram}
          onChange={e => setSelectedProgram(e.target.value)}
        >
          <option value="">Choose a program...</option>
          {programs.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>

        {qrDataUrl ? (
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-white rounded-xl">
              <img src={qrDataUrl} alt="QR Code" className="w-60 h-60" />
            </div>

            {program && (
              <div className="text-center">
                <div className="badge badge-blue mb-1">{program.name}</div>
                <div className="text-xs text-slate-500 mt-1">
                  {window.location.origin}/register/{selectedProgram}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button className="btn btn-primary" onClick={handleDownload}>
                <Download size={16} /> Download PNG
              </button>
              <button className="btn btn-outline" onClick={() => generateQR(selectedProgram)}>
                <RefreshCw size={14} /> Refresh
              </button>
            </div>

            <div className="w-full p-3 rounded-lg border border-amber-800/50 bg-amber-900/20 text-xs text-amber-300">
              💡 Print and display this QR code at your event entrance. Attendees scan it with their phone camera to register.
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center py-12 text-slate-600">
            <div className="w-32 h-32 border-2 border-dashed border-slate-700 rounded-xl flex items-center justify-center mb-3">
              <span className="text-4xl">▢</span>
            </div>
            <p className="text-sm">Select a program to generate QR</p>
          </div>
        )}
      </div>
    </div>
  );
}
