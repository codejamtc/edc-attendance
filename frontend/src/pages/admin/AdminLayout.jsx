import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ClipboardList, Tag, LogOut, Menu, X, Monitor } from 'lucide-react';
import { useState } from 'react';
import useAuthStore from '../../store/authStore';

const navItems = [
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/attendance', icon: ClipboardList, label: 'Attendance' },
  { to: '/admin/programs', icon: Tag, label: 'Programs' },
];

export default function AdminLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/admin/login'); };

  const Sidebar = ({ mobile = false }) => (
    <div className={`flex flex-col h-full ${mobile ? '' : ''}`}>
      <div className="p-5 border-b border-slate-700">
        <div className="text-xl font-bold text-sky-400 tracking-wide">✦ EDC</div>
        <div className="text-xs text-slate-500 mt-0.5">Admin Portal</div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-sky-500/15 text-sky-400 border border-sky-500/20'
                  : 'text-slate-400 hover:bg-slate-700 hover:text-slate-200'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}

        <div className="pt-2 border-t border-slate-700 mt-2">
          <NavLink
            to="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
          >
            <Monitor size={18} /> Kiosk View
          </NavLink>
        </div>
      </nav>

      <div className="p-3 border-t border-slate-700">
        <div className="px-3 py-2 mb-1">
          <div className="text-sm font-medium text-slate-300">{user?.username}</div>
          <div className="text-xs text-slate-600 capitalize">{user?.role}</div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-slate-400 hover:bg-red-900/30 hover:text-red-400 transition-colors"
        >
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#0a0f1e' }}>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-56 flex-col border-r border-slate-700 flex-shrink-0"
        style={{ background: '#0f172a' }}
      >
        <Sidebar />
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-56 flex flex-col border-r border-slate-700"
            style={{ background: '#0f172a' }}
          >
            <div className="absolute top-3 right-3">
              <button className="btn btn-outline p-1.5" onClick={() => setSidebarOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <Sidebar mobile />
          </aside>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile topbar */}
        <div className="md:hidden flex items-center gap-3 p-3 border-b border-slate-700"
          style={{ background: '#0f172a' }}
        >
          <button className="btn btn-outline p-1.5" onClick={() => setSidebarOpen(true)}>
            <Menu size={16} />
          </button>
          <span className="font-bold text-sky-400">EDC Admin</span>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
