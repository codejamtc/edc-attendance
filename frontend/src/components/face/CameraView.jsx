import { useEffect, useRef } from 'react';
import { Camera, CameraOff, Scan } from 'lucide-react';
import { Spinner } from '../ui';

export function CameraView({
  onVideoReady,
  faceDetected = false,
  modelsReady = false,
  cameraError = null,
  cameraActive = false,
  showScanLine = true,
  label = 'Face scan active',
  height = 300,
}) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && onVideoReady) {
      onVideoReady(videoRef.current);
    }
  }, [onVideoReady]);

  return (
    <div className="relative rounded-xl overflow-hidden bg-slate-900 border-2 border-slate-700"
      style={{ height }}
    >
      {cameraError ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-500">
          <CameraOff size={48} />
          <p className="text-sm text-center px-4">{cameraError}</p>
        </div>
      ) : (
        <>
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover"
            style={{ transform: 'scaleX(-1)' }}
          />

          {/* Scan line when face detected */}
          {showScanLine && cameraActive && modelsReady && (
            <div className="face-scan-line" />
          )}

          {/* Corner brackets */}
          <div className="absolute inset-0 pointer-events-none">
            <div className={`absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 rounded-tl ${faceDetected ? 'border-green-400' : 'border-sky-400'}`} />
            <div className={`absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 rounded-tr ${faceDetected ? 'border-green-400' : 'border-sky-400'}`} />
            <div className={`absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 rounded-bl ${faceDetected ? 'border-green-400' : 'border-sky-400'}`} />
            <div className={`absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 rounded-br ${faceDetected ? 'border-green-400' : 'border-sky-400'}`} />
          </div>

          {/* Status bar */}
          <div className="absolute bottom-0 left-0 right-0 px-3 py-2 flex items-center gap-2"
            style={{ background: 'linear-gradient(transparent, rgba(0,0,0,0.7))' }}
          >
            {!modelsReady ? (
              <><Spinner size={14} /><span className="text-xs text-slate-400">Loading AI models...</span></>
            ) : (
              <>
                <div className={`w-2 h-2 rounded-full ${faceDetected ? 'bg-green-400' : 'bg-sky-400'} animate-pulse`} />
                <span className="text-xs text-slate-300">
                  {faceDetected ? '✓ Face detected' : label}
                </span>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// Compact camera for registration forms
export function MiniCamera({ onVideoReady, faceDetected, cameraError, modelsReady }) {
  const videoRef = useRef(null);
  useEffect(() => {
    if (videoRef.current && onVideoReady) onVideoReady(videoRef.current);
  }, [onVideoReady]);

  return (
    <div className="relative rounded-lg overflow-hidden bg-slate-900 border border-slate-700 aspect-video">
      {cameraError ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-600">
          <Camera size={28} />
          <p className="text-xs text-center px-2">{cameraError}</p>
          <p className="text-xs text-slate-700">Attendance still works without photo</p>
        </div>
      ) : (
        <>
          <video
            ref={videoRef}
            autoPlay muted playsInline
            className="w-full h-full object-cover"
            style={{ transform: 'scaleX(-1)' }}
          />
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5">
            <div className={`w-1.5 h-1.5 rounded-full ${faceDetected ? 'bg-green-400' : 'bg-sky-400'} animate-pulse`} />
            <span className="text-xs text-slate-300 bg-black/50 px-1.5 py-0.5 rounded">
              {modelsReady ? (faceDetected ? 'Face ready' : 'Looking...') : 'Loading AI...'}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
