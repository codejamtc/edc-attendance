import { X, AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react';

// Modal
export function Modal({ open, onClose, title, children, size = 'md' }) {
  if (!open) return null;
  const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`card w-full ${sizes[size]} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <h2 className="text-lg font-bold text-slate-100">{title}</h2>
          <button onClick={onClose} className="btn btn-outline p-1.5">
            <X size={16} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// Alert
export function Alert({ type = 'info', children, onClose }) {
  const styles = {
    success: { bg: 'bg-green-900/40 border-green-700', text: 'text-green-300', Icon: CheckCircle },
    error: { bg: 'bg-red-900/40 border-red-700', text: 'text-red-300', Icon: AlertCircle },
    warning: { bg: 'bg-amber-900/40 border-amber-700', text: 'text-amber-300', Icon: AlertTriangle },
    info: { bg: 'bg-sky-900/40 border-sky-700', text: 'text-sky-300', Icon: Info },
  };
  const { bg, text, Icon } = styles[type] || styles.info;
  return (
    <div className={`flex items-start gap-3 p-3.5 rounded-lg border ${bg} ${text} text-sm`}>
      <Icon size={16} className="mt-0.5 flex-shrink-0" />
      <div className="flex-1">{children}</div>
      {onClose && (
        <button onClick={onClose} className={`${text} opacity-70 hover:opacity-100`}>
          <X size={14} />
        </button>
      )}
    </div>
  );
}

// Spinner
export function Spinner({ size = 24 }) {
  return <div className="spinner" style={{ width: size, height: size }} />;
}

// LoadingOverlay
export function LoadingOverlay({ message = 'Loading...' }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/90">
      <Spinner size={40} />
      <p className="mt-4 text-slate-400 text-sm">{message}</p>
    </div>
  );
}

// ConfirmDialog
export function ConfirmDialog({ open, title, message, onConfirm, onCancel, danger = false }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)' }}
    >
      <div className="card max-w-sm w-full p-6">
        <h3 className="text-lg font-bold text-slate-100 mb-2">{title}</h3>
        <p className="text-slate-400 text-sm mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <button className="btn btn-outline" onClick={onCancel}>Cancel</button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>
            {danger ? 'Delete' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Empty state
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {Icon && <Icon size={48} className="text-slate-700 mb-4" />}
      <h3 className="text-slate-400 font-semibold mb-1">{title}</h3>
      {description && <p className="text-slate-600 text-sm mb-4">{description}</p>}
      {action}
    </div>
  );
}

// Stat card
export function StatCard({ label, value, sub, color = 'text-sky-400' }) {
  return (
    <div className="stat-card">
      <div className={`text-3xl font-bold ${color} mb-1`}>{value}</div>
      <div className="text-xs text-slate-500 uppercase tracking-wider">{label}</div>
      {sub && <div className="text-xs text-slate-600 mt-1">{sub}</div>}
    </div>
  );
}

// FormGroup
export function FormGroup({ label, error, children, required }) {
  return (
    <div className="mb-4">
      <label className="form-label">
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
