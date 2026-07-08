import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Loader, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import { programsApi } from '../../lib/api';
import { Modal, ConfirmDialog, Spinner, FormGroup, EmptyState } from '../../components/ui';

const emptyForm = { name: '', description: '', event_date: '', location: '', active: true };

export default function ProgramsPage() {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [deleteId, setDeleteId] = useState(null);

  const load = () => {
    programsApi.list(true)
      .then(r => setPrograms(r.data.programs))
      .catch(() => toast.error('Failed to load programs'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditId(null); setForm(emptyForm); setErrors({}); setModalOpen(true); };
  const openEdit = (p) => {
    setEditId(p.id);
    setForm({ name: p.name, description: p.description || '', event_date: p.event_date || '', location: p.location || '', active: !!p.active });
    setErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Program name is required';
    return e;
  };

  const handleSave = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);
    try {
      if (editId) {
        await programsApi.update(editId, form);
        toast.success('Program updated');
      } else {
        await programsApi.create(form);
        toast.success('Program created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Save failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try {
      await programsApi.delete(deleteId);
      toast.success('Program deleted');
      setDeleteId(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
      setDeleteId(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <h1 className="page-header">Programs</h1>
        <button className="btn btn-primary" onClick={openAdd}>
          <Plus size={16} /> Add Program
        </button>
      </div>
      <p className="page-sub">{programs.length} programs configured</p>

      {loading ? (
        <div className="flex justify-center p-12"><Spinner size={32} /></div>
      ) : programs.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="No programs yet"
          description="Add your first program to get started"
          action={<button className="btn btn-primary mt-2" onClick={openAdd}><Plus size={15}/> Add Program</button>}
        />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {programs.map(p => (
            <div key={p.id} className="card p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-slate-200 leading-snug">{p.name}</div>
                  {p.description && (
                    <div className="text-xs text-slate-500 mt-1 line-clamp-2">{p.description}</div>
                  )}
                </div>
                <span className={`badge flex-shrink-0 ${p.active ? 'badge-green' : 'badge-red'}`}>
                  {p.active ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="space-y-1 text-xs text-slate-500">
                {p.event_date && <div>📅 {p.event_date}</div>}
                {p.location && <div>📍 {p.location}</div>}
                <div className="flex items-center gap-2 pt-1">
                  <span className="badge badge-blue">{p.attendance_count} attendees</span>
                </div>
              </div>

              <div className="flex gap-2 pt-1 border-t border-slate-700">
                <button className="btn btn-outline btn-sm flex-1 justify-center" onClick={() => openEdit(p)}>
                  <Pencil size={13} /> Edit
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(p.id)}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editId ? 'Edit Program' : 'Add Program'}>
        <div className="space-y-4">
          <FormGroup label="Program Name" error={errors.name} required>
            <input className="form-input" placeholder="e.g. Entrepreneurship Bootcamp"
              value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
          </FormGroup>
          <FormGroup label="Description">
            <textarea className="form-input resize-none" rows={3} placeholder="Brief description..."
              value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
          </FormGroup>
          <div className="grid grid-cols-2 gap-3">
            <FormGroup label="Event Date">
              <input type="date" className="form-input"
                value={form.event_date} onChange={e => setForm(p => ({ ...p, event_date: e.target.value }))} />
            </FormGroup>
            <FormGroup label="Location">
              <input className="form-input" placeholder="e.g. Main Hall"
                value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} />
            </FormGroup>
          </div>
          <FormGroup label="Status">
            <select className="form-input" value={form.active ? '1' : '0'}
              onChange={e => setForm(p => ({ ...p, active: e.target.value === '1' }))}>
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </FormGroup>
          <div className="flex gap-3 justify-end pt-2">
            <button className="btn btn-outline" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <><Loader size={14} className="animate-spin" /> Saving...</> : editId ? 'Save Changes' : 'Create Program'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete */}
      <ConfirmDialog
        open={!!deleteId}
        title="Delete Program"
        message="This will permanently delete the program. Programs with attendance records cannot be deleted — deactivate them instead."
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
