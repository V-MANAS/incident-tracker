import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';

export default function IncidentFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [service, setService] = useState('');
  const [severity, setSeverity] = useState('medium');
  const [status, setStatus] = useState('open');
  const [runbook, setRunbook] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');

  const [runbooks, setRunbooks] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    const loadData = async () => {
      try {
        const rbData = await apiRequest('/runbooks');
        setRunbooks(rbData);

        if (isEditing) {
          const incident = await apiRequest(`/incidents/${id}`);
          setTitle(incident.title || '');
          setDescription(incident.description || '');
          setService(incident.service || '');
          setSeverity(incident.severity || 'medium');
          setStatus(incident.status || 'open');
          setRunbook(incident.runbook?._id || '');
          setResolutionNotes(incident.resolutionNotes || '');
        }
      } catch (err) {
        setError(err.message || 'Failed to load form data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id, isEditing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSaving(true);

    const payload = {
      title,
      description,
      service: service || 'core-api',
      severity,
      status,
      runbook: runbook || null,
      resolutionNotes,
    };

    try {
      if (isEditing) {
        await apiRequest(`/incidents/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        navigate(`/incidents/${id}`);
      } else {
        const created = await apiRequest('/incidents', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        navigate(`/incidents/${created._id}`);
      }
    } catch (err) {
      setError(err.message || 'Failed to save incident');
      if (Array.isArray(err.errors)) {
        const nextErrors = {};
        for (const issue of err.errors) {
          if (issue.path && !nextErrors[issue.path]) {
            nextErrors[issue.path] = issue.message;
          }
        }
        setFieldErrors(nextErrors);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-sm text-slate-500">Loading incident...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link
          to={isEditing ? `/incidents/${id}` : '/'}
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          {isEditing ? 'Edit Incident' : 'Report New Incident'}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200 p-6 space-y-5"
      >
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
          <input
            type="text"
            required
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Checkout API returning 504 timeouts"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {fieldErrors.title && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Service</label>
            <input
              type="text"
              maxLength={80}
              value={service}
              onChange={(e) => setService(e.target.value)}
              placeholder="payments-db"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {fieldErrors.service && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.service}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Severity</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            {fieldErrors.severity && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.severity}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="open">Open</option>
              <option value="investigating">Investigating</option>
              <option value="mitigated">Mitigated</option>
              <option value="resolved">Resolved</option>
            </select>
            {fieldErrors.status && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.status}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
          <textarea
            rows={4}
            maxLength={4000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe symptoms, affected users, and scope..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {fieldErrors.description && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.description}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Linked Runbook</label>
          <select
            value={runbook}
            onChange={(e) => setRunbook(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">No runbook linked</option>
            {runbooks.map((rb) => (
              <option key={rb._id} value={rb._id}>
                {rb.title} ({rb.service})
              </option>
            ))}
          </select>
          {fieldErrors.runbook && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.runbook}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Resolution Notes</label>
          <textarea
            rows={3}
            maxLength={4000}
            value={resolutionNotes}
            onChange={(e) => setResolutionNotes(e.target.value)}
            placeholder="Document root cause, mitigation steps, and follow-ups..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {fieldErrors.resolutionNotes && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.resolutionNotes}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
          <Link
            to={isEditing ? `/incidents/${id}` : '/'}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Incident'}
          </button>
        </div>
      </form>
    </div>
  );
}
