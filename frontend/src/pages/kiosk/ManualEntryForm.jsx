import { useState, useCallback, useRef } from 'react';
import { UserCheck, Loader } from 'lucide-react';
import toast from 'react-hot-toast';
import { MiniCamera } from '../../components/face/CameraView';
import { useFaceRecognition } from '../../hooks/useFaceRecognition';
import { attendanceApi } from '../../lib/api';
import { FormGroup, Alert } from '../../components/ui';

export default function ManualEntryForm({ programs, onSuccess, preselectedProgramId = null }) {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    mobile: '',
    programId: preselectedProgramId ? String(preselectedProgramId) : '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const videoElRef = useRef(null);

  const {
    modelsReady, cameraActive, cameraError, faceDetected,
    startCamera, getFaceDescriptor, captureFaceImage,
  } = useFaceRecognition();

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
    if (!form.programId) e.programId = 'Select a program';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('program_id', form.programId);
      fd.append('first_name', form.firstName.trim());
      fd.append('last_name', form.lastName.trim());
      fd.append('mobile', form.mobile.trim());
      fd.append('submitted_via', 'kiosk');

      // Try to capture face
      if (videoElRef.current && modelsReady) {
        const descriptor = await getFaceDescriptor(videoElRef.current);
        if (descriptor) {
          fd.append('face_descriptor', JSON.stringify(descriptor));
          const blob = await captureFaceImage(videoElRef.current);
          if (blob) fd.append('face_image', blob, 'face.jpg');
        }
      }

      const { data } = await attendanceApi.submit(fd);
      setForm({ firstName: '', lastName: '', mobile: '', programId: preselectedProgramId ? String(preselectedProgramId) : '' });
      setErrors({});
      onSuccess?.(data.record);
    } catch (err) {
      const msg = err.response?.data?.error || 'Submission failed. Please try again.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <MiniCamera
        onVideoReady={handleVideoReady}
        faceDetected={faceDetected}
        cameraError={cameraError}
        modelsReady={modelsReady}
      />

      {!cameraError && (
        <p className="text-xs text-slate-500 text-center">
          📷 Photo will be captured on submit for future recognition
        </p>
      )}

      <FormGroup label="Program" error={errors.programId} required>
        <select
          className="form-input"
          value={form.programId}
          disabled={!!preselectedProgramId}
          onChange={(e) => setForm(p => ({ ...p, programId: e.target.value }))}
        >
          <option value="">Select program...</option>
          {programs.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </FormGroup>

      <div className="grid grid-cols-2 gap-3">
        <FormGroup label="First Name" error={errors.firstName} required>
          <input
            className="form-input"
            placeholder="First name"
            value={form.firstName}
            onChange={e => setForm(p => ({ ...p, firstName: e.target.value }))}
          />
        </FormGroup>
        <FormGroup label="Last Name" error={errors.lastName} required>
          <input
            className="form-input"
            placeholder="Last name"
            value={form.lastName}
            onChange={e => setForm(p => ({ ...p, lastName: e.target.value }))}
          />
        </FormGroup>
      </div>

      <FormGroup label="Mobile (WhatsApp)" error={errors.mobile} required>
        <input
          className="form-input"
          placeholder="+94 77 000 0000"
          type="tel"
          value={form.mobile}
          onChange={e => setForm(p => ({ ...p, mobile: e.target.value }))}
        />
      </FormGroup>

      <button type="submit" className="btn btn-primary w-full justify-center py-3 text-base" disabled={submitting}>
        {submitting ? <><Loader size={16} className="animate-spin" /> Submitting...</> : <><UserCheck size={16} /> Mark Attendance</>}
      </button>
    </form>
  );
}
