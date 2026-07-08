import { useEffect, useState, useCallback } from 'react';
import { Search, Trash2, Pencil, X, Loader, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { attendanceApi, programsApi } from '../../lib/api';
import { Modal, ConfirmDialog, Spinner, FormGroup, EmptyState } from '../../components/ui';
import { ClipboardList } from 'lucide-react';

export default function AttendancePage() {
  const [records, setRecords] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterProgram, setFilterProgram] = useState('');
  const [editRecord, setEditRecord] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({});

  const fetchRecords = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const { data } = await attendanceApi.list({
        page, limit: 20,
        search: search || undefined,
        program_id: filterProgram || undefined,
      });
      setRecords(data.records);
      setPagination(data.pagination);
    } catch { toast.error('Failed to load records'); }
    finally { setLoading(false); }
  }, [search, filterProgram]);

  useEffect(() => { fetchRecords(1); }, [fetchRecords]);

  useEffect(() => {
    programsApi.list(true).then(r => setPrograms(r.data.programs)).catch(() => {});
  }, []);

  const handleEdit = (record) => {
    setEditRecord(record);
    setEditForm({
      first_name: record.first_name,
      last_name: record.last_name,
      mobile: record.mobile,
      program_id: record.program_id,
    });
  };

  const handleSave = async () => {
    if (!editForm.first_name?.trim() || !editForm.last_name?.trim() || !editForm.mobile?.trim()) {
      toast.error('All fields are required'); return;
    }
    setSaving(true);
    try {
      await attendanceApi.update(editRecord.id, editForm);
      toast.success('Record updated');
      setEditRecord(null);
      fetchRecords(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Update failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try {
      await attendanceApi.delete(deleteId);
      toast.success('Record deleted');
      setDeleteId(null);
      fetchRecords(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  return (
    <div>
      <h1 className="page-header">Attendance Records</h1>
      <p className="page-sub">{pagination.total} total records</p>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            className="form-input pl-9"
            placeholder="Search name, mobile..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="form-input w-48" value={filterProgram} onChange={e => setFilterProgram(e.target.value)}>
          <option value="">All programs</option>
          {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="table-wrap">
        {loading ? (
          <div className="flex justify-center p-12"><Spinner size={32} /></div>
        ) : records.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No records found" description="Try adjusting your filters" />
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Program</th>
                <th>Mobile</th>
                <th>Via</th>
                <th>Face</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map(r => (
                <tr key={r.id}>
                  <td className="text-slate-600 text-xs">{r.id}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-sky-300 flex-shrink-0"
                        style={{ background: 'rgba(56,189,248,0.12)' }}
                      >
                        {r.first_name?.[0]}{r.last_name?.[0]}
                      </div>
                      <span className="font-medium text-slate-200">{r.first_name} {r.last_name}</span>
                    </div>
                  </td>
                  <td><span className="badge badge-blue">{r.program_name}</span></td>
                  <td className="text-slate-400">{r.mobile}</td>
                  <td>
                    <span className={`badge ${r.submitted_via === 'qr' ? 'badge-amber' : 'badge-blue'}`}>
                      {r.submitted_via === 'qr' ? 'QR' : r.submitted_via === 'kiosk' ? 'Kiosk' : 'Manual'}
                    </span>
                  </td>
                  <td>
                    {r.face_image_path
                      ? <span className="badge badge-green">📷 Yes</span>
                      : <span className="badge" style={{ background: '#1e293b', color: '#64748b' }}>No</span>
                    }
                  </td>
                  <td className="text-slate-500 text-xs">
                    {new Date(r.created_at).toLocaleString()}
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-outline btn-sm py-1 px-2" onClick={() => handleEdit(r)} title="Edit">
                        <Pencil size={13} />
                      </button>
                      <button className="btn btn-danger btn-sm py-1 px-2" onClick={() => setDeleteId(r.id)} title="Delete">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <span className="text-sm text-slate-500">
            Page {pagination.page} of {pagination.pages} ({pagination.total} records)
          </span>
          <div className="flex gap-2">
            <button className="btn btn-outline btn-sm" disabled={pagination.page <= 1}
              onClick={() => fetchRecords(pagination.page - 1)}>
              <ChevronLeft size={14} /> Prev
            </button>
            <button className="btn btn-outline btn-sm" disabled={pagination.page >= pagination.pages}
              onClick={() => fetchRecords(pagination.page + 1)}>
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      <Modal open={!!editRecord} onClose={() => setEditRecord(null)} title="Edit Attendance Record">
        {editRecord && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FormGroup label="First Name" required>
                <input className="form-input" value={editForm.first_name || ''}
                  onChange={e => setEditForm(p => ({ ...p, first_name: e.target.value }))} />
              </FormGroup>
              <FormGroup label="Last Name" required>
                <input className="form-input" value={editForm.last_name || ''}
                  onChange={e => setEditForm(p => ({ ...p, last_name: e.target.value }))} />
              </FormGroup>
            </div>
            <FormGroup label="Mobile" required>
              <input className="form-input" value={editForm.mobile || ''}
                onChange={e => setEditForm(p => ({ ...p, mobile: e.target.value }))} />
            </FormGroup>
            <FormGroup label="Program" required>
              <select className="form-input" value={editForm.program_id || ''}
                onChange={e => setEditForm(p => ({ ...p, program_id: e.target.value }))}>
                {programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </FormGroup>
            <div className="flex gap-3 justify-end pt-2">
              <button className="btn btn-outline" onClick={() => setEditRecord(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <><Loader size={14} className="animate-spin" /> Saving...</> : 'Save Changes'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteId}
        title="Delete Record"
        message="This will permanently delete this attendance record and any associated face data."
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
