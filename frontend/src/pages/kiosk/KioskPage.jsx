import { useEffect, useRef, useState, useCallback } from 'react';
import { CheckCircle, XCircle, UserPlus, Scan, Clock, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { CameraView } from '../../components/face/CameraView';
import { useFaceRecognition } from '../../hooks/useFaceRecognition';
import { attendanceApi, programsApi } from '../../lib/api';
import ManualEntryForm from './ManualEntryForm';
import QRPanel from './QRPanel';

export default function KioskPage() {
  const [programs, setPrograms] = useState([]);
  const [recentCheckins, setRecentCheckins] = useState([]);
  const [matchResult, setMatchResult] = useState(null);
  const [showManual, setShowManual] = useState(false);
  const [kioskTab, setKioskTab] = useState('camera'); // camera | qr
  const videoElRef = useRef(null);

  const {
    modelsReady, cameraActive, cameraError, faceDetected,
    startCamera, stopCamera, startContinuousScan, stopContinuousScan,
  } = useFaceRecognition();

  useEffect(() => {
    programsApi.list().then(r => setPrograms(r.data.programs)).catch(() => {});
  }, []);

  const handleVideoReady = useCallback(async (videoEl) => {
    videoElRef.current = videoEl;
    const ok = await startCamera(videoEl);
    if (ok && modelsReady) {
      startScan(videoEl);
    }
  }, [startCamera]);

  useEffect(() => {
    if (modelsReady && videoElRef.current && cameraActive) {
      startScan(videoElRef.current);
    }
  }, [modelsReady, cameraActive]);

  const startScan = (videoEl) => {
    startContinuousScan(
      videoEl,
      (result) => {
        if (!matchResult) setMatchResult(result);
      },
      (descriptor) => attendanceApi.faceMatch(descriptor),
      3500
    );
  };

  const handleConfirm = () => {
    toast.success(`✓ Welcome back, ${matchResult.record.first_name}! Attendance confirmed.`);
    setRecentCheckins(prev => [matchResult.record, ...prev].slice(0, 5));
    setMatchResult(null);
  };

  const handleReject = () => {
    setMatchResult(null);
    setShowManual(true);
  };

  const handleManualSuccess = (record) => {
    setShowManual(false);
    setRecentCheckins(prev => [record, ...prev].slice(0, 5));
    toast.success(`✓ ${record.first_name} ${record.last_name} checked in!`);
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#0a0f1e' }}>
      {/* Header */}
      <header className="border-b border-slate-800 px-6 py-4 flex items-center justify-between"
        style={{ background: '#0f172a' }}
      >
        <div>
          <div className="text-xl font-bold text-sky-400 tracking-wide">✦ EDC</div>
          <div className="text-xs text-slate-500">Program Attendance System</div>
        </div>
        <div className="flex gap-2">
          <button className={`btn text-xs ${kioskTab==='camera'?'btn-primary':'btn-outline'}`}
            onClick={() => setKioskTab('camera')}>
            <Scan size={14} /> Camera
          </button>
          <button className={`btn text-xs ${kioskTab==='qr'?'btn-primary':'btn-outline'}`}
            onClick={() => setKioskTab('qr')}>
            QR Code
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left panel */}
        <div className="w-96 flex flex-col border-r border-slate-800 overflow-y-auto"
          style={{ background: '#0f172a' }}
        >
          {matchResult ? (
            <FaceMatchCard
              result={matchResult}
              onConfirm={handleConfirm}
              onReject={handleReject}
            />
          ) : showManual ? (
            <div className="p-5">
              <button className="btn btn-outline btn-sm mb-4" onClick={() => setShowManual(false)}>
                ← Back to Camera
              </button>
              <ManualEntryForm programs={programs} onSuccess={handleManualSuccess} />
            </div>
          ) : (
            <div className="p-5">
              <div className="text-center mb-6">
                <div className="w-16 h-16 rounded-full mx-auto mb-3 flex items-center justify-center"
                  style={{ background: '#1e293b', border: '2px dashed #334155' }}
                >
                  <Scan size={28} className="text-sky-400" />
                </div>
                <h2 className="text-lg font-bold text-slate-200">Face Recognition Active</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Stand in front of the camera.<br />Returning attendees are auto-detected.
                </p>
              </div>

              <div className="space-y-3">
                <div className="p-3 rounded-lg border border-slate-700 bg-slate-900">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <div className={`w-2 h-2 rounded-full ${modelsReady ? 'bg-green-400 animate-pulse' : 'bg-amber-400'}`} />
                    {modelsReady ? 'AI models ready — scanning faces' : 'Loading face recognition AI...'}
                  </div>
                </div>

                <button className="btn btn-outline w-full justify-center" onClick={() => setShowManual(true)}>
                  <UserPlus size={16} /> Add Manually
                </button>
              </div>

              {recentCheckins.length > 0 && (
                <div className="mt-6">
                  <div className="flex items-center gap-2 text-xs text-slate-500 uppercase tracking-wider mb-3">
                    <Clock size={12} /> Recent
                  </div>
                  <div className="space-y-2">
                    {recentCheckins.map((r, i) => (
                      <div key={i} className="flex items-center gap-3 p-2 rounded-lg"
                        style={{ background: '#1e293b' }}
                      >
                        <div className="w-8 h-8 rounded-full bg-sky-900 flex items-center justify-center text-sky-300 text-xs font-bold">
                          {(r.first_name?.[0]||'?')}{(r.last_name?.[0]||'')}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-200">
                            {r.first_name} {r.last_name}
                          </div>
                          <div className="text-xs text-slate-500">{r.program_name}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right panel */}
        <div className="flex-1 p-6 overflow-y-auto">
          {kioskTab === 'camera' ? (
            <div>
              <CameraView
                onVideoReady={handleVideoReady}
                faceDetected={faceDetected}
                modelsReady={modelsReady}
                cameraError={cameraError}
                cameraActive={cameraActive}
                label="Scanning for registered attendees..."
                height={420}
              />
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="p-3 rounded-lg text-center" style={{ background: '#1e293b' }}>
                  <div className="text-lg font-bold text-sky-400">{recentCheckins.length}</div>
                  <div className="text-xs text-slate-500">This session</div>
                </div>
                <div className="p-3 rounded-lg text-center" style={{ background: '#1e293b' }}>
                  <div className="text-lg font-bold text-green-400">{modelsReady ? 'Active' : 'Loading'}</div>
                  <div className="text-xs text-slate-500">Face AI</div>
                </div>
                <div className="p-3 rounded-lg text-center" style={{ background: '#1e293b' }}>
                  <div className="text-lg font-bold text-slate-300">{programs.length}</div>
                  <div className="text-xs text-slate-500">Programs</div>
                </div>
              </div>
            </div>
          ) : (
            <QRPanel programs={programs} />
          )}
        </div>
      </div>
    </div>
  );
}

function FaceMatchCard({ result, onConfirm, onReject }) {
  return (
    <div className="p-5">
      <div className="rounded-xl border-2 border-green-500 p-6 text-center"
        style={{ background: 'rgba(34,197,94,0.05)' }}
      >
        <div className="w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl font-bold text-green-300"
          style={{ background: 'rgba(34,197,94,0.15)' }}
        >
          {result.record.first_name?.[0]}{result.record.last_name?.[0]}
        </div>

        <div className="text-xl font-bold text-green-300 mb-1">
          {result.record.first_name} {result.record.last_name}
        </div>

        <span className="badge badge-blue mb-3 inline-block">{result.record.program_name}</span>

        <div className="text-sm text-slate-400 mb-1">📱 {result.record.mobile}</div>
        <div className="text-xs text-green-500 mb-5">
          Match confidence: {result.confidence}%
        </div>

        <div className="space-y-3">
          <button className="btn btn-success w-full justify-center text-base py-3" onClick={onConfirm}>
            <CheckCircle size={18} /> Confirm — This is me
          </button>
          <button className="btn btn-outline w-full justify-center" onClick={onReject}>
            <XCircle size={16} /> Not me — Add manually
          </button>
        </div>
      </div>
    </div>
  );
}
