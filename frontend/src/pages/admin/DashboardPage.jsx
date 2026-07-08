import { useEffect, useState } from 'react';
import { Users, CalendarCheck, Camera, TrendingUp, Activity } from 'lucide-react';
import { attendanceApi } from '../../lib/api';
import { StatCard, Spinner } from '../../components/ui';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    attendanceApi.stats()
      .then(r => setStats(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size={36} /></div>;
  if (!stats) return <div className="text-slate-500">Failed to load stats.</div>;

  const maxCount = Math.max(...(stats.byProgram.map(p => p.count) || [1]), 1);

  return (
    <div>
      <h1 className="page-header">Dashboard</h1>
      <p className="page-sub">Attendance overview across all programs</p>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Attendance" value={stats.total} color="text-sky-400" />
        <StatCard label="Today" value={stats.today} color="text-green-400" />
        <StatCard label="This Week" value={stats.thisWeek} color="text-purple-400" />
        <StatCard label="Face Profiles" value={stats.withFace} color="text-amber-400" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Program breakdown */}
        <div className="card p-5">
          <h2 className="text-base font-semibold text-slate-200 mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-sky-400" /> Attendance by Program
          </h2>
          {stats.byProgram.length === 0 ? (
            <div className="text-slate-600 text-sm">No data yet</div>
          ) : stats.byProgram.map(p => (
            <div key={p.id} className="mb-4">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-300 truncate flex-1 mr-3">{p.name}</span>
                <span className="font-bold text-sky-400">{p.count}</span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all duration-700"
                  style={{ width: `${(p.count / maxCount) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Recent activity */}
        <div className="card p-5">
          <h2 className="text-base font-semibold text-slate-200 mb-4 flex items-center gap-2">
            <Activity size={18} className="text-green-400" /> Recent Check-ins
          </h2>
          {stats.recentActivity.length === 0 ? (
            <div className="text-slate-600 text-sm">No activity yet</div>
          ) : stats.recentActivity.map(r => (
            <div key={r.id} className="flex items-center gap-3 py-2.5 border-b border-slate-800 last:border-0">
              <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-sky-300 flex-shrink-0"
                style={{ background: 'rgba(56,189,248,0.12)' }}
              >
                {r.first_name?.[0]}{r.last_name?.[0]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-200 truncate">
                  {r.first_name} {r.last_name}
                </div>
                <div className="text-xs text-slate-500 truncate">{r.program_name}</div>
              </div>
              <div className="flex flex-col items-end gap-1">
                {r.face_image_path && (
                  <span className="text-xs text-green-400">📷</span>
                )}
                <span className="text-xs text-slate-600 whitespace-nowrap">
                  {new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
