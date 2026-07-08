import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle, Loader } from 'lucide-react';
import { MiniCamera } from '../../components/face/CameraView';
import { useFaceRecognition } from '../../hooks/useFaceRecognition';
import { attendanceApi, programsApi } from '../../lib/api';
import { FormGroup, Alert, Spinner } from '../../components/ui';

export default function PublicRegisterPage() {
  const { programId } = useParams();
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [submittedName, setSubmittedName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ firstName: '', lastName: '', mobile: '' });
  const [errors, setErrors] = useState({});
  const videoElRef = useRef(null);

  const {
    modelsReady, cameraActive, cameraError, faceDetected,
    startCamera, getFaceDescriptor, captureFaceImage,
  } = useFaceRecognition();

  useEffect(() => {
    programsApi.get(programId)
      .then(r => { setProgram(r.data.program); setLoading(false); })
      .catch(() => { setError('Program not found or no longer active.'); setLoading(false); });
  }, [programId]);

  const handleVideoReady = useCallback(async (el) => {
    videoElRef.current = el;
    await startCamera(el);
  }, [startCamera]);

  const validate = () => {
    const e = {};
    if (!form.firstName.trim()) e.firstName = 'Required';
    if (!form.lastName.trim()) e.lastName = 'Required';
    if (!form.mobile.trim()) e.mobile = 'Required';
    if (!/^[\d\s+\-()]{7,15}$/.test(form.mobile.trim())) e.mobile = 'Enter a valid mobile number';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('program_id', programId);
      fd.append('first_name', form.firstName.trim());
      fd.append('last_name', form.lastName.trim());
      fd.append('mobile', form.mobile.trim());
      fd.append('submitted_via', 'qr');

      if (videoElRef.current && modelsReady) {
        const descriptor = await getFaceDescriptor(videoElRef.current);
        if (descriptor) {
          fd.append('face_descriptor', JSON.stringify(descriptor));
          const blob = await captureFaceImage(videoElRef.current);
          if (blob) fd.append('face_image', blob, 'face.jpg');
        }
      }

      await attendanceApi.submit(fd);
      setSubmittedName(form.firstName);
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#0f172a,#1e293b)' }}>
        <Spinner size={36} />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg,#0f172a,#1e293b)' }}>
        <div className="card max-w-sm w-full p-8 text-center">
          <div className="w-20 h-20 rounded-full bg-green-900/40 flex items-center justify-center mx-auto mb-5 border-2 border-green-500">
            <CheckCircle size={40} className="text-green-400" />
          </div>
          <h1 className="text-2xl font-bold text-green-300 mb-2">Attendance Marked!</h1>
          <p className="text-slate-400 mb-2">
            Thank you, <strong className="text-slate-200">{submittedName}</strong>!
          </p>
          <p className="text-sm text-slate-500">
            Your attendance for <strong className="text-sky-400">{program?.name}</strong> has been recorded.
          </p>
          <div className="mt-6 p-3 rounded-lg bg-sky-900/20 border border-sky-800/50 text-xs text-sky-300">
            📷 Your face has been saved for faster check-in at future events.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'linear-gradient(135deg,#0f172a 0%,#1e293b 100%)' }}
    >
      <div className="card max-w-md w-full">
        <div className="p-6 border-b border-slate-700 text-center">
          <div className="text-2xl font-bold text-sky-400 tracking-widest mb-1">✦ EDC</div>
          <div className="text-lg font-semibold text-slate-200">Program Attendance System</div>
          <div className="text-sm text-slate-500 mt-1">Fill in your details to register</div>
        </div>

        <div className="p-6">
          {error && (
            <Alert type="error" onClose={() => setError('')} className="mb-4">{error}</Alert>
          )}

          {program ? (
            <div className="mb-5 p-3 rounded-lg text-center bg-sky-900/30 border border-sky-800/50">
              <div className="text-xs text-slate-500 mb-1 uppercase tracking-wider">Program</div>
              <div className="text-sky-300 font-semibold">{program.name}</div>
              {program.event_date && (
                <div className="text-xs text-slate-500 mt-1">📅 {program.event_date}</div>
              )}
              {program.location && (
                <div className="text-xs text-slate-500">📍 {program.location}</div>
              )}
            </div>
          ) : (
            <Alert type="error">Program not found or inactive.</Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <MiniCamera
              onVideoReady={handleVideoReady}
              faceDetected={faceDetected}
              cameraError={cameraError}
              modelsReady={modelsReady}
            />

            <p className="text-xs text-slate-500 text-center -mt-2">
              📷 Optional: enable camera for future auto check-in
            </p>

            <div className="grid grid-cols-2 gap-3">
              <FormGroup label="First Name" error={errors.firstName} required>
                <input className="form-input" placeholder="First name"
                  value={form.firstName} onChange={e => setForm(p => ({ ...p, firstName: e.target.value }))} />
              </FormGroup>
              <FormGroup label="Last Name" error={errors.lastName} required>
                <input className="form-input" placeholder="Last name"
                  value={form.lastName} onChange={e => setForm(p => ({ ...p, lastName: e.target.value }))} />
              </FormGroup>
            </div>

            <FormGroup label="Mobile (WhatsApp)" error={errors.mobile} required>
              <input className="form-input" placeholder="+94 77 000 0000" type="tel"
                value={form.mobile} onChange={e => setForm(p => ({ ...p, mobile: e.target.value }))} />
            </FormGroup>

            <button type="submit" className="btn btn-primary w-full justify-center py-3 text-base"
              disabled={submitting || !program}
            >
              {submitting ? <><Loader size={16} className="animate-spin" /> Submitting...</> : '✓ Submit Attendance'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
