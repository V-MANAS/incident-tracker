import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Plus,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { SeverityBadge, StatusBadge } from '../components/StatusBadge.jsx';

function formatMinutes(minutes) {
  if (minutes === null || minutes === undefined || Number.isNaN(minutes)) {
    return '—';
  }
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export default function DashboardPage() {
  const [incidents, setIncidents] = useState([]);
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError('');
    try {
      const data = await apiRequest('/incidents/stats');
      setStats(data);
    } catch (err) {
      setStats(null);
      setStatsError(err.message || 'Failed to load incident stats');
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (severityFilter !== 'all') params.set('severity', severityFilter);
      if (search.trim()) params.set('search', search.trim());

      const query = params.toString();
      const data = await apiRequest(`/incidents${query ? `?${query}` : ''}`);
      setIncidents(data);
    } catch (err) {
      setError(err.message || 'Failed to load incidents');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, severityFilter, search]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  const kpiValue = (val) => (statsLoading ? '…' : stats ? val : '—');

  const cards = [
    {
      label: 'Open',
      value: kpiValue(stats?.byStatus?.open ?? 0),
      icon: AlertCircle,
      iconClass: 'text-red-600 bg-red-50',
    },
    {
      label: 'Critical',
      value: kpiValue(stats?.openCritical ?? 0),
      icon: Flame,
      iconClass: 'text-orange-600 bg-orange-50',
    },
    {
      label: 'Resolved',
      value: kpiValue(stats?.byStatus?.resolved ?? 0),
      icon: CheckCircle2,
      iconClass: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Avg MTTR',
      value: kpiValue(formatMinutes(stats?.avgMttrMinutes)),
      icon: Clock,
      iconClass: 'text-blue-600 bg-blue-50',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Incidents Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track active operational issues and link remediation runbooks.
          </p>
        </div>
        <Link
          to="/incidents/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Incident
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon, iconClass }) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
            </div>
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconClass}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {statsError && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
          Stats unavailable: {statsError}
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, service, or description..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="mitigated">Mitigated</option>
          <option value="resolved">Resolved</option>
        </select>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          aria-label="Filter by severity"
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Incidents Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Incident</th>
                <th className="px-5 py-3">Service</th>
                <th className="px-5 py-3">Severity</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Runbook</th>
                <th className="px-5 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    Loading incidents...
                  </td>
                </tr>
              ) : incidents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    No incidents match the current filters.
                  </td>
                </tr>
              ) : (
                incidents.map((incident) => (
                  <tr
                    key={incident._id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-5 py-4">
                      <Link
                        to={`/incidents/${incident._id}`}
                        className="font-medium text-slate-900 hover:text-blue-600"
                      >
                        {incident.title}
                      </Link>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-slate-600">
                      {incident.service || '—'}
                    </td>
                    <td className="px-5 py-4">
                      <SeverityBadge severity={incident.severity} />
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={incident.status} />
                    </td>
                    <td className="px-5 py-4">
                      {incident.runbook ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-blue-700 font-medium">
                          <BookOpen className="w-3.5 h-3.5" />
                          {incident.runbook.title}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">None</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(incident.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
